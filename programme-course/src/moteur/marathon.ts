/**
 * La préparation du marathon en 4h15, semaine par semaine, comptée à rebours depuis la course.
 * Elle croise les plans 4h15 publiés (voir README, « Sources ») : c'est ici qu'on change le programme.
 */
import { CONFIG } from '../config';
import type { InfoSemaine } from './calendrier';
import type { TypeSeance } from './types';

export interface Blocs { nb: number; min: number; allure: 'marathon' | 'semi' | 'vite'; recup: number }

export interface Recette {
  /** Minutes de chaque séance, à l'allure facile en dehors des blocs. */
  longue: number;
  blocsLongue?: Blocs;
  qualite: { type: TypeSeance; min: number; blocs?: Blocs };
  footing: number;
  /** La séance sans choc : vélo, piscine, ou rien. */
  croisee: { sport: 'velo' | 'natation'; min: number } | null;
}

const rythme = (nb: number, min: number, recup = 3): Blocs => ({ nb, min, allure: 'marathon', recup });
const semi = (nb: number, min: number, recup = 3): Blocs => ({ nb, min, allure: 'semi', recup });

/** Rang = nombre de semaines avant celle du marathon. */
const RECETTES: Recette[] = [
  // La semaine de Rome.
  { longue: 0, qualite: { type: 'footing', min: 35, blocs: rythme(3, 2, 2) }, footing: 25, croisee: null },
  // 1 semaine avant : moitié moins, le rythme du marathon en petite quantité. Ni vélo ni piscine.
  { longue: 60, blocsLongue: rythme(2, 8), qualite: { type: 'allure_marathon', min: 40, blocs: rythme(2, 10) }, footing: 30, croisee: null },
  // 2 semaines avant : répétition générale. Piscine le lendemain de la plus longue course.
  { longue: 110, blocsLongue: rythme(2, 25), qualite: { type: 'allure_semi', min: 55, blocs: semi(2, 10) }, footing: 40, croisee: { sport: 'natation', min: 35 } },
  // 3 semaines avant : la plus longue course.
  { longue: 145, blocsLongue: rythme(3, 10), qualite: { type: 'allure_marathon', min: 65, blocs: rythme(3, 10) }, footing: 50, croisee: { sport: 'velo', min: 45 } },
  // 4 semaines avant.
  { longue: 130, blocsLongue: rythme(2, 20), qualite: { type: 'allure_semi', min: 65, blocs: semi(3, 10) }, footing: 45, croisee: { sport: 'velo', min: 60 } },
  // 5 semaines avant : semaine plus légère.
  { longue: 90, qualite: { type: 'footing', min: 40 }, footing: 35, croisee: { sport: 'natation', min: 40 } },
  // 6 semaines avant.
  { longue: 120, blocsLongue: rythme(3, 10), qualite: { type: 'allure_semi', min: 55, blocs: semi(3, 8) }, footing: 55, croisee: { sport: 'velo', min: 50 } },
  // 7 semaines avant.
  { longue: 110, blocsLongue: rythme(3, 5), qualite: { type: 'fractionne', min: 50, blocs: { nb: 10, min: 1, allure: 'vite', recup: 1 } }, footing: 50, croisee: { sport: 'natation', min: 40 } },
  // 8 semaines avant, et plus : on pose les bases.
  { longue: 100, qualite: { type: 'allure_semi', min: 50, blocs: semi(2, 8) }, footing: 45, croisee: { sport: 'velo', min: 45 } },
];
const LEGERE = 5;
const BASE = RECETTES.length - 1;

/** La recette d'une semaine de la phase marathon. Avant les 9 dernières semaines, on répète la base. */
export function recetteDe(info: Pick<InfoSemaine, 'avant' | 'type'>): Recette {
  return RECETTES[info.avant <= BASE ? info.avant : info.type === 'allegee' ? LEGERE : BASE]!;
}

/** Part de la plus grosse semaine récente : -20 % deux semaines avant la course, puis moitié moins. */
export const partAffutage = (avant: number): number => (avant >= 2 ? CONFIG.semaineDescente : CONFIG.semaineAffutage);

/** Quand l'athlète change lui-même le type d'une séance. */
export const BLOCS_PAR_DEFAUT: Partial<Record<TypeSeance, Blocs>> = {
  fractionne: { nb: 10, min: 1, allure: 'vite', recup: 1 }, allure_semi: semi(3, 8), allure_marathon: rythme(2, 15),
};
