import { CONFIG } from '../config';
import { allureFacile, allureNage, formatAllure, formatVitesse, vitessesVelo } from './allures';
import { ajouterJours } from './dates';
import { REPOS as REPOS_NAGE } from './natation';
import type { Phase, Profil, Seance, Semaine, Suivi, TypeSeance } from './types';

/** Sports dont l'allure peut être corrigée d'après les séances notées. */
export type SportAllure = 'course' | 'natation' | 'velo';

export interface PropositionAllure {
  sport: SportAllure;
  sens: 'plus_vite' | 'moins_vite';
  /** Multiplie le temps au km ou aux 100 m : 0,97 = 3 % plus vite. */
  facteur: number;
  seances: number;
  ressenti: number;
  avant: string;
  apres: string;
}

/** Séances régulières seulement : le fractionné, les pauses des séries, l'eau libre et les enchaînements faussent la comparaison. */
const COMPARABLES: Record<SportAllure, TypeSeance[]> = {
  course: ['footing', 'longue'],
  natation: ['natation'],
  velo: ['velo_facile', 'velo_long'],
};

const mediane = (x: number[]): number => {
  const t = [...x].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m]! : (t[m - 1]! + t[m]!) / 2;
};

/** Minutes par km attendues. Quand la durée est arrondie, on repart de l'allure plutôt que de la distance. */
function rythmePrevu(s: Seance, phase: Phase, p: Profil): number {
  if (s.sport === 'natation') return (allureNage(p) * 10 * REPOS_NAGE) / 60;
  if (s.sport === 'velo') return s.type === 'velo_facile' ? 60 / vitessesVelo(p).facile : s.dureeMin / Math.max(1, s.kmVelo);
  return phase === 'A' ? s.dureeMin / Math.max(1, s.kmCourse) : allureFacile(p) / 60;
}

/** Profil corrigé. Le temps de référence saisi par l'athlète n'est jamais modifié. */
export function profilAjuste(p: Profil, sport: SportAllure, facteur: number): Profil {
  if (sport === 'course') return { ...p, coefAllure: Math.round((p.coefAllure ?? 1) * facteur * 1000) / 1000 };
  if (sport === 'natation') return { ...p, natation: { ...p.natation, allure100: Math.round(allureNage(p) * facteur) } };
  const v = vitessesVelo(p).endurance;
  const demi = Math.round((v / facteur) * 2) / 2;
  return { ...p, velo: { ...p.velo, vitesse: demi === v ? v + (facteur < 1 ? 0.5 : -0.5) : demi } };
}

const afficher = (p: Profil, sport: SportAllure): string =>
  sport === 'course' ? `${formatAllure(allureFacile(p))}/km` : sport === 'natation' ? `${formatAllure(allureNage(p))}/100 m` : formatVitesse(vitessesVelo(p).endurance);

/**
 * Compare les séances notées à ce qui était prévu. Il faut au moins trois séances du même sport
 * avec distance, durée et ressenti, et que l'allure ET le ressenti aillent dans le même sens.
 * `decisions` : date de la dernière réponse par sport ; seules les séances d'après comptent.
 */
export function proposerAllure(
  plan: Semaine[], suivi: Suivi, p: Profil, decisions: Partial<Record<SportAllure, string>>, aujourdhui: string,
): PropositionAllure | null {
  const { seances: nbMin, jours, ecart, correction, facile, dur } = CONFIG.ajustementAllure;
  for (const sport of ['course', 'natation', 'velo'] as const) {
    const depuis = ajouterJours(aujourdhui, -jours[sport]);
    const notees = plan
      .filter((x) => x.phase === 'C' || (x.phase === 'A' && sport !== 'natation'))
      .flatMap((x) => x.seances.map((s) => ({ s, phase: x.phase })))
      .filter(({ s }) => COMPARABLES[sport].includes(s.type) && s.date >= depuis && s.date > (decisions[sport] ?? ''))
      .flatMap(({ s, phase }) => {
        const r = suivi[s.id];
        return r?.statut === 'fait' && r.km && r.minutes && r.ressenti !== null
          ? [{ ratio: r.minutes / r.km / rythmePrevu(s, phase, p), ressenti: r.ressenti }] : [];
      })
      .slice(-5);
    if (notees.length < nbMin) continue;
    const ratio = mediane(notees.map((x) => x.ratio));
    const ressenti = mediane(notees.map((x) => x.ressenti));
    const plusVite = ratio <= 1 - ecart[sport] && ressenti <= facile;
    if (!plusVite && !(ratio >= 1 + ecart[sport] && ressenti >= dur)) continue;
    // On ne fait que la moitié du chemin, et jamais plus de 3 % d'un coup.
    const moitie = (1 + ratio) / 2;
    const facteur = plusVite ? Math.max(1 - correction, moitie) : Math.min(1 + correction, moitie);
    return {
      sport, sens: plusVite ? 'plus_vite' : 'moins_vite', facteur, seances: notees.length, ressenti,
      avant: afficher(p, sport), apres: afficher(profilAjuste(p, sport, facteur), sport),
    };
  }
  return null;
}
