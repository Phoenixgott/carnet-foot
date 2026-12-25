export type Phase = 'A' | 'B' | 'C';
export type TypeSemaine = 'charge' | 'allegee' | 'affutage' | 'course' | 'recuperation';
export type Sport = 'course' | 'natation' | 'velo' | 'brick' | 'renfo';
export type Intensite = 'facile' | 'moderee' | 'intense' | 'course';

export type TypeSeance =
  | 'footing' | 'fractionne' | 'allure_marathon' | 'longue'
  | 'natation' | 'eau_libre'
  | 'velo_facile' | 'velo_intensite' | 'velo_long' | 'brick'
  | 'mobilite' | 'marathon' | 'half';

/** Emplacement d'une séance dans la semaine : stable même si son type change. */
export type Cle = 'longue' | 'qualite' | 'footing' | 'extra' | 'natation' | 'velo' | 'velo_long' | 'jour_j';

export type NiveauNatation = 25 | 100 | 500 | 1000;
export type MaterielVelo = 'route' | 'home_trainer' | 'aucun';
export type Creneau = 'matin' | 'midi' | 'soir';

export interface Profil {
  prenom: string;
  sortiesParSemaine: number;
  /** Allure habituelle en secondes par km. */
  allureHabituelle: number;
  longueRecenteKm: number;
  /** Volume hebdomadaire habituel en km (estimé si non renseigné). */
  volumeHebdoKm: number;
  reference: { distance: '10k' | 'semi'; secondes: number } | null;
  natation: { continu: NiveauNatation; piscine: boolean; desJanvier: boolean };
  velo: { heures: number; materiel: MaterielVelo };
  /** 0 = lundi ... 6 = dimanche */
  joursIndisponibles: number[];
  creneau: Creneau;
}

export interface Seance {
  id: string;
  cle: Cle;
  type: TypeSeance;
  sport: Sport;
  jour: number;
  date: string;
  dureeMin: number;
  /** Km de course à pied (y compris la partie course d'un enchaînement). */
  kmCourse: number;
  kmVelo: number;
  mNatation: number;
  /** Fourchette d'allure cible en s/km, rapide puis lente. */
  allure: [number, number] | null;
  titre: string;
  consigne: string;
  etapes: string[];
  intensite: Intensite;
}

export interface Semaine {
  numero: number;
  phase: Phase;
  numPhase: number;
  type: TypeSemaine;
  debut: string;
  fin: string;
  seances: Seance[];
  /** Totaux hors jour de course. */
  kmCourse: number;
  minutes: number;
  /** Plafond appliqué, dans l'unité de la phase (km de course en A, minutes en B et C). */
  plafond: number;
  messages: string[];
}

export type Version = 'normale' | 'allegee' | 'decalee' | 'sans_impact';

/** Tout ce que l'athlète a changé sur une semaine proposée. Rejouable à volonté. */
export interface Ajustement {
  version: Version;
  facteur: number;
  sansIntensite: boolean;
  nbSeances: number | null;
  joursBloques: number[];
  types: Partial<Record<Cle, TypeSeance>>;
  jours: Partial<Record<Cle, number>>;
  retirees: Cle[];
  /** Pas de hausse de charge la semaine suivante (fatigue ou douleur signalée). */
  gel: boolean;
}

export interface SuiviSeance {
  statut: 'fait' | 'sautee';
  ressenti: number | null;
  km: number | null;
  minutes: number | null;
  noteLe: string;
}
export type Suivi = Record<string, SuiviSeance>;

export type Motif = 'temps' | 'fatigue' | 'douleur' | 'autre';

export interface ContextePlan {
  profil: Profil;
  objectifMin: number;
  /** Séances par semaine par défaut, par phase. */
  seances: { A: number; C: number };
  ajustements: Record<number, Ajustement>;
  verrouillees: Record<number, Semaine>;
  suivi: Suivi;
  aujourdhui: string;
}
