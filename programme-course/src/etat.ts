/** État de l'application et transitions, en fonctions pures (testées dans tests/etat.test.ts). */
import { CONFIG } from './config';
import { type PropositionAllure, type SportAllure, profilAjuste } from './moteur/ajustement';
import { SEMAINES } from './moteur/calendrier';
import { ajouterJours } from './moteur/dates';
import { allureNage } from './moteur/allures';
import { MOTIFS, type PropositionVersion } from './moteur/decisions';
import { AJUSTEMENT_NEUTRE, type Contexte, genererPlan } from './moteur/plan';
import type { ReglageRappels } from './moteur/rappels';
import { estJourJ } from './moteur/seances';
import type { Ajustement, Motif, Profil, Seance, Semaine, Suivi, SuiviSeance } from './moteur/types';

export type ActionHistorique = 'validee' | 'refusee' | 'modifiee' | 'rouverte' | 'acceptee' | 'objectif' | 'allure';
export interface EntreeHistorique {
  date: string;
  semaine: number | null;
  action: ActionHistorique;
  detail: string;
}

export interface Etat {
  version: 1;
  /** Version du programme : 2 depuis l'application 1.2.0. Absente avant. */
  programme: 2;
  introVue: boolean;
  profil: Profil | null;
  objectifMin: number;
  seances: { A: number; C: number };
  ajustements: Record<number, Ajustement>;
  verrouillees: Record<number, Semaine>;
  conservees: Record<number, Seance[]>;
  suivi: Suivi;
  historique: EntreeHistorique[];
  rappels: ReglageRappels;
  /** Par sport, seules les séances après cette date servent à proposer une nouvelle allure. */
  decisionsAllure: Partial<Record<SportAllure, string>>;
}

export const ETAT_INITIAL: Etat = {
  version: 1, programme: 2, introVue: false, profil: null, objectifMin: CONFIG.marathon.objectifMin,
  seances: { ...CONFIG.seancesParSemaine },
  ajustements: {}, verrouillees: {}, conservees: {}, suivi: {}, historique: [],
  rappels: { actif: null, heure: null }, decisionsAllure: {},
};

/** Date de création du profil. Avant, l'app ne sait pas ce qui a été fait. */
const creation = (e: Etat): string => e.historique.find((h) => h.action === 'objectif')?.date ?? '';

export const contexteDe = (e: Etat, profil: Profil, aujourdhui: string): Contexte => ({
  profil, objectifMin: e.objectifMin, seances: e.seances, ajustements: e.ajustements,
  verrouillees: e.verrouillees, conservees: e.conservees, suivi: e.suivi, aujourdhui, depuis: creation(e),
});

export const planDe = (e: Etat, aujourdhui: string): Semaine[] => (e.profil ? genererPlan(contexteDe(e, e.profil, aujourdhui)) : []);

const noter = (e: Etat, date: string, semaine: number | null, action: ActionHistorique, detail: string): EntreeHistorique[] =>
  [...e.historique, { date, semaine, action, detail }];

const sans = <T>(r: Record<number, T>, garder: (n: number) => boolean): Record<number, T> =>
  Object.fromEntries(Object.entries(r).filter(([n]) => garder(Number(n)))) as Record<number, T>;

const verrouiller = (e: Etat, semaine: Semaine, date: string, action: 'validee' | 'acceptee', detail: string): Etat => ({
  ...e,
  verrouillees: { ...e.verrouillees, [semaine.numero]: semaine },
  conservees: sans(e.conservees, (n) => n !== semaine.numero),
  historique: noter(e, date, semaine.numero, action, detail),
});

export function valider(e: Etat, semaine: Semaine, date: string): Etat {
  const { auto: _, ...s } = semaine;
  return verrouiller(e, s, date, 'validee', `${s.seances.length} séances`);
}

/**
 * Semaines commencées sans réponse : la proposition du premier jour est gardée, comme si elle avait été validée.
 * À appeler au lancement et à chaque changement de date, jamais juste après une réouverture.
 */
export function accepterOubliees(e: Etat, aujourdhui: string): Etat {
  if (!e.profil) return e;
  let r = e;
  for (const { numero: n, debut, fin } of SEMAINES) {
    if (debut >= aujourdhui) break;
    if (r.verrouillees[n] || fin < creation(e)) continue;
    // La proposition vue en dernier : celle du début de semaine, de la création du profil ou de la réouverture.
    const rouverte = r.historique.filter((h) => h.semaine === n && h.action === 'rouverte').at(-1)?.date ?? '';
    const vue = [debut, creation(e), rouverte].reduce((a, b) => (b > a ? b : a));
    if (vue >= aujourdhui) continue;
    const semaine = planDe(r, vue)[n - 1]!;
    const connue = r.historique.filter((h) => h.semaine === n).at(-1)?.action === 'acceptee';
    const suivant = verrouiller(r, { ...semaine, auto: true }, aujourdhui, 'acceptee', 'Sans réponse de ta part, la proposition est gardée');
    r = connue ? { ...suivant, historique: r.historique } : suivant;
  }
  return r;
}

