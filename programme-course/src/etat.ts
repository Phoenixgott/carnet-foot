/** État de l'application et transitions, en fonctions pures (testées dans tests/etat.test.ts). */
import { CONFIG } from './config';
import { MOTIFS, type PropositionVersion } from './moteur/decisions';
import { AJUSTEMENT_NEUTRE, type Contexte, genererPlan } from './moteur/plan';
import type { Ajustement, Motif, Profil, Seance, Semaine, Suivi, SuiviSeance } from './moteur/types';

export type ActionHistorique = 'validee' | 'refusee' | 'modifiee' | 'rouverte' | 'objectif';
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
}

export const ETAT_INITIAL: Etat = {
  version: 1, programme: 2, introVue: false, profil: null, objectifMin: CONFIG.marathon.objectifMin,
  seances: { ...CONFIG.seancesParSemaine },
  ajustements: {}, verrouillees: {}, conservees: {}, suivi: {}, historique: [],
};

export const contexteDe = (e: Etat, profil: Profil, aujourdhui: string): Contexte => ({
  profil, objectifMin: e.objectifMin, seances: e.seances, ajustements: e.ajustements,
  verrouillees: e.verrouillees, conservees: e.conservees, suivi: e.suivi, aujourdhui,
});

export const planDe = (e: Etat, aujourdhui: string): Semaine[] => (e.profil ? genererPlan(contexteDe(e, e.profil, aujourdhui)) : []);

const noter = (e: Etat, date: string, semaine: number | null, action: ActionHistorique, detail: string): EntreeHistorique[] =>
  [...e.historique, { date, semaine, action, detail }];

const sans = <T>(r: Record<number, T>, garder: (n: number) => boolean): Record<number, T> =>
  Object.fromEntries(Object.entries(r).filter(([n]) => garder(Number(n)))) as Record<number, T>;

export function valider(e: Etat, semaine: Semaine, date: string): Etat {
  return {
    ...e,
    verrouillees: { ...e.verrouillees, [semaine.numero]: semaine },
    conservees: sans(e.conservees, (n) => n !== semaine.numero),
    historique: noter(e, date, semaine.numero, 'validee', `${semaine.seances.length} séances`),
  };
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
  return { ...base, suivi: nouveau };
}

/** Changer d'objectif ou de profil recalcule tout ce qui n'est pas validé. */
export function enregistrerProfil(e: Etat, profil: Profil, objectifMin: number, date: string): Etat {
  const change = e.profil !== null && e.objectifMin !== objectifMin;
  return {
    ...e, profil, objectifMin,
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
