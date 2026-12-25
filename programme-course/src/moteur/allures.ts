import { CONFIG } from '../config';
import type { Profil, Sport } from './types';

export const KM = { dix: 10, semi: 21.0975, marathon: 42.195 } as const;

/** Formule de Riegel : T2 = T1 x (D2/D1)^exposant. */
export const riegel = (secondes: number, de: number, a: number, exposant = 1.06): number =>
  secondes * (a / de) ** exposant;

/** Allure seuil (s/km) : allure tenable environ une heure en course. */
export function allureSeuil(secondes: number, km: number, exposant = 1.06): number {
  const kmEnUneHeure = km * (3600 / secondes) ** (1 / exposant);
  return 3600 / kmEnUneHeure;
}

/** Une allure de footing habituelle correspond à environ 82 % de la vitesse seuil. */
export const PART_FOOTING = 0.82;

type ProfilCourse = Pick<Profil, 'reference' | 'allureHabituelle' | 'coefAllure'>;

export function seuilDuProfil(p: ProfilCourse): number {
  const coef = p.coefAllure ?? 1;
  if (p.reference) {
    return coef * allureSeuil(p.reference.secondes, p.reference.distance === '10k' ? KM.dix : KM.semi);
  }
  return coef * p.allureHabituelle * PART_FOOTING;
}

/** Allure facile : celle de l'athlète, ramenée à 88 % de la vitesse seuil si elle est trop rapide. */
export function allureFacile(p: ProfilCourse): number {
  return Math.round(Math.max((p.coefAllure ?? 1) * p.allureHabituelle, seuilDuProfil(p) / 0.88));
}

/** Allure tenable en course sur une distance donnée (s/km), à partir de l'allure seuil. */
export const allureCourse = (seuil: number, km: number): number => riegel(3600, 3600 / seuil, km) / km;

export interface AlluresPlan { recup: number; facile: number; marathon: number; semi: number; vite: number }

/** Les cinq allures utilisées dans toutes les séances de course, en s/km. */
export function alluresDuPlan(p: ProfilCourse, objectifMin: number): AlluresPlan {
  const seuil = seuilDuProfil(p);
  const facile = allureFacile(p);
  const marathon = allureMarathon(objectifMin);
  // Toujours dans l'ordre, même avec un objectif très ambitieux.
  const semi = Math.min(allureCourse(seuil, KM.semi), marathon - 8);
  const vite = Math.min(allureCourse(seuil, 5), semi - 15);
  return { recup: Math.round(facile * 1.08), facile, marathon: Math.round(marathon), semi: Math.round(semi), vite: Math.round(vite) };
}

/** Allure de nage estimée selon la distance tenue sans arrêt, en s/100 m. */
const NAGE_ESTIMEE = { 25: 180, 100: 170, 500: 150, 1000: 135 } as const;
export const allureNage = (p: Pick<Profil, 'natation'>): number => p.natation.allure100 ?? NAGE_ESTIMEE[p.natation.continu];

export const VITESSE_VELO = 25; // km/h, sorties d'endurance
export function vitessesVelo(p: Pick<Profil, 'velo'>): { facile: number; endurance: number; half: number; soutenue: number } {
  const v = p.velo.vitesse ?? VITESSE_VELO;
  const demi = (x: number) => Math.round(x * 2) / 2;
  return { facile: demi(v * 0.9), endurance: v, half: demi(v * 1.04), soutenue: demi(v * 1.14) };
}

export interface EtapeHalf { nom: string; allure: string; minutes: number; cumul: number; limite: number | null }

/** Temps prévus au half, avec les limites de l'organisateur. */
export function passagesHalf(p: Profil): EtapeHalf[] {
  const nage = Math.round(allureNage(p) * 1.05); // eau libre : trajectoire et vagues
  const velo = vitessesVelo(p).endurance;
  const course = Math.round(allureFacile(p) * 1.05); // jambes fatiguées par le vélo
  const { natationM, veloKm, courseKm, limitesMin } = CONFIG.half;
  const lignes: [string, string, number, number | null][] = [
    ['Natation', `${formatAllure(nage)}/100 m`, (natationM / 100) * nage / 60, limitesMin[0]],
    ['Transition', '', 6, null],
    ['Vélo', formatVitesse(velo), (veloKm / velo) * 60, limitesMin[1]],
    ['Transition', '', 4, null],
    ['Course', `${formatAllure(course)}/km`, (courseKm * course) / 60, limitesMin[2]],
  ];
  let cumul = 0;
  return lignes.map(([nom, allure, minutes, limite]) => { cumul += minutes; return { nom, allure, minutes, cumul, limite }; });
}

export const allureMarathon = (objectifMin: number): number => (objectifMin * 60) / KM.marathon;

export interface Passage { nom: string; km: number; secondes: number }

/** Temps de passage à allure régulière. */
export function passagesMarathon(objectifMin: number): Passage[] {
  const allure = allureMarathon(objectifMin);
  return [
    ...[5, 10, 15, 20].map((km) => ({ nom: `${km} km`, km })),
    { nom: 'Semi', km: KM.semi },
    ...[25, 30, 35, 40].map((km) => ({ nom: `${km} km`, km })),
    { nom: 'Arrivée', km: KM.marathon },
  ].map((p) => ({ ...p, secondes: Math.round(allure * p.km) }));
}

/** 363 -> « 6:03 » */
export function formatAllure(s: number): string {
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

/** Allure tenue sur une séance notée, dans l'unité du sport ; null si on ne peut pas la calculer. */
export function allureReelle(sport: Sport, km: number | null, minutes: number | null): string | null {
  if (!km || !minutes || km <= 0 || minutes <= 0) return null;
  if (sport === 'course') return `${formatAllure((minutes * 60) / km)}/km`;
  if (sport === 'natation') return `${formatAllure((minutes * 6) / km)}/100 m`;
  return sport === 'velo' ? formatVitesse(km / (minutes / 60)) : null;
}

/** Bornes au-delà desquelles une saisie est sûrement une faute de frappe (min/km, min/100 m, km/h). */
export function saisieDouteuse(sport: Sport, km: number | null, minutes: number | null): boolean {
  if (!km || !minutes) return false;
  if (sport === 'course') { const a = (minutes * 60) / km; return a < 150 || a > 900; }
  if (sport === 'natation') { const a = (minutes * 6) / km; return a < 55 || a > 420; }
  if (sport === 'velo') { const v = km / (minutes / 60); return v < 6 || v > 55; }
  return false;
}

/** 25.5 -> « 25,5 km/h » */
export const formatVitesse = (v: number): string => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km/h`;

/** 15300 -> « 4 h 15 min » ; avec secondes : « 1:00:26 » */
export function formatChrono(secondes: number): string {
  const t = Math.round(secondes);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** 255 -> « 4h15 », 45 -> « 45 min » */
export function formatDuree(minutes: number): string {
  const t = Math.round(minutes);
  if (t < 60) return `${t} min`;
  return `${Math.floor(t / 60)}h${String(t % 60).padStart(2, '0')}`;
}

/** « 55:30 », « 1:58:00 » ou « 6:45 » -> secondes ; null si illisible. */
export function lireChrono(texte: string): number | null {
  const parts = texte.trim().replace(/h/i, ':').replace(/['’min]+/g, ':').replace(/:$/, '').split(':');
  if (parts.length < 2 || parts.length > 3) return null;
  const n = parts.map((x) => (/^\d{1,3}$/.test(x) ? Number(x) : NaN));
  if (n.some(Number.isNaN) || n.slice(1).some((x) => x >= 60)) return null;
  return n.reduce((acc, x) => acc * 60 + x, 0);
}
