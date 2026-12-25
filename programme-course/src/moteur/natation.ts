import { CONFIG } from '../config';
import { allureNage, formatAllure, formatDuree } from './allures';
import { PREMIERE_C, REPERES_C, SEMAINES, SEMAINE_HALF, SEMAINE_MARATHON, infoSemaine } from './calendrier';
import { recetteDe } from './marathon';
import type { Profil } from './types';

/** Semaine où l'on nage 1 900 m d'une traite (mi-mai). */
const COMPLETE = PREMIERE_C + REPERES_C.natationComplete - 1;

/** Avant Rome, la natation ne revient que de temps en temps, le lendemain d'une longue course (voir marathon.ts). */
export const semaineDeNatation = (n: number): boolean =>
  n < SEMAINE_MARATHON && recetteDe(infoSemaine(n)).croisee?.sport === 'natation';

const arrondir = (m: number): number => {
  const pas = m < 200 ? 25 : m < 1000 ? 50 : 100;
  return Math.max(25, Math.round(m / pas) * pas);
};

/** Poids de chaque semaine dans la progression : faible avant Rome, plein ensuite. */
function acquis(n: number, p: Profil): number {
  return SEMAINES.slice(0, n).reduce((s, x) => s
    + (x.phase === 'A' ? (p.natation.piscine && semaineDeNatation(x.numero) ? 0.6 : 0)
      : x.numero === SEMAINE_MARATHON + 1 ? 0.5 : 1), 0);
}

/** Distance à nager d'une traite la semaine n : progression régulière jusqu'à 1 900 m mi-mai. */
export function continuNatation(n: number, p: Profil): number {
  const cible = CONFIG.half.natationM;
  if (n === SEMAINE_HALF) return Math.min(600, cible);
  if (n > COMPLETE) return infoSemaine(n).type === 'affutage' ? 1000 : cible;
  const depart = CONFIG.programme.departNageM;
  return n === COMPLETE ? cible : arrondir(depart * (cible / depart) ** (acquis(n, p) / acquis(COMPLETE, p)));
}

export const REPOS = 1.08; // pauses entre les blocs
const INSTALLATION = 5; // minutes

/** Durée idéale de la séance qui contient ce bloc continu. */
export const minutesNatation = (continu: number, p: Profil): number =>
  Math.min(75, Math.max(35, Math.round((((continu + 400) * allureNage(p) * REPOS) / 6000 + INSTALLATION) / 5) * 5));

export interface SeanceNage { metres: number; etapes: string[]; allure: number }

/** Détaille une séance qui tient dans la durée donnée : chaque bloc a sa distance, son allure et son temps. */
export function composerNage(genre: 'continu' | 'series' | 'doux', continu: number, minutes: number, p: Profil): SeanceNage {
  const base = allureNage(p);
  const lente = base + 15;
  const total = Math.max(300, Math.floor(((minutes - INSTALLATION) * 6000) / (base * REPOS) / 50) * 50);
  const echauffement = total >= 1000 ? 200 : 100;
  const calme = 100;
  const corps = total - echauffement - calme;
  const a = (s: number) => `${formatAllure(s)}/100 m`;
  const temps = (m: number, s: number) => formatDuree(Math.max(1, (m * s) / 6000));
  const m = (x: number) => `${x.toLocaleString('fr-FR')} m`;
  const etapes = [`Échauffement : ${m(echauffement)} à ${a(lente)} (${temps(echauffement, lente)})`];
  let metres = echauffement + calme;
  let allure = base;

  if (genre === 'series') {
    const longueur = continu < 100 ? 25 : continu < 300 ? 50 : continu < 900 ? 100 : 200;
    const nombre = Math.max(3, Math.floor(corps / longueur));
    allure = continu < 100 ? base : base - 5;
    metres += nombre * longueur;
    etapes.push(`${nombre} × ${longueur} m à ${a(allure)} (${formatAllure((allure * longueur) / 100)} chacun), ${longueur < 100 ? 20 : 30} s de repos entre les répétitions`);
  } else if (genre === 'doux') {
    const longueur = continu < 100 ? 25 : 50;
    const nombre = Math.max(2, Math.floor(corps / longueur));
    allure = lente;
    metres += nombre * longueur;
    etapes.push(`${nombre} × ${longueur} m à ${a(lente)} (${formatAllure((lente * longueur) / 100)} chacun), 20 s de repos entre les répétitions`);
  } else {
    const bloc = Math.min(continu, corps);
    const longueur = continu < 100 ? 25 : 50;
    const nombre = Math.floor((corps - bloc) / longueur);
    metres += bloc;
    if (nombre >= 2) {
      metres += nombre * longueur;
      etapes.push(`Technique : ${nombre} × ${longueur} m à ${a(lente)} (${formatAllure((lente * longueur) / 100)} chacun), 20 s de repos`);
    }
    etapes.push(`${m(bloc)} sans t'arrêter à ${a(base)} (${temps(bloc, base)})`);
  }
  etapes.push(`Retour au calme : ${m(calme)} à ${a(lente)} (${temps(calme, lente)})`);
  return { metres, etapes, allure };
}
