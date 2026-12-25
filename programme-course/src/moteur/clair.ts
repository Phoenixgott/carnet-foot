/** Le programme dit avec des mots de tous les jours. Pures fonctions d'affichage : elles ne changent aucun calcul. */
import { NOMS_TYPES, estJourJ } from './seances';
import type { Profil, Seance, Semaine, TypeSeance } from './types';

export interface LigneClaire { quoi: string; allure?: string }
export interface EtapeClaire extends LigneClaire {
  note?: string;
  /** Lignes à répéter ce nombre de fois. */
  fois?: number;
  lignes?: LigneClaire[];
}

/** « 1h33 » devient « 1 h 33 », « 2h00 » devient « 2 heures ». */
export function dureeClaire(t: string): string {
  const h = /^(\d+)h(\d\d)$/.exec(t);
  if (!h) return t.replace(/^(\d+) s$/, '$1 secondes');
  return h[2] === '00' ? `${h[1]} heure${h[1] === '1' ? '' : 's'}` : `${h[1]} h ${h[2]}`;
}
/** « 6:40 » devient « 6 min 40 ». */
export const tempsClair = (t: string): string => {
  const [m, s] = t.split(':');
  return s === undefined ? dureeClaire(t) : m === '0' ? `${Number(s)} secondes` : s === '00' ? `${m} min` : `${m} min ${s}`;
};
/** Un temps de course en secondes : « 55 min 30 », « 2 h 02 ». Arrondi à la minute sur demande. */
export function chronoClair(secondes: number, arrondi = false): string {
  const t = arrondi ? Math.round(secondes / 60) * 60 : Math.round(secondes);
  const [h, m, s] = [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60];
  const deux = (x: number) => String(x).padStart(2, '0');
  return h ? `${h} h ${deux(m)}${s ? ` min ${deux(s)}` : ''}` : `${m} min${s ? ` ${deux(s)}` : ''}`;
}
/** « 6:40/km » devient « 6 min 40 par km ». Une vitesse à vélo reste en km/h. */
export const allureClaire = (a: string): string => a
  .replace(/(\d+:\d\d)\/km/g, (_, t: string) => `${tempsClair(t)} par km`)
  .replace(/(\d+:\d\d)\/100 m/g, (_, t: string) => `${tempsClair(t)} aux 100 m`);

const A = '(\\d+:\\d\\d/km|\\d+:\\d\\d/100 m|[\\d,]+ km/h)';
const re = (t: string) => new RegExp(`^${t.replaceAll('{A}', A)}$`);
const R = {
  accelerations: re('(Pour finir : )?(\\d+) × (\\d+) s à {A}, (\\d+) s à {A} entre chaque'),
  repetitions: re('(\\d+) × (.+?) à {A}(?: \\((.+?) chacun\\))?, récupération (.+?) à {A}'),
  velo: re('(.+?) à {A}, soit (\\d+) km'),
  blocsVelo: re('(\\d+) × (.+?) à {A}, (.+?) à {A} entre les blocs'),
  nage: re('(?:(Échauffement|Retour au calme) : )?(.+? m)( sans t\'arrêter)? à {A} \\((.+?)\\)'),
  longueurs: re('(?:Technique : )?(\\d+) × (.+? m) à {A} \\((.+?) chacun\\), (\\d+) s de repos.*'),
  course: re('Course : (.+?) à {A}'),
  simple: re('(\\d.*?) à {A}'),
};

const rythme = (type: TypeSeance): string =>
  type === 'fractionne' ? 'vite' : type === 'allure_semi' ? 'à bon rythme' : 'au rythme du marathon';

