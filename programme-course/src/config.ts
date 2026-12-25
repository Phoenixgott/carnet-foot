/**
 * Données fixes du programme. C'est le SEUL fichier à modifier pour changer
 * les dates ou les objectifs (voir README, « Modifier les dates et objectifs »).
 */
import app from '../capacitor.config.json';

/** Le nom se change dans capacitor.config.json (« appName »). */
export const NOM_APP: string = app.appName;

/** Le héros de l'app. L'alias s'affiche dans l'intro et sur la carte de niveau. */
export const PERSONNAGE = { prenom: 'Christophe', alias: 'Krikri la Tulipe' } as const;

/** Ce que l'athlète a déjà donné : affiché à l'accueil au lieu d'être redemandé. */
export const BASE = { sortiesParSemaine: 3, depuis: '2026-12-15' } as const;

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
    longueMaxMin: 135,
    /** Temps limites de l'organisateur, en minutes depuis le départ : natation, natation + vélo, total. */
    limitesMin: [70, 360, 480],
  },
  seancesParSemaine: { A: 4, C: 5 },
  /** Avant Rome : une natation toutes les N semaines. */
  natationToutesLes: 2,
  /** Semaines de récupération après le marathon : la première sans courir. */
  semainesRecup: 2,
  /** Règles de charge. */
  hausseMax: 0.1,
  /** Phase half, tous sports confondus : surtout du vélo et de la natation, sans impact. La course garde 10 %. */
  hausseMaxHalf: 0.15,
  /** Part de la semaine réservée à la course longue quand le volume est petit. */
  partLongueHalf: 0.22,
  /** Correction des allures : au moins 3 séances notées en 28 jours (49 à vélo, où peu de sorties sont comparables), un écart net et un ressenti cohérent ; 3 % au plus à la fois. */
  ajustementAllure: { seances: 3, jours: { course: 28, natation: 28, velo: 49 }, ecart: { course: 0.03, natation: 0.07, velo: 0.06 }, correction: 0.03, facile: 5, dur: 6 },
  /** Rappels programmés à l'avance, en jours. Recalculés à chaque ouverture de l'app. */
  rappelsJours: 42,
  semaineAllegee: 0.725, // -27,5 %, au milieu de la fourchette -25 / -30 %
  semaineAffutage: 0.5,
  longueMaxKm: 30,
  /** Aucune sortie longue au-delà de 2h45 (voir README, « Sources »). */
  longueMaxMin: 165,
} as const;
