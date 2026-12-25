import { CONFIG } from '../config';
import { KM, allureFacile, formatDuree, riegel, seuilDuProfil } from './allures';
import type { Profil } from './types';

export type Verdict = 'atteignable' | 'ambitieux' | 'hors_portee';

export interface OptionObjectif { minutes: number; libelle: string; recommande: boolean }

export interface Faisabilite {
  verdict: Verdict;
  /** Temps marathon estimé, en minutes. */
  estimationMin: number;
  fiable: boolean;
  volumePicKm: number;
  longuePicKm: number;
  explications: string[];
  options: OptionObjectif[];
}

/** Volume et sortie longue atteignables avant l'affûtage en respectant +10 % par semaine de charge. */
export function picAtteignable(p: Profil, semainesDeCharge = 6): { volume: number; longue: number } {
  const volume = p.volumeHebdoKm * (1 + CONFIG.hausseMax) ** (semainesDeCharge - 1);
  const longue = Math.min(
    CONFIG.longueMaxKm,
    (CONFIG.longueMaxMin * 60) / allureFacile(p),
    volume * 0.62,
    p.longueRecenteKm * (1 + CONFIG.hausseMax) ** (semainesDeCharge - 1),
  );
  return { volume, longue };
}

export function estimerMarathon(p: Profil): number {
  const pic = picAtteignable(p);
  // Plus le volume est faible, plus on ralentit entre 10 km et marathon.
  const exposant = 1.06 + 0.06 * Math.min(1, Math.max(0, (55 - pic.volume) / 25));
  const base = p.reference
    ? { s: p.reference.secondes, km: p.reference.distance === '10k' ? KM.dix : KM.semi }
    : { s: 3600, km: 3600 / seuilDuProfil(p) };
  const minutes = riegel(base.s, base.km, KM.marathon, exposant) / 60;
  const manqueLongue = Math.max(0, 22 - pic.longue);
  return minutes * (1 + 0.006 * manqueLongue);
}

export function testerFaisabilite(p: Profil, objectif: number = CONFIG.marathon.objectifMin): Faisabilite {
  const est = estimerMarathon(p);
  const pic = picAtteignable(p);
  const verdict: Verdict = est <= objectif * 1.01 ? 'atteignable' : est <= objectif * 1.04 ? 'ambitieux' : 'hors_portee';

  const explications = [
    p.reference
      ? `Ton temps sur ${p.reference.distance === '10k' ? '10 km' : 'semi'} et ton volume donnent environ ${formatDuree(est)} au marathon.`
      : `Sans temps de référence, j'estime environ ${formatDuree(est)} à partir de ton allure habituelle. C'est approximatif : un 10 km chronométré affinerait.`,
    `En montant de 10 % maximum par semaine, ton volume peut atteindre ${Math.round(pic.volume)} km et ta sortie longue ${Math.floor(pic.longue)} km avant l'affûtage.`,
  ];
  if (pic.longue < 20) {
    explications.push('Ta plus longue sortie restera sous 20 km : les 10 derniers kilomètres seront à gérer avec prudence.');
  }
  if (p.sortiesParSemaine < 3) {
    explications.push('Tu cours moins de 3 fois par semaine : passer à 3 courses est déjà un vrai changement, garde les premières semaines très faciles.');
  }

  const repli = CONFIG.marathon.replisMin.find((m) => est <= m * 1.01) ?? null;
  const choix: number[] = [objectif, ...CONFIG.marathon.replisMin.filter((m) => m > objectif)];
  const options: OptionObjectif[] = choix.map((minutes) => ({ minutes, libelle: formatDuree(minutes), recommande: false }));
  const finir = Math.ceil(est / 15) * 15;
  if (repli === null && verdict === 'hors_portee') {
    options.push({ minutes: finir, libelle: `Terminer, sans pression (environ ${formatDuree(finir)})`, recommande: false });
  }
  const conseille = verdict === 'atteignable' ? objectif : (repli ?? (verdict === 'hors_portee' ? finir : objectif));
  for (const o of options) o.recommande = o.minutes === conseille;

  explications.push(
    verdict === 'atteignable'
      ? `${formatDuree(objectif)} est cohérent avec ta base.`
      : verdict === 'ambitieux'
        ? `${formatDuree(objectif)} est ambitieux : possible un très bon jour. ${formatDuree(conseille)} laisse de la marge.`
        : `${formatDuree(objectif)} demande une allure nettement plus rapide que ton estimation. Partir trop vite se paie après le 30e km. ${options.find((o) => o.recommande)!.libelle} est plus sûr.`,
  );
  return {
    verdict, estimationMin: est, fiable: p.reference !== null,
    volumePicKm: pic.volume, longuePicKm: pic.longue, explications, options,
  };
}

/** Points d'attention pour le half, sans effet sur le plan marathon. */
export function alertesHalf(p: Profil): string[] {
  const a: string[] = [];
  if (!p.natation.piscine) a.push('Sans accès à une piscine, 1,9 km de nage en juin est risqué. Trouve une piscine ou un plan d\'eau surveillé avant la reprise, fin mars.');
  if (p.natation.continu === 25) a.push('Tu pars de 25 m en continu : quelques cours avec un maître-nageur t\'aideront beaucoup.');
  if (p.velo.materiel === 'aucun') a.push('Il te faudra un vélo en état et un casque pour la phase half, dès la fin mars.');
  if (p.velo.materiel === 'home_trainer') a.push('Avec un home trainer seul, prévois quelques sorties sur route avant la course.');
  return a;
}

/** Volume hebdomadaire estimé quand l'athlète ne le connaît pas. */
export const estimerVolume = (sorties: number, longueKm: number): number =>
  Math.max(5, Math.round(longueKm + Math.max(0, sorties - 1) * longueKm * 0.6));
