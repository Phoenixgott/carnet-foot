/** Dates manipulées en chaînes ISO (AAAA-MM-JJ), calculs en UTC : pas de piège de changement d'heure. */
const JOUR_MS = 86_400_000;

export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const;

const versMs = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

export const ajouterJours = (iso: string, n: number): string =>
  new Date(versMs(iso) + n * JOUR_MS).toISOString().slice(0, 10);

export const ecartJours = (de: string, a: string): number => Math.round((versMs(a) - versMs(de)) / JOUR_MS);

/** 0 = lundi ... 6 = dimanche */
export const jourSemaine = (iso: string): number => (new Date(versMs(iso)).getUTCDay() + 6) % 7;

export const lundiDe = (iso: string): string => ajouterJours(iso, -jourSemaine(iso));

/** jj/mm/aaaa */
export const formatDate = (iso: string): string => iso.split('-').reverse().join('/');
/** jj/mm */
export const formatDateCourte = (iso: string): string => formatDate(iso).slice(0, 5);

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'] as const;
export const moisDe = (iso: string): string => MOIS[Number(iso.slice(5, 7)) - 1]!;
/** « mardi 12 janvier » */
export const formatDateLongue = (iso: string): string =>
  `${JOURS[jourSemaine(iso)]} ${iso.endsWith('-01') ? '1er' : Number(iso.slice(8))} ${moisDe(iso)}`;

/** Date locale du téléphone au format ISO. */
export const isoLocal = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
