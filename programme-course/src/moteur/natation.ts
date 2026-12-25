import { PREMIERE_C, REPERES_C, SEMAINE_HALF, SEMAINE_MARATHON, SEMAINE_RECUP, infoSemaine } from './calendrier';
import { CONFIG } from '../config';
import type { Profil } from './types';

const arrondir = (m: number): number => {
  const pas = m < 200 ? 25 : m < 1000 ? 50 : 100;
  return Math.max(25, Math.round(m / pas) * pas);
};

/** Distance à nager d'une traite la semaine n : progression régulière jusqu'à 1 900 m mi-mai. */
export function continuNatation(n: number, p: Profil): number {
  const debut = p.natation.piscine && p.natation.desJanvier ? 1 : PREMIERE_C;
  const fin = PREMIERE_C + REPERES_C.natationComplete - 1;
  const depart = p.natation.continu;
  const cible = CONFIG.half.natationM;
  const t = Math.min(1, Math.max(0, (n - debut) / (fin - debut)));
  const m = depart * (cible / depart) ** t;
  if (n === SEMAINE_HALF) return Math.min(600, cible);
  if (infoSemaine(n).type === 'affutage' && n > fin) return 1000;
  if (n === SEMAINE_MARATHON || n === SEMAINE_RECUP) return arrondir(m / 2);
  return n >= fin ? cible : arrondir(m);
}

/** Volume total et durée de la séance qui contient ce bloc continu. */
export function doseNatation(continu: number): { metres: number; minutes: number } {
  const metres = Math.min(2600, Math.max(600, Math.round((continu * 1.3 + 300) / 100) * 100));
  const par100 = continu < 100 ? 180 : continu < 400 ? 165 : continu < 900 ? 150 : 140;
  const minutes = ((metres / 100) * par100 * 1.15) / 60 + 10;
  return { metres, minutes: Math.min(65, Math.max(35, Math.round(minutes / 5) * 5)) };
}
