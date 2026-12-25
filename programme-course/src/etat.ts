/** État de l'application et transitions, en fonctions pures (testées dans tests/etat.test.ts). */
import { CONFIG } from './config';
import { SEMAINES } from './moteur/calendrier';
import { JOURS, ajouterJours } from './moteur/dates';
import { MOTIFS, type PropositionVersion, deplacer } from './moteur/decisions';
import { AJUSTEMENT_NEUTRE, type Contexte, genererPlan } from './moteur/plan';
import type { ReglageRappels } from './moteur/rappels';
import { NOMS_TYPES, estJourJ } from './moteur/seances';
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
  /** Version du programme : 3 dans l'application 1.4.0 (calculé à partir du but), 4 depuis la 1.5.0 (recette 4h15 expliquée). */
  programme: 4;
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
  /** Taille du texte : 1 normale, 2 grande, 3 très grande. */
  taille: 1 | 2 | 3;
}

export const ETAT_INITIAL: Etat = {
  version: 1, programme: 4, introVue: false, profil: null, objectifMin: CONFIG.marathon.objectifMin,
  seances: { ...CONFIG.seancesParSemaine },
  ajustements: {}, verrouillees: {}, conservees: {}, suivi: {}, historique: [],
  rappels: { actif: null, heure: null }, taille: 2,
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

/** Jours où une séance d'une semaine validée peut encore aller. `echange` : la séance qui prendrait sa place. */
export function joursPossibles(e: Etat, seance: Seance, aujourdhui: string): { jour: number; date: string; echange: Seance | null }[] {
  const semaine = e.verrouillees[Number(seance.id.slice(1, 3))];
  if (!semaine || estJourJ(seance.type) || e.suivi[seance.id]) return [];
  return [0, 1, 2, 3, 4, 5, 6].flatMap((jour) => {
    const date = ajouterJours(semaine.debut, jour);
    if (jour === seance.jour || date < aujourdhui || e.profil?.joursIndisponibles.includes(jour)) return [];
    const surPlace = semaine.seances.filter((x) => x.jour === jour);
    const echange = surPlace[0] ?? null;
    // Pas d'échange avec une séance notée, ni vers un jour déjà passé.
    if (surPlace.length > 1 || (echange && (e.suivi[echange.id] || seance.date < aujourdhui))) return [];
    return deplacer(AJUSTEMENT_NEUTRE, semaine, seance.cle, jour).ok ? [{ jour, date, echange }] : [];
  });
}

/** Change une séance de jour dans une semaine validée. Son contenu ne bouge pas, les autres semaines non plus. */
export function changerJour(e: Etat, seance: Seance, jour: number, aujourdhui: string): Etat {
  const n = Number(seance.id.slice(1, 3));
  const choix = joursPossibles(e, seance, aujourdhui).find((x) => x.jour === jour);
  if (!choix) return e;
  const semaine = e.verrouillees[n]!;
  const poser = (s: Seance, j: number): Seance => ({ ...s, jour: j, date: ajouterJours(semaine.debut, j) });
  const seances = semaine.seances
    .map((s) => (s.id === seance.id ? poser(s, jour) : s.id === choix.echange?.id ? poser(s, seance.jour) : s))
    .sort((a, b) => a.jour - b.jour);
  return {
    ...e, verrouillees: { ...e.verrouillees, [n]: { ...semaine, seances } },
    historique: noter(e, aujourdhui, n, 'modifiee', `${seance.titre} : ${JOURS[seance.jour]} vers ${JOURS[jour]}`),
  };
}

/** Changer d'objectif ou de profil recalcule tout ce qui n'est pas validé. */
export function enregistrerProfil(e: Etat, profil: Profil, objectifMin: number, date: string): Etat {
  const change = e.profil !== null && e.objectifMin !== objectifMin;
  return {
    ...e, profil, objectifMin,
    historique: change || !e.profil
      ? noter(e, date, null, 'objectif', `Marathon de Rome en ${Math.floor(objectifMin / 60)} h ${String(objectifMin % 60).padStart(2, '0')}`)
      : e.historique,
  };
}

export const ajustementDe = (e: Etat, n: number): Ajustement => e.ajustements[n] ?? AJUSTEMENT_NEUTRE;

/**
 * Avant la version 1.4.0, le programme partait des performances. Il part maintenant du but, 4h15 à Rome :
 * tout est recalculé, sauf les semaines où une séance est déjà notée. Le renforcement musculaire disparaît.
 */
function passerAuProgramme3(e: Etat): Etat {
  const entamees = new Set(Object.keys(e.suivi).map((id) => Number(id.slice(1, 3))));
  const connue = (s: Seance) => s.type in NOMS_TYPES;
  const verrouillees = Object.fromEntries(Object.entries(e.verrouillees).filter(([n]) => entamees.has(Number(n)))
    .map(([n, s]) => [n, { ...s, seances: s.seances.filter(connue) }]));
  const p = e.profil;
  return {
    ...e, objectifMin: CONFIG.marathon.objectifMin, verrouillees, ajustements: {}, conservees: {},
    profil: p && {
      prenom: p.prenom, natation: { piscine: p.natation.piscine, allure100: p.natation.allure100 ?? null },
      velo: { materiel: p.velo.materiel, vitesse: p.velo.vitesse ?? null }, joursIndisponibles: p.joursIndisponibles, creneau: p.creneau,
    },
  };
}

/** La version 1.5.0 change les séances d'avant Rome : le but reste, les semaines déjà commencées aussi, le reste est recalculé. */
function passerAuProgramme4(e: Etat): Etat {
  const entamees = new Set(Object.keys(e.suivi).map((id) => Number(id.slice(1, 3))));
  return { ...e, programme: 4, verrouillees: sans(e.verrouillees, (n) => entamees.has(n)), ajustements: {}, conservees: {} };
}

/** Relit une sauvegarde ; null si le texte n'en est pas une. */
export function lireSauvegarde(texte: string): Etat | null {
  try {
    const x = JSON.parse(texte) as Partial<Etat> | null;
    if (!x || typeof x !== 'object' || x.version !== 1) return null;
    const objets = [x.ajustements, x.verrouillees, x.suivi, x.seances];
    if (objets.some((o) => !o || typeof o !== 'object') || !Array.isArray(x.historique)) return null;
    if (x.profil && (!x.profil.natation || !x.profil.velo || !Array.isArray(x.profil.joursIndisponibles))) return null;
    const e: Etat = { ...ETAT_INITIAL, ...x, taille: x.taille === 1 || x.taille === 3 ? x.taille : 2 } as Etat;
    const programme = Number(x.programme ?? 0);
    const actuel = programme >= 4 ? e : passerAuProgramme4(programme === 3 ? e : passerAuProgramme3(e));
    if (actuel.profil) genererPlan(contexteDe(actuel, actuel.profil, CONFIG.debut)); // doit pouvoir être calculée
    return actuel;
  } catch {
    return null;
  }
}
