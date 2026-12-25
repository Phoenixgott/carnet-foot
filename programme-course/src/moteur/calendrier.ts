import { CONFIG } from '../config';
import { ajouterJours, ecartJours, jourSemaine } from './dates';
import type { Phase, TypeSemaine } from './types';

/** Structure des semaines, déduite uniquement des dates de config.ts. */
export interface InfoSemaine {
  numero: number;
  phase: Phase;
  numPhase: number;
  type: TypeSemaine;
  debut: string;
  fin: string;
  /** Rang parmi les semaines de charge de la phase (0, 1, 2...), -1 sinon. */
  rangCharge: number;
  /** Semaines restantes avant celle de la course de la phase (0 = semaine de la course). */
  avant: number;
}

const semaineDe = (date: string): number => Math.floor(ecartJours(CONFIG.debut, date) / 7) + 1;

export const SEMAINE_MARATHON = semaineDe(CONFIG.marathon.date);
export const SEMAINE_RECUP = SEMAINE_MARATHON + 1;
export const PREMIERE_C = SEMAINE_MARATHON + CONFIG.semainesRecup + 1;
export const SEMAINE_HALF = semaineDe(CONFIG.half.date);
export const NB_A = SEMAINE_MARATHON;
export const NB_C = SEMAINE_HALF - PREMIERE_C + 1;

/**
 * Triathlon : 3 semaines de charge, 1 allégée ; puis affûtage et course.
 * Marathon : la plus longue course tombe 3 semaines avant, puis deux semaines pour se reposer. Les semaines légères se comptent à rebours.
 */
const typeDans = (i: number, nb: number, phase: Phase): TypeSemaine => {
  const avant = nb - i;
  if (avant === 0) return 'course';
  if (phase === 'A') return avant <= 2 ? 'affutage' : avant % 4 === 1 && i > 2 ? 'allegee' : 'charge';
  return avant === 1 ? 'affutage' : i % 4 === 0 ? 'allegee' : 'charge';
};

export const SEMAINES: InfoSemaine[] = Array.from({ length: SEMAINE_HALF }, (_, k) => {
  const numero = k + 1;
  const debut = ajouterJours(CONFIG.debut, 7 * k);
  const phase: Phase = numero <= NB_A ? 'A' : numero < PREMIERE_C ? 'B' : 'C';
  const numPhase = phase === 'A' ? numero : phase === 'B' ? numero - NB_A : numero - PREMIERE_C + 1;
  const nb = phase === 'A' ? NB_A : NB_C;
  const type: TypeSemaine = phase === 'B' ? 'recuperation' : typeDans(numPhase, nb, phase);
  let rangCharge = -1;
  if (type === 'charge') {
    rangCharge = 0;
    for (let i = 1; i < numPhase; i++) if (typeDans(i, nb, phase) === 'charge') rangCharge++;
  }
  return { numero, phase, numPhase, type, debut, fin: ajouterJours(debut, 6), rangCharge, avant: nb - numPhase };
});

/** Repères de la phase half, comptés depuis la fin. Sur 12 semaines : 7, 3, 9, 5 et 10. */
export const REPERES_C = {
  natationComplete: NB_C - 5,
  brick: NB_C - 9,
  picVelo: NB_C - 3,
  intensiteDe: NB_C - 7,
  intensiteA: NB_C - 2,
};

export const infoSemaine = (n: number): InfoSemaine => {
  const s = SEMAINES[n - 1];
  if (!s) throw new Error(`Semaine ${n} hors programme`);
  return s;
};

/** Date de la course de la semaine, s'il y en a une. */
export function courseDeLaSemaine(n: number): { date: string; jour: number; type: 'marathon' | 'half' } | null {
  if (n === SEMAINE_MARATHON) return { date: CONFIG.marathon.date, jour: jourSemaine(CONFIG.marathon.date), type: 'marathon' };
  if (n === SEMAINE_HALF) return { date: CONFIG.half.date, jour: jourSemaine(CONFIG.half.date), type: 'half' };
  return null;
}
