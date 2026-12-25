/**
 * Données fixes du programme. C'est le SEUL fichier à modifier pour changer
 * les dates ou les objectifs (voir README, « Modifier les dates et objectifs »).
 */
import app from '../capacitor.config.json';

/** Le nom se change dans capacitor.config.json (« appName »). */
export const NOM_APP: string = app.appName;

/** Le héros de l'app. L'alias s'affiche dans l'intro et sur la carte de niveau. */
export const PERSONNAGE = { prenom: 'Christophe', alias: 'Krikri la Tulipe' } as const;

export const CONFIG = {
  /** Premier jour du programme : doit être un lundi. */
  debut: '2027-01-11',
  marathon: {
    nom: 'Marathon de Rome',
    date: '2027-03-14',
    km: 42.195,
    /** Le temps voulu, en minutes (4h15). Toutes les vitesses de course en découlent. */
    objectifMin: 255,
  },
  half: {
    nom: 'Triathlon L du lac du Der',
    /** Nom officiel, pour l'inscription. */
    officiel: 'Openlakes Champagne Half',
    date: '2027-06-19',
    natationM: 1900,
    veloKm: 90,
    courseKm: 21.1,
    longueMaxMin: 135,
    /** Temps limites de l'organisateur, en minutes depuis le départ : natation, natation + vélo, total. */
    limitesMin: [70, 360, 480],
  },
  /**
   * Ce que demande le but, le même pour tous : le programme ne regarde jamais les performances.
   * Première semaine : 3h20 de course, dont 1h40 d'une traite. La suite est dans src/moteur/marathon.ts.
   * Triathlon : première nage de 100 m, premier long vélo de 35 km.
   */
  programme: { departMin: 200, departLongueMin: 100, departNageM: 100, departVeloKm: 35 },
  seancesParSemaine: { A: 4, C: 5 },
  /** Semaines de récupération après le marathon : la première sans courir. */
  semainesRecup: 2,
  /** Règles de charge. */
  hausseMax: 0.1,
  /** Phase half, tous sports confondus : surtout du vélo et de la natation, sans impact. La course garde 10 %. */
  hausseMaxHalf: 0.15,
  /** Part de la semaine réservée à la course longue quand le volume est petit. */
  partLongueHalf: 0.22,
  /** Rappels programmés à l'avance, en jours. Recalculés à chaque ouverture de l'app. */
  rappelsJours: 42,
  semaineAllegee: 0.725, // -27,5 %, au milieu de la fourchette -25 / -30 %
  /** Deux semaines avant Rome : un cinquième en moins. La semaine suivante : moitié moins. */
  semaineDescente: 0.8,
  semaineAffutage: 0.5,
  /** Aucune sortie longue au-delà de 2h30 avant Rome (voir README, « Sources »). */
  longueMaxMin: 150,
} as const;