/** Une note sur une semaine passée change la base : les semaines suivantes gardées d'office et sans note sont refaites. */
function refaireGardees(e: Etat, n: number, aujourdhui: string): Etat {
  const notees = new Set(Object.keys(e.suivi).map((id) => Number(id.slice(1, 3))));
  const garder = (k: number) => k <= n || !e.verrouillees[k]!.auto || notees.has(k);
  return Object.keys(e.verrouillees).every((k) => garder(Number(k))) ? e
    : accepterOubliees({ ...e, verrouillees: sans(e.verrouillees, garder) }, aujourdhui);
}

export interface Bilan { semaine: Semaine; seances: Seance[] }

/** Semaines finies depuis quatre semaines au plus où des séances ne sont pas notées, la plus ancienne d'abord. */
export const bilansAFaire = (e: Etat, plan: Semaine[], aujourdhui: string): Bilan[] => plan
  .filter((s) => e.verrouillees[s.numero] && s.fin < aujourdhui && s.fin >= ajouterJours(aujourdhui, -28))
  .map((semaine) => ({ semaine, seances: semaine.seances.filter((x) => !estJourJ(x.type) && !e.suivi[x.id]) }))
  .filter((b) => b.seances.length > 0);

/** Répond d'un coup pour toutes les séances pas encore notées d'une semaine finie. */
export function noterReste(e: Etat, bilan: Bilan, statut: SuiviSeance['statut'], date: string): Etat {
  const note: SuiviSeance = { statut, ressenti: null, km: null, minutes: null, noteLe: date };
  return refaireGardees({ ...e, suivi: { ...e.suivi, ...Object.fromEntries(bilan.seances.map((s) => [s.id, note])) } }, bilan.semaine.numero, date);
}

export function refuser(e: Etat, n: number, motif: Motif, texte: string, choix: PropositionVersion, date: string): Etat {
  const raison = texte.trim() ? `${MOTIFS[motif]} : ${texte.trim()}` : MOTIFS[motif];
  return {
    ...e,
    ajustements: { ...e.ajustements, [n]: choix.ajustement },
    historique: noter(e, date, n, 'refusee', `${raison}. Version choisie : ${choix.titre.toLowerCase()}`),
  };
}

export function modifier(e: Etat, n: number, ajustement: Ajustement, detail: string, date: string): Etat {
  return { ...e, ajustements: { ...e.ajustements, [n]: ajustement }, historique: noter(e, date, n, 'modifiee', detail) };
}

export function retablir(e: Etat, n: number, date: string): Etat {
  return { ...e, ajustements: sans(e.ajustements, (k) => k !== n), historique: noter(e, date, n, 'modifiee', 'Retour à la proposition d\'origine') };
}

/**
 * Rouvre une semaine validée. Les séances déjà notées ou passées sont conservées ;
 * les semaines suivantes redeviennent des propositions, puisqu'elles en dépendent.
 */
export function rouvrir(e: Etat, n: number, date: string): Etat {
  const s = e.verrouillees[n];
  if (!s || s.fin < date) return e;
  const gardees = s.seances.filter((x) => e.suivi[x.id] || x.date < date);
  return {
    ...e,
    verrouillees: sans(e.verrouillees, (k) => k < n),
    conservees: { ...sans(e.conservees, (k) => k < n), ...(gardees.length ? { [n]: gardees } : {}) },
    historique: noter(e, date, n, 'rouverte', 'Semaine rouverte pour être adaptée'),
  };
}

/** Noter une séance d'une semaine pas encore validée la valide au passage. */
export function noterSeance(e: Etat, plan: Semaine[], seance: Seance, suivi: SuiviSeance | null, date: string): Etat {
  const n = Number(seance.id.slice(1, 3));
  const base = e.verrouillees[n] || !suivi ? e : valider(e, plan[n - 1]!, date);
  const nouveau = { ...base.suivi };
  if (suivi) nouveau[seance.id] = suivi;
  else delete nouveau[seance.id];
  return refaireGardees({ ...base, suivi: nouveau }, n, date);
}

