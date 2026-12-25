import { estJourJ, sportDe } from './seances';
import type { Semaine, Suivi } from './types';

/** Points : une séance manquée ne retire jamais rien. */
export const POINTS = { seance: 10, longue: 20, semaineComplete: 25, course: 200 } as const;

const NOMS_NIVEAUX = [
  'Bulbe planté', 'Jeune pousse', 'Tige solide', 'Premier bouton', 'Tulipe en fleur',
  'Tulipe des pavés', 'Tulipe romaine', 'Tulipe d\'eau', 'Tulipe à pédales', 'Tulipe d\'acier', 'Tulipe légendaire',
];

/** Points nécessaires pour atteindre le niveau n : 0, 50, 130, 240... */
export const seuilNiveau = (n: number): number => (n - 1) * 35 + 15 * (n - 1) * (n - 1);

export interface Badge { id: string; nom: string; description: string; obtenu: boolean }
export interface Progression {
  points: number; niveau: number; nomNiveau: string;
  depuis: number; prochain: number;
  seancesFaites: number; kmCourse: number; badges: Badge[];
}

export function calculerProgression(semaines: Semaine[], suivi: Suivi): Progression {
  let points = 0; let faites = 0; let km = 0;
  const faitesListe = semaines.flatMap((s) => s.seances).filter((x) => suivi[x.id]?.statut === 'fait');
  for (const x of faitesListe) {
    faites++;
    const r = suivi[x.id]!;
    points += estJourJ(x.type) ? POINTS.course : ['longue', 'velo_long', 'brick'].includes(x.type) ? POINTS.longue : POINTS.seance;
    if (sportDe(x.type) === 'course') km += r.km ?? x.kmCourse;
    else if (sportDe(x.type) === 'brick') km += x.kmCourse;
  }
  const completes = semaines.filter((s) => s.seances.length > 0 && s.seances.every((x) => suivi[x.id]?.statut === 'fait')).length;
  points += completes * POINTS.semaineComplete;

  let niveau = 1;
  while (points >= seuilNiveau(niveau + 1)) niveau++;
  const a = (f: (x: (typeof faitesListe)[number]) => boolean) => faitesListe.some(f);
  const distance = (x: (typeof faitesListe)[number]) => suivi[x.id]!.km ?? x.kmCourse;
  const badge = (id: string, nom: string, description: string, obtenu: boolean): Badge => ({ id, nom, description, obtenu });
  return {
    points, niveau, nomNiveau: NOMS_NIVEAUX[Math.min(niveau, NOMS_NIVEAUX.length) - 1]!,
    depuis: seuilNiveau(niveau), prochain: seuilNiveau(niveau + 1),
    seancesFaites: faites, kmCourse: Math.round(km * 10) / 10,
    badges: [
      badge('premiere', 'Lancé', 'Première séance faite', faites >= 1),
      badge('longue', 'Longue distance', 'Première sortie longue', a((x) => x.type === 'longue')),
      badge('semaine', 'Semaine pleine', 'Toutes les séances d\'une semaine', completes >= 1),
      badge('vingt', 'Cap des 20', 'Une sortie de 20 km ou plus', a((x) => sportDe(x.type) === 'course' && !estJourJ(x.type) && distance(x) >= 20)),
      badge('quatre', 'Régularité', '4 semaines complètes', completes >= 4),
      badge('rome', 'Marathon de Rome', 'Ligne d\'arrivée franchie', a((x) => x.type === 'marathon')),
      badge('brick', 'Jambes de bois', 'Premier enchaînement vélo + course', a((x) => x.type === 'brick')),
      badge('lac', 'Eau libre', 'Première nage en eau libre', a((x) => x.type === 'eau_libre')),
      badge('half', 'Finisher du Der', 'Triathlon L terminé', a((x) => x.type === 'half')),
    ],
  };
}