/** Traduit une étape. `i` est sa place dans la séance, `total` le nombre d'étapes. */
export function etapeClaire(brut: string, type: TypeSeance, i: number, total: number): EtapeClaire {
  const e = brut.replace(/[\u202f\u00a0]/g, ' ');
  let m = R.accelerations.exec(e);
  if (m) {
    return {
      quoi: m[1] ? 'Pour finir' : 'Des petites accélérations', fois: Number(m[2]),
      lignes: [{ quoi: `${m[3]} secondes vite`, allure: allureClaire(m[4]!) }, { quoi: `${m[5]} secondes doucement`, allure: allureClaire(m[6]!) }],
    };
  }
  m = R.repetitions.exec(e);
  if (m) {
    const [, fois, dose, allure, chacun, repos, lente] = m;
    return {
      quoi: 'Le plus important', fois: Number(fois),
      lignes: [{ quoi: `${dureeClaire(dose!)} ${rythme(type)}${chacun ? `, en ${tempsClair(chacun)}` : ''}`, allure: allureClaire(allure!) }, { quoi: `${dureeClaire(repos!)} doucement`, allure: allureClaire(lente!) }],
    };
  }
  m = R.blocsVelo.exec(e);
  if (m) {
    return {
      quoi: 'Le plus important', fois: Number(m[1]),
      lignes: [{ quoi: `${dureeClaire(m[2]!)} plus fort`, allure: m[3]! }, { quoi: `${dureeClaire(m[4]!)} tranquillement`, allure: m[5]! }],
    };
  }
  m = R.velo.exec(e);
  if (m) return { quoi: `${dureeClaire(m[1]!)} de vélo`, allure: m[2]!, note: `environ ${m[3]} km` };
  m = R.longueurs.exec(e);
  if (m) {
    return {
      quoi: 'Des petites distances', fois: Number(m[1]),
      lignes: [{ quoi: `${m[2]}, en ${tempsClair(m[4]!)}`, allure: allureClaire(m[3]!) }, { quoi: `${m[5]} secondes de repos` }],
    };
  }
  m = R.nage.exec(e);
  if (m) {
    const quoi = m[1] === 'Échauffement' ? `${m[2]} pour t'échauffer` : m[1] ? `${m[2]} tranquilles pour finir` : `${m[2]} sans t'arrêter`;
    return { quoi, allure: allureClaire(m[4]!), note: `environ ${dureeClaire(m[5]!)}` };
  }
  m = R.course.exec(e);
  if (m) return { quoi: `${dureeClaire(m[1]!)} de course tranquille`, allure: allureClaire(m[2]!) };
  m = R.simple.exec(e);
  if (m) {
    // Un bloc unique au milieu de la séance se court à l'allure travaillée, le reste tranquillement.
    const milieu = i === 1 && total >= 3;
    const velo = m[2]!.endsWith('km/h');
    return { quoi: `${dureeClaire(m[1]!)} ${milieu ? (velo ? 'plus fort' : rythme(type)) : velo ? 'de vélo tranquille' : 'tranquillement'}`, allure: allureClaire(m[2]!) };
  }
  if (e.startsWith('Transition : enchaîne')) return { quoi: 'Pose le vélo et pars courir', note: 'en moins de 5 min' };
  const k = e.indexOf(' : ');
  const clair = (t: string) => allureClaire(t.replace(/(\d+):(\d\d):(\d\d)/g, (_, h, m, x) => chronoClair(Number(h) * 3600 + Number(m) * 60 + Number(x), true)))
    .replace(/\d+:\d\d/g, tempsClair).replace(/\d+h\d\d/g, dureeClaire);
  return k < 0 ? { quoi: clair(e).replace(', semi en', ', la moitié en') } : { quoi: e.slice(0, k).replace('Transition', 'Tu te changes'), note: clair(e.slice(k + 3)) };
}

export const etapesClaires = (s: Seance): EtapeClaire[] => s.etapes.map((e, i) => etapeClaire(e, s.type, i, s.etapes.length));

/** Nom de la séance, y compris pour une semaine validée avec une ancienne version. */
export const titreClair = (s: Pick<Seance, 'type'>): string => NOMS_TYPES[s.type];

export const NOMS_SEMAINES: Record<Semaine['type'], string> = {
  charge: 'Semaine d\'entraînement', allegee: 'Semaine plus légère', affutage: 'On se repose avant la course', course: 'Semaine de la course', recuperation: 'Repos après le marathon',
};

/** Les mots qui peuvent bloquer, selon la séance. */
export function motsClairs(s: Seance): { mot: string; sens: string }[] {
  const mots: { mot: string; sens: string }[] = [];
  if (!s.cible || estJourJ(s.type)) return mots;
  const allure = allureClaire(s.cible.split(',')[0]!);
  if (s.sport === 'course' || s.sport === 'brick') mots.push({ mot: s.sport === 'brick' ? allureClaire(s.cible.split(', puis ')[1]!) : allure, sens: 'C\'est le temps que tu mets pour courir 1 kilomètre. Ta montre appelle ça « l\'allure ». Sans montre : cours assez doucement pour pouvoir parler.' });
  if (s.sport === 'natation') mots.push({ mot: allure, sens: 'C\'est le temps que tu mets pour nager 100 mètres : 4 longueurs d\'un bassin de 25 m, ou 2 longueurs d\'un bassin de 50 m.' });
  if (s.sport === 'velo' || s.sport === 'brick') mots.push({ mot: 'km/h', sens: 'C\'est la vitesse affichée par ton compteur. Sans compteur : roule à un rythme où tu peux parler.' });
  return mots;
}

export const RESSENTIS = [
  { v: 2, n: 1, l: 'Très facile' }, { v: 4, n: 2, l: 'Facile' }, { v: 5, n: 3, l: 'Normal' }, { v: 7, n: 4, l: 'Dur' }, { v: 9, n: 5, l: 'Très dur' },
] as const;
/** Les anciennes notes de 1 à 10 rejoignent l'une des cinq réponses. */
export const ressentiClair = (r: number) => RESSENTIS[r <= 2 ? 0 : r <= 4 ? 1 : r <= 6 ? 2 : r <= 8 ? 3 : 4]!;

/** « dans 61 jours », « demain », « aujourd'hui ». */
export const dansCombien = (j: number): string => (j < 0 ? 'terminé' : j === 0 ? 'aujourd\'hui' : j === 1 ? 'demain' : `dans ${j} jours`);

/** Ce qu'il faut prévoir avant le triathlon, selon le matériel. */
export function aPrevoir(p: Profil): string[] {
  const a: string[] = [];
  if (!p.natation.piscine) a.push('Il te faudra une piscine ou un plan d\'eau surveillé, au plus tard fin mars : on ne prépare pas 1 900 m de nage sans nager.');
  if (p.velo.materiel === 'aucun') a.push('Il te faudra un vélo en bon état et un casque, au plus tard fin mars.');
  if (p.velo.materiel === 'home_trainer') a.push('Prévois quelques sorties sur la route avant la course.');
  return a;
}
