import type { Profil } from './types';

export const KM = { dix: 10, semi: 21.0975, trente: 30, marathon: 42.195 } as const;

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

export function seuilDuProfil(p: Pick<Profil, 'reference' | 'allureHabituelle'>): number {
  if (p.reference) {
    return allureSeuil(p.reference.secondes, p.reference.distance === '10k' ? KM.dix : KM.semi);
  }
  return p.allureHabituelle * PART_FOOTING;
}

export interface Zone {
  numero: 1 | 2 | 3 | 4 | 5;
  nom: string;
  usage: string;
  /** s/km ; null = pas de borne (zone 1 : aussi lent que voulu, zone 5 : plus vite). */
  rapide: number | null;
  lente: number | null;
}

/** Bornes en % de la vitesse seuil. */
export function calculerZones(seuil: number): Zone[] {
  const a = (part: number) => Math.round(seuil / part);
  return [
    { numero: 1, nom: 'Récupération', usage: 'Footing très lent, retour au calme', rapide: a(0.78), lente: null },
    { numero: 2, nom: 'Endurance', usage: 'Footings et sorties longues, tu peux parler', rapide: a(0.88), lente: a(0.78) },
    { numero: 3, nom: 'Tempo', usage: 'Allure marathon à semi, phrases courtes', rapide: a(0.95), lente: a(0.88) },
    { numero: 4, nom: 'Seuil', usage: 'Allure tenable environ 1 h', rapide: a(1.02), lente: a(0.95) },
    { numero: 5, nom: 'Vitesse', usage: 'Fractionné court', rapide: null, lente: a(1.02) },
  ];
}

/** Allure facile : celle de l'athlète, ramenée en zone 2 si elle est trop rapide. */
export function allureFacile(p: Pick<Profil, 'reference' | 'allureHabituelle'>): number {
  return Math.round(Math.max(p.allureHabituelle, seuilDuProfil(p) / 0.88));
}

export const allureMarathon = (objectifMin: number): number => (objectifMin * 60) / KM.marathon;

export interface Passage { nom: string; km: number; secondes: number }

/** Temps de passage à allure régulière. */
export function passagesMarathon(objectifMin: number): Passage[] {
  const allure = allureMarathon(objectifMin);
  return [
    { nom: '10 km', km: KM.dix },
    { nom: 'Semi', km: KM.semi },
    { nom: '30 km', km: KM.trente },
    { nom: 'Arrivée', km: KM.marathon },
  ].map((p) => ({ ...p, secondes: Math.round(allure * p.km) }));
}

/** 363 -> « 6:03 » */
export function formatAllure(s: number): string {
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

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