/** Dernier jour des semaines déjà validées : elles gardent leurs anciennes allures, donc ne servent plus à comparer. */
const finDesValidees = (e: Etat, date: string): string =>
  Object.values(e.verrouillees).reduce((a, s) => (s.fin > a ? s.fin : a), date);

const NOMS_SPORTS: Record<SportAllure, string> = { course: 'Course', natation: 'Natation', velo: 'Vélo' };

/** Accepter ou refuser une nouvelle allure. Rien ne change sans cette réponse. */
export function repondreAllure(e: Etat, p: PropositionAllure, accepte: boolean, date: string): Etat {
  if (!e.profil) return e;
  return {
    ...e,
    profil: accepte ? profilAjuste(e.profil, p.sport, p.facteur) : e.profil,
    decisionsAllure: { ...e.decisionsAllure, [p.sport]: accepte ? finDesValidees(e, date) : date },
    historique: noter(e, date, null, 'allure', `${NOMS_SPORTS[p.sport]} : ${accepte ? `${p.avant} devient ${p.apres}` : `${p.avant} conservé`}`),
  };
}

/** Revient aux allures de course calculées depuis le profil. */
export function annulerCorrection(e: Etat, date: string): Etat {
  if (!e.profil) return e;
  const { coefAllure: _, ...profil } = e.profil;
  return {
    ...e, profil, decisionsAllure: { ...e.decisionsAllure, course: finDesValidees(e, date) },
    historique: noter(e, date, null, 'allure', 'Course : retour aux allures du profil'),
  };
}

/** Changer d'objectif ou de profil recalcule tout ce qui n'est pas validé. */
export function enregistrerProfil(e: Etat, profil: Profil, objectifMin: number, date: string): Etat {
  const change = e.profil !== null && e.objectifMin !== objectifMin;
  const { coefAllure: _, ...neuf } = profil;
  const pareil = (lire: (p: Profil) => unknown) => e.profil !== null && JSON.stringify(lire(e.profil)) === JSON.stringify(lire(profil));
  // Une allure saisie à la main remplace la correction tirée des séances.
  const memeCourse = pareil((p) => [p.reference, p.allureHabituelle]);
  const coef = memeCourse ? e.profil?.coefAllure : undefined;
  const decisionsAllure = { ...e.decisionsAllure };
  if (e.profil && !memeCourse) decisionsAllure.course = finDesValidees(e, date);
  if (e.profil && !pareil((p) => allureNage(p))) decisionsAllure.natation = finDesValidees(e, date);
  if (e.profil && !pareil((p) => p.velo.vitesse ?? null)) decisionsAllure.velo = finDesValidees(e, date);
  return {
    ...e, profil: coef ? { ...neuf, coefAllure: coef } : neuf, objectifMin, decisionsAllure,
    historique: change || !e.profil
      ? noter(e, date, null, 'objectif', `Objectif marathon : ${Math.floor(objectifMin / 60)}h${String(objectifMin % 60).padStart(2, '0')}`)
      : e.historique,
  };
}

export const ajustementDe = (e: Etat, n: number): Ajustement => e.ajustements[n] ?? AJUSTEMENT_NEUTRE;

/** L'ancien programme validé d'avance est rouvert ; les semaines où une séance est notée restent telles quelles. */
function passerAuProgramme2(e: Etat): Etat {
  const entamees = new Set(Object.keys(e.suivi).map((id) => Number(id.slice(1, 3))));
  const garder = (n: number) => entamees.has(n);
  return {
    ...e, programme: 2,
    verrouillees: sans(e.verrouillees, garder), ajustements: sans(e.ajustements, garder), conservees: sans(e.conservees, garder),
  };
}

/** Relit une sauvegarde ; null si le texte n'en est pas une. */
export function lireSauvegarde(texte: string): Etat | null {
  try {
    const x = JSON.parse(texte) as Partial<Etat> | null;
    if (!x || typeof x !== 'object' || x.version !== 1) return null;
    const objets = [x.ajustements, x.verrouillees, x.suivi, x.seances];
    if (objets.some((o) => !o || typeof o !== 'object') || !Array.isArray(x.historique)) return null;
    if (x.profil && (typeof x.profil.volumeHebdoKm !== 'number' || !x.profil.natation || !x.profil.velo || !Array.isArray(x.profil.joursIndisponibles))) return null;
    const e: Etat = { ...ETAT_INITIAL, ...x } as Etat;
    const actuel = x.programme === 2 ? e : passerAuProgramme2(e);
    if (actuel.profil) genererPlan(contexteDe(actuel, actuel.profil, CONFIG.debut)); // doit pouvoir être calculée
    return actuel;
  } catch {
    return null;
  }
}
