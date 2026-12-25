/**
 * Données fixes du programme. C'est le SEUL fichier à modifier pour changer
 * les dates ou les objectifs (voir README, « Modifier les dates et objectifs »).
 */
import app from '../capacitor.config.json';

/** Le nom se change dans capacitor.config.json (« appName »). */
export const NOM_APP: string = app.appName;

export const CONFIG = {
  /** Premier jour du programme : doit être un lundi. */
  debut: '2027-01-11',
  marathon: {
    nom: 'Marathon de Rome',
    lieu: 'Rome',
    date: '2027-03-14',
    km: 42.195,
    /** Objectif par défaut, en minutes (4h15). */
    objectifMin: 255,
    /** Objectifs de repli proposés si le premier est hors de portée (4h30, 4h45). */
    replisMin: [270, 285],
  },
  half: {
    nom: 'Openlakes Champagne (Half)',
    lieu: 'Lac du Der',
    date: '2027-06-19',
    natationM: 1900,
    veloKm: 90,
    courseKm: 21.1,
  },
  seancesParSemaine: { A: 4, C: 5 },
  /** Règles de charge. */
  hausseMax: 0.1,
  semaineAllegee: 0.725, // -27,5 %, au milieu de la fourchette -25 / -30 %
  semaineAffutage: 0.5,
  longueMaxKm: 30,
  longueMaxMin: 200,
} as const;
