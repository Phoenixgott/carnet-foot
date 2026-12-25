import { estExigeante, estIntense, estJourJ } from './seances';
import type { Cle, Phase, TypeSeance } from './types';

export interface APlacer { cle: Cle; type: TypeSeance; fixe?: number }

const PREFERES: Record<Phase, Partial<Record<Cle, number>>> = {
  // Piscine le lendemain de la longue course, vélo le lendemain de la séance qui fait progresser.
  A: { qualite: 1, natation: 0, velo: 2, footing: 4, extra: 3, longue: 6 },
  B: { footing: 1, natation: 3, velo: 5, extra: 6 },
  C: { natation: 1, velo: 2, footing: 3, natation2: 4, velo_long: 5, longue: 6 },
};

/** Coût d'un placement complet : plus c'est bas, mieux les efforts sont espacés. */
function cout(items: APlacer[], jours: number[], phase: Phase): number {
  let c = 0;
  const semaineMarathon = phase === 'A' && items.some((i) => estJourJ(i.type));
  items.forEach((a, i) => {
    c += Math.abs(jours[i]! - (semaineMarathon && a.cle === 'footing' ? 3 : PREFERES[phase][a.cle] ?? 3));
    if (estIntense(a.type) && jours[i] === 0) c += 2;
    for (let k = i + 1; k < items.length; k++) {
      const b = items[k]!;
      const ecart = jours[k]! - jours[i]!;
      if (Math.abs(ecart) !== 1) continue;
      // Avant Rome, pas de vélo la veille d'une séance qui compte : les jambes doivent être fraîches.
      const [veille, lendemain] = ecart === 1 ? [a, b] : [b, a];
      if (phase === 'A' && veille.type === 'velo_facile' && estExigeante(lendemain.type)) c += 3;
      if (estIntense(a.type) && estIntense(b.type)) c += 12;
      else if ((estIntense(a.type) || estIntense(b.type)) && estExigeante(a.type) && estExigeante(b.type)) c += 6;
      else if (estExigeante(a.type) && estExigeante(b.type)) c += phase === 'C' ? 0 : 4; // en half, vélo long samedi puis course longue dimanche : voulu
    }
  });
  return c;
}

interface Placement { places: ReadonlyMap<Cle, number>; ecartees: readonly Cle[] }

/** Mêmes entrées, même résultat : les 23 semaines partagent peu de configurations différentes. */
const memoire = new Map<string, Placement>();

/**
 * Cherche le meilleur jour pour chaque séance parmi les jours permis.
 * Une séance par jour ; les séances en trop (fin de liste = moins prioritaires) sont écartées.
 */
export function placer(items: APlacer[], joursPermis: number[], phase: Phase): Placement {
  const cle = `${phase}|${joursPermis.join()}|${items.map((i) => `${i.cle}:${i.type}:${i.fixe ?? ''}`).join()}`;
  let r = memoire.get(cle);
  if (!r) {
    if (memoire.size > 500) memoire.clear();
    r = chercher(items, joursPermis, phase);
    memoire.set(cle, r);
  }
  return r;
}

function chercher(items: APlacer[], joursPermis: number[], phase: Phase): Placement {
  const fixes = items.filter((i) => i.fixe !== undefined);
  const libres = joursPermis.filter((j) => !fixes.some((f) => f.fixe === j));
  const mobiles = items.filter((i) => i.fixe === undefined);
  const retenus = mobiles.slice(0, libres.length);
  const ecartees = mobiles.slice(libres.length).map((i) => i.cle);

  const ordre = [...fixes, ...retenus];
  let meilleur = Infinity;
  let choix: number[] = [];
  const courant = fixes.map((f) => f.fixe!);
  const pris = new Set<number>();
  const explorer = (i: number): void => {
    if (i === ordre.length) {
      const c = cout(ordre, courant, phase);
      if (c < meilleur) { meilleur = c; choix = [...courant]; }
      return;
    }
    for (const j of libres) {
      if (pris.has(j)) continue;
      pris.add(j); courant.push(j);
      explorer(i + 1);
      courant.pop(); pris.delete(j);
    }
  };
  explorer(fixes.length);
  return { places: new Map(ordre.map((o, i) => [o.cle, choix[i]!])), ecartees };
}

/** Raison pour laquelle une séance ne peut pas aller ce jour-là, ou null. */
export function interdit(type: TypeSeance, jour: number, jourCourse: number | null): string | null {
  if (jourCourse === null || estJourJ(type)) return null;
  if (jour === jourCourse) return 'C\'est le jour de ta course.';
  if (jour > jourCourse) return 'Après la course, place au repos.';
  if (estIntense(type) && jour >= jourCourse - 2) return 'Rien de dur dans les deux jours avant une course.';
  if (estExigeante(type) && jour >= jourCourse - 2) return 'Pas de séance longue juste avant une course.';
  return null;
}
