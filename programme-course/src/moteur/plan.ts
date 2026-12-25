import { CONFIG } from '../config';
import { allureFacile, formatDuree, vitessesVelo } from './allures';
import { type InfoSemaine, NB_C, NB_CHARGE_A, PREMIERE_C, REPERES_C, SEMAINES, SEMAINE_RECUP, courseDeLaSemaine } from './calendrier';
import { dureeClaire } from './clair';
import { ecartJours } from './dates';
import { continuNatation, minutesNatation, semaineDeNatation } from './natation';
import { type APlacer, interdit, placer } from './placement';
import { NOMS_TYPES, type ContexteSeance, type Dose, arrondi, creerSeance, estIntense, estJourJ, plancher, sportDe } from './seances';
import type { Ajustement, Cle, ContextePlan, Phase, Profil, Seance, Semaine, Suivi, TypeSeance } from './types';

const { departKm, departLongueKm, picKm } = CONFIG.programme;

export const AJUSTEMENT_NEUTRE: Ajustement = {
  version: 'normale', facteur: 1, sansIntensite: false, nbSeances: null,
  joursBloques: [], types: {}, jours: {}, retirees: [], gel: false,
};

/** Contexte complet : `conservees` = séances déjà faites ou passées d'une semaine rouverte. */
export interface Contexte extends ContextePlan {
  conservees?: Record<number, Seance[]>;
  /** Création du profil : avant, l'app ne sait rien et suppose une semaine de départ. */
  depuis?: string;
}

interface Charge { km: number; minutes: number; longueKm: number }

// ---------------------------------------------------------------- volumes

/** Volume dans l'unité de la phase : km de course (A), minutes (B et C). */
export const volumeSemaine = (s: Semaine): number => (s.phase === 'A' ? s.kmCourse : s.minutes);

/** Part réellement faite d'une séance : 1 si non notée (bénéfice du doute), 0 si passée. */
function partFaite(s: Seance, suivi: Suivi): number {
  const r = suivi[s.id];
  if (!r) return 1;
  if (r.statut === 'sautee') return 0;
  if (r.minutes !== null && s.dureeMin > 0) return Math.min(1, r.minutes / s.dureeMin);
  if (r.km !== null) {
    const prevu = s.sport === 'velo' || s.sport === 'brick' ? s.kmVelo : s.sport === 'natation' ? s.mNatation / 1000 : s.kmCourse;
    if (prevu > 0) return Math.min(1, r.km / prevu);
  }
  return 1;
}

function chargeEffective(s: Semaine, c: Contexte): Charge {
  const r: Charge = { km: 0, minutes: 0, longueKm: 0 };
  for (const x of s.seances) {
    if (estJourJ(x.type)) continue;
    const part = partFaite(x, c.suivi);
    r.km += x.kmCourse * part;
    r.minutes += x.dureeMin * part;
    if (x.type === 'longue') r.longueKm = Math.max(r.longueKm, x.kmCourse * part);
  }
  return r;
}

/** Ressenti moyen très élevé la semaine précédente : on ne monte pas. */
export function ressentiEleve(s: Semaine | undefined, suivi: Suivi): boolean {
  if (!s) return false;
  const notes = s.seances.filter((x) => !estJourJ(x.type)).map((x) => suivi[x.id]?.ressenti).filter((x): x is number => typeof x === 'number');
  return notes.length >= 2 && notes.reduce((a, b) => a + b, 0) / notes.length >= 8;
}

// ---------------------------------------------------------------- modèle de semaine

/** Séances de la semaine, de la plus à la moins prioritaire. */
function modele(info: InfoSemaine, nb: number, p: Profil): APlacer[] {
  const course = courseDeLaSemaine(info.numero);
  // Que de la course, du vélo et de la natation : sans piscine ni vélo, la place reste libre.
  const natation: APlacer[] = p.natation.piscine ? [{ cle: 'natation', type: 'natation' }] : [];
  const velo: APlacer[] = p.velo.materiel === 'aucun' ? [] : [{ cle: 'velo', type: 'velo_facile' }];

  if (info.phase === 'B') {
    // 1re semaine sans courir ; ensuite, reprise très douce.
    const liste: APlacer[] = info.numPhase === 1 ? [...natation, ...velo]
      : [{ cle: 'footing', type: 'footing' }, ...natation, ...velo, { cle: 'extra', type: 'footing' }];
    return liste.slice(0, Math.max(1, nb));
  }
  if (info.phase === 'A') {
    const i = info.numPhase;
    // Trois courses, plus une séance qui alterne : piscine une semaine, vélo la suivante.
    const quatrieme = semaineDeNatation(info.numero) && natation.length ? natation : velo;
    if (info.type === 'course') {
      const avant: APlacer[] = [{ cle: 'footing', type: 'footing' }, { cle: 'qualite', type: 'footing' }];
      return [{ cle: 'jour_j', type: 'marathon', fixe: course!.jour }, ...avant.slice(0, Math.max(1, nb - 1))];
    }
    // Semaine 1 : accélérations. Fractionné court en 2, 4 et 6, allure semi en 3, 5 et 7, rappel d'allure marathon à l'affûtage.
    const qualite: TypeSeance =
      info.type === 'affutage' ? 'allure_marathon' : i % 2 === 0 ? 'fractionne' : i >= 3 ? 'allure_semi' : 'footing';
    const liste: APlacer[] = [
      { cle: 'longue', type: 'longue' },
      { cle: 'qualite', type: qualite },
      { cle: 'footing', type: 'footing' },
      ...quatrieme,
      { cle: 'extra', type: 'footing' },
    ];
    return liste.slice(0, nb);
  }
  // Phase C
  const i = info.numPhase;
  const nage: APlacer = { cle: 'natation', type: i > REPERES_C.natationComplete && info.type !== 'course' ? 'eau_libre' : 'natation' };
  if (info.type === 'course') {
    const avant: APlacer[] = [{ cle: 'velo', type: 'velo_facile' }, nage, { cle: 'footing', type: 'footing' }];
    return [{ cle: 'jour_j', type: 'half', fixe: course!.jour }, ...avant.slice(0, Math.max(1, nb - 1))];
  }
  const intensite = info.type === 'charge' && i >= REPERES_C.intensiteDe && i <= REPERES_C.intensiteA;
  const liste: APlacer[] = [
    { cle: 'velo_long', type: i >= REPERES_C.brick ? 'brick' : 'velo_long' },
    { cle: 'longue', type: 'longue' },
    nage,
    { cle: 'velo', type: intensite ? 'velo_intensite' : 'velo_facile' },
    { cle: 'natation2', type: 'natation_series' },
    { cle: 'footing', type: 'footing' },
  ];
  return liste.slice(0, nb);
}

/** null : ni vélo ni piscine, la séance disparaît. */
function sansImpact(type: TypeSeance, cle: Cle, p: Profil): TypeSeance | null {
  if (type === 'brick') return 'velo_long';
  if (sportDe(type) !== 'course' || estJourJ(type)) return type;
  if (p.velo.materiel !== 'aucun') return 'velo_facile';
  return p.natation.piscine && cle !== 'extra' ? 'natation' : null;
}

const ADOUCI: Partial<Record<TypeSeance, TypeSeance>> = { fractionne: 'footing', allure_semi: 'footing', allure_marathon: 'footing', velo_intensite: 'velo_facile' };

// ---------------------------------------------------------------- doses

interface Reference { plafond: number; reference: number; longuePrecedenteKm: number }

/** Répartit les km de course de la phase marathon. */
function dosesA(info: InfoSemaine, items: APlacer[], ref: Reference, facteur: number, facile: number): Map<Cle, Dose> {
  const d = new Map<Cle, Dose>();
  const courses = items.filter((i) => sportDe(i.type) === 'course' && !estJourJ(i.type));
  let autres = courses.filter((i) => i.type !== 'longue');
  const aLongue = courses.some((i) => i.type === 'longue');
  const rang = info.type === 'charge'
    ? info.rangCharge
    : SEMAINES.filter((s) => s.phase === 'A' && s.type === 'charge' && s.numero < info.numero).length - 1;
  const avance = NB_CHARGE_A > 1 ? rang / (NB_CHARGE_A - 1) : 1;

  let total: number;
  if (info.type === 'charge') {
    // Montée régulière, de la première semaine au pic que demande le but.
    const hausse = Math.min(1 + CONFIG.hausseMax, (picKm / departKm) ** (1 / Math.max(1, NB_CHARGE_A - 1)));
    total = Math.min(departKm * hausse ** rang, ref.plafond);
  } else if (info.type === 'allegee') total = ref.reference * CONFIG.semaineAllegee;
  else if (info.type === 'affutage') total = ref.reference * CONFIG.semaineAffutage;
  else total = Math.min(12, ref.reference * 0.25);
  total = plancher(total * facteur, 0.5);

  const longueMax = Math.min(
    CONFIG.longueMaxKm,
    (CONFIG.longueMaxMin * 60) / facile,
    ref.longuePrecedenteKm * (rang === 0 ? 1 : 1 + CONFIG.hausseMax),
    info.type === 'affutage' ? 12 : Infinity,
  );
  const partLongue = info.type === 'affutage' ? 0.5 : 0.5 + 0.12 * avance;
  const longue = plancher(Math.min(total * partLongue, longueMax), 0.5);
  if (aLongue) d.set(courses.find((i) => i.type === 'longue')!.cle, { km: longue });

  // Les autres courses restent courtes (1h15 environ) : on préfère courir moins que trop long en semaine.
  const court = (75 * 60) / facile;
  const maxAutre = info.type === 'course' ? 7 : plancher(Math.max(Math.min(longue * 0.8, court), 4), 0.5);
  let reste = total - longue;
  if (info.type === 'course') reste = total;
  // Mieux vaut une sortie de moins que des sorties de 1 km : les séances sans dose sont retirées.
  autres = autres.slice(0, Math.max(1, Math.floor(reste / 2.5)));
  autres.forEach((i, k) => {
    const restantes = autres.length - k;
    const poids = estIntense(i.type) ? 1.1 : 1;
    const km = k === autres.length - 1 ? reste : arrondi((reste / restantes) * poids, 0.5);
    const dose = Math.min(Math.max(1, km), maxAutre);
    reste -= dose;
    d.set(i.cle, { km: dose });
  });
  return d;
}

/** Répartit les minutes de la phase half. */
function dosesC(info: InfoSemaine, items: APlacer[], ref: Reference, facteur: number, p: Profil, facile: number): Map<Cle, Dose> {
  const d = new Map<Cle, Dose>();
  const actifs = items.filter((i) => !estJourJ(i.type));
  if (info.type === 'course') {
    const prevu = (i: APlacer) => (sportDe(i.type) === 'velo' ? 45 : sportDe(i.type) === 'natation' ? 35 : 25);
    const somme = actifs.reduce((s, i) => s + prevu(i), 0);
    const part = Math.min(1, (ref.reference * CONFIG.semaineAffutage) / Math.max(1, somme)) * facteur;
    for (const i of actifs) d.set(i.cle, { minutes: Math.max(15, plancher(prevu(i) * part, 5)) });
    return d;
  }
  const charges = SEMAINES.filter((s) => s.phase === 'C' && s.type === 'charge');
  const pic = charges.filter((s) => s.numPhase <= REPERES_C.picVelo).length - 1;
  const rang = info.type === 'charge' ? info.rangCharge : charges.filter((s) => s.numero < info.numero).length - 1;
  const t = Math.min(1, rang / pic);
  const apresPic = info.type === 'charge' && rang > pic;
  const pente = (a: number, b: number) => a + (b - a) * t;

  const vitesse = vitessesVelo(p).endurance;
  const veloLong = Math.min(240, ((apresPic ? 70 : pente(CONFIG.programme.departVeloKm, CONFIG.half.veloKm)) / vitesse) * 60);
  // La mémoire du marathon porte les premières semaines ; ensuite, +10 % au plus sur la plus longue des 30 derniers jours.
  const plafondLongue = info.numPhase <= 3 ? Infinity : ref.longuePrecedenteKm * (1 + CONFIG.hausseMax);
  const longue = Math.min(CONFIG.half.longueMaxMin, (Math.min(apresPic ? 19 : info.numPhase === 1 ? 8 : pente(10, 18), plafondLongue) * facile) / 60);
  const brickMin = info.type === 'affutage' || info.numPhase <= 4 ? 15 : apresPic ? 40 : info.type === 'allegee' ? 20 : info.numPhase >= 7 ? 30 : 25;

  const ideal = (i: APlacer): number => {
    if (i.type === 'natation_series') return pente(40, 50);
    if (sportDe(i.type) === 'natation') return minutesNatation(continuNatation(info.numero, p), p);
    if (i.type === 'brick') return veloLong + brickMin;
    if (i.type === 'velo_long') return veloLong;
    if (i.type === 'longue') return longue;
    if (sportDe(i.type) === 'velo') return i.cle === 'velo_long' ? Math.min(veloLong, 90) : pente(50, 85);
    return pente(35, 45);
  };

  let max = ref.plafond;
  if (info.type === 'allegee') max = ref.reference * CONFIG.semaineAllegee;
  if (info.type === 'affutage') max = ref.reference * CONFIG.semaineAffutage;
  const voulus = actifs.map((i) => ({ i, m: ideal(i), fixe: sportDe(i.type) === 'natation' }));
  // La natation garde sa durée (technique), sauf si la semaine est réduite.
  const nage = info.type === 'affutage' ? 0.65 : info.type === 'allegee' ? 0.85 : 1;
  // ... et sans dépasser 40 % de la semaine, toutes natations comprises, quand le volume total est petit.
  const partNage = 0.4 / Math.max(1, voulus.filter((v) => v.fixe).length);
  for (const v of voulus) if (v.fixe) v.m = Math.max(20, Math.min(arrondi(v.m * nage * facteur, 5), plancher(max * facteur * partNage, 5)));
  const fixes = voulus.filter((v) => v.fixe).reduce((s, v) => s + v.m, 0);
  const mobiles = voulus.filter((v) => !v.fixe);
  const somme = mobiles.reduce((s, v) => s + v.m, 0);
  const total = plancher(Math.min(fixes + somme, max) * facteur, 5);
  const echelle = somme > 0 ? Math.min(1, Math.max(0, total - fixes) / somme) : 0;
  // Semaine trop petite pour tout faire : la course longue garde sa part, puis la grande sortie vélo ; le reste se réduit.
  const but = mobiles.map((v) => v.m * echelle);
  if (echelle < 1) {
    const dispo = Math.max(0, total - fixes);
    const iLongue = mobiles.findIndex((v) => v.i.type === 'longue');
    const iVelo = mobiles.findIndex((v) => v.i.cle === 'velo_long');
    const autres = mobiles.map((_, k) => k).filter((k) => k !== iLongue && k !== iVelo);
    if (iLongue >= 0) but[iLongue] = Math.min(mobiles[iLongue]!.m, Math.max(but[iLongue]!, Math.min(total * CONFIG.partLongueHalf, dispo * 0.45)));
    const reste = dispo - (iLongue >= 0 ? but[iLongue]! : 0);
    const court = Math.max(20, Math.min(45, total * 0.09));
    if (iVelo >= 0) but[iVelo] = Math.min(mobiles[iVelo]!.m, Math.max(0, reste - autres.reduce((s, k) => s + Math.min(mobiles[k]!.m, court), 0)));
    const pourAutres = reste - (iVelo >= 0 ? but[iVelo]! : 0);
    const sommeAutres = autres.reduce((s, k) => s + mobiles[k]!.m, 0);
    for (const k of autres) but[k] = sommeAutres ? (mobiles[k]!.m * pourAutres) / sommeAutres : 0;
  }
  mobiles.forEach((v, k) => { v.m = Math.max(15, plancher(but[k]!, 5)); });
  // Reliquat des arrondis : par crans de 5 min, à la séance la plus loin de sa cible.
  let reliquat = total - fixes - mobiles.reduce((s, v) => s + v.m, 0);
  while (mobiles.length && reliquat >= 5) {
    const k = but.reduce((m, x, i) => (x - mobiles[i]!.m > but[m]! - mobiles[m]!.m ? i : m), 0);
    mobiles[k]!.m += 5; reliquat -= 5;
  }
  while (reliquat <= -5) {
    const v = mobiles.reduce<(typeof mobiles)[number] | null>((x, y) => (y.m > 15 && (!x || y.m > x.m) ? y : x), null);
    if (!v) break;
    v.m -= 5; reliquat += 5;
  }
  for (const v of voulus) d.set(v.i.cle, { minutes: v.m, brickMin: Math.min(brickMin, plancher(v.m / 3, 5)) });
  return d;
}

// ---------------------------------------------------------------- construction

function construireSemaine(info: InfoSemaine, c: Contexte, ref: Reference): Semaine {
  const adj = c.ajustements[info.numero] ?? AJUSTEMENT_NEUTRE;
  const p = c.profil;
  const facile = allureFacile(c.objectifMin);
  const messages: string[] = [];
  const conservees = c.conservees?.[info.numero] ?? [];
  const nb = adj.nbSeances ?? (info.phase === 'A' ? c.seances.A : c.seances.C);

  let items = modele(info, nb, p)
    .filter((i) => !adj.retirees.includes(i.cle))
    .flatMap((i) => {
      let type = estJourJ(i.type) ? i.type : (adj.types[i.cle] ?? i.type);
      if (adj.sansIntensite) type = ADOUCI[type] ?? type;
      const final = adj.version === 'sans_impact' ? sansImpact(type, i.cle, p) : type;
      return final ? [{ ...i, type: final }] : [];
    });

  // Petit volume : mieux vaut peu de vraies séances que cinq séances d'un quart d'heure.
  if (info.phase === 'C' && info.type !== 'course') {
    const part = info.type === 'allegee' ? CONFIG.semaineAllegee : info.type === 'affutage' ? CONFIG.semaineAffutage : 1;
    items = items.slice(0, Math.max(2, Math.floor(((info.type === 'charge' ? ref.plafond : ref.reference * part) * adj.facteur) / 30)));
  }

  const course = courseDeLaSemaine(info.numero);
  const jourCourse = course?.jour ?? null;
  // Jours déjà écoulés de la semaine en cours. Une semaine finie s'affiche telle qu'elle était prévue.
  const ecoules = ecartJours(info.debut, c.aujourdhui);
  const passes = ecoules > 0 && ecoules < 7 ? ecoules : 0;
  const permis = [0, 1, 2, 3, 4, 5, 6].filter((j) =>
    j >= passes && !p.joursIndisponibles.includes(j) && !adj.joursBloques.includes(j)
    && (jourCourse === null || j <= jourCourse - 2)
    && (info.numero !== SEMAINE_RECUP || j >= 3));

  // Séances déjà faites ou passées : intouchables.
  const parCle = new Map(conservees.map((s) => [s.cle, s]));
  items = items.map((i) => {
    const s = parCle.get(i.cle);
    if (s) return { cle: i.cle, type: s.type, fixe: s.jour };
    const jour = adj.jours[i.cle];
    if (jour !== undefined && !estJourJ(i.type) && jour >= passes && interdit(i.type, jour, jourCourse) === null) return { ...i, fixe: jour };
    return i;
  });
  for (const s of conservees) if (!items.some((i) => i.cle === s.cle)) items.push({ cle: s.cle, type: s.type, fixe: s.jour });

  // Semaine entamée sans avoir été validée : on ne tasse pas tout sur les jours restants.
  if (passes > 0 && conservees.length === 0) {
    const max = Math.max(1, Math.round((7 - passes) * 0.6));
    const jourJ = items.filter((i) => estJourJ(i.type));
    items = [...jourJ, ...items.filter((i) => !estJourJ(i.type)).slice(0, max)];
  }

  const { places, ecartees } = placer(items, permis, info.phase);
  if (ecartees.length) {
    messages.push(`Pas assez de jours libres : ${ecartees.map((k) => NOMS_TYPES[items.find((i) => i.cle === k)!.type].toLowerCase()).join(', ')} non prévu cette semaine.`);
  }
  items = items.filter((i) => places.has(i.cle));

  const ctx: ContexteSeance = { info, profil: p, objectifMin: c.objectifMin, sansIntensite: adj.sansIntensite };
  let doses: Map<Cle, Dose>;
  if (info.phase === 'A') {
    doses = dosesA(info, items, ref, adj.facteur, facile);
    items = items.filter((i) => sportDe(i.type) !== 'course' || estJourJ(i.type) || doses.has(i.cle) || parCle.has(i.cle));
  }
  else if (info.phase === 'B') {
    const prevu = (i: APlacer) => (info.numPhase === 1 ? 30 : sportDe(i.type) === 'velo' ? 45 : sportDe(i.type) === 'natation' ? 35 : i.cle === 'extra' ? 30 : 25);
    doses = new Map(items.map((i) => [i.cle, { minutes: Math.max(20, arrondi(prevu(i) * adj.facteur, 5)) }]));
  }
  else doses = dosesC(info, items, ref, adj.facteur, p, facile);

  const seances = items.map((i) => {
    const dose = { ...doses.get(i.cle) };
    if (info.phase === 'A' && sportDe(i.type) !== 'course') {
      if (sportDe(i.type) === 'velo') dose.minutes = i.cle === 'longue' ? 90 : 50;
      else dose.minutes = Math.min(40, minutesNatation(continuNatation(info.numero, p), p));
      if (info.type === 'course') dose.minutes = Math.min(30, dose.minutes);
      dose.minutes = Math.max(20, arrondi(dose.minutes * Math.max(0.6, adj.facteur), 5));
    }
    return parCle.get(i.cle) ?? creerSeance(i.cle, i.type, dose, ctx, places.get(i.cle)!);
  }).sort((a, b) => a.jour - b.jour);

  if (info.type === 'allegee') messages.push('Semaine plus légère : un quart d\'entraînement en moins, pour que le corps récupère.');
  if (info.type === 'affutage') messages.push('Deux fois moins d\'entraînement, pour arriver reposé. Avoir l\'impression de ne pas en faire assez est normal.');
  if (info.phase === 'B') {
    messages.push(info.numPhase === 1
      ? 'Une semaine sans courir : après un marathon, le repos répare mieux que les footings. Bouge un peu si tu en as envie, sans forcer.'
      : 'Reprise très douce : la préparation du triathlon commence la semaine suivante.');
  }
  if (info.phase === 'C' && info.numPhase === 1) messages.push(`Début des ${NB_C} semaines pour le triathlon : tout est facile, on reprend doucement.`);
  return finaliser(info, seances, ref.plafond, messages);
}

function finaliser(info: InfoSemaine, seances: Seance[], plafond: number, messages: string[]): Semaine {
  const hors = seances.filter((s) => !estJourJ(s.type));
  return {
    numero: info.numero, phase: info.phase, numPhase: info.numPhase, type: info.type,
    debut: info.debut, fin: info.fin, seances,
    kmCourse: hors.reduce((s, x) => s + x.kmCourse, 0),
    minutes: hors.reduce((s, x) => s + x.dureeMin, 0),
    plafond, messages,
  };
}

/**
 * Génère les 23 semaines. Fonction pure : les semaines validées sont reprises telles quelles,
 * toutes les autres sont recalculées à partir de ce qui a vraiment été fait.
 */
export function genererPlan(c: Contexte): Semaine[] {
  const plan: Semaine[] = [];
  const charges: Charge[] = [];
  const minutesBase = (departKm * allureFacile(c.objectifMin)) / 60;

  for (const info of SEMAINES) {
    const n = info.numero;
    const enC = info.phase === 'C';
    const premiereC = n === PREMIERE_C;
    // Référence : la plus grosse des 3 dernières semaines, pour ne pas repartir du creux d'une semaine allégée.
    // Les semaines de récupération ne comptent pas : on ne construit rien dessus.
    const recul = premiereC ? CONFIG.semainesRecup + 3 : 3;
    const fenetre = charges.slice(Math.max(0, n - 1 - recul)).filter((_, k, t) => SEMAINES[n - 1 - t.length + k]!.phase !== 'B');
    const lire = (x: Charge) => (enC ? x.minutes : x.km);
    let reference = Math.max(0, ...fenetre.map(lire));
    if (!enC && n <= 3) reference = Math.max(reference, n === 1 ? departKm : 0);
    if (premiereC) reference *= 0.9;
    // Après une longue coupure, on repart à 70 % de la base, jamais de zéro.
    reference = Math.max(reference, enC ? Math.min(120, 0.7 * minutesBase) : 0.7 * departKm);

    const gel = (c.ajustements[n - 1]?.gel ?? false) || ressentiEleve(plan[n - 2], c.suivi);
    const hausse = gel || premiereC || n === 1 ? 1 : 1 + (enC ? CONFIG.hausseMaxHalf : CONFIG.hausseMax);
    const longues = charges.slice(Math.max(0, n - 5)).map((x) => x.longueKm);
    const longuePrecedenteKm = Math.max(departLongueKm * (n <= 3 ? 1 : enC ? 0.5 : 0.8), ...longues);

    const semaine = c.verrouillees[n]
      ?? construireSemaine(info, c, { plafond: reference * hausse, reference, longuePrecedenteKm });
    if (gel && !c.verrouillees[n] && info.type === 'charge') {
      semaine.messages.push('On n\'en fait pas plus cette semaine : la précédente a été dure.');
    }
    plan.push(semaine);
    charges.push(c.depuis && info.fin < c.depuis && !c.verrouillees[n]
      ? { km: departKm, minutes: minutesBase, longueKm: departLongueKm }
      : chargeEffective(semaine, c));
  }
  return plan;
}

// ---------------------------------------------------------------- lecture du plan

/** Problèmes de structure d'une semaine, pour prévenir l'athlète quand il modifie. */
export function alertesSemaine(s: Semaine): string[] {
  const a: string[] = [];
  const tri = [...s.seances].sort((x, y) => x.jour - y.jour);
  for (let i = 1; i < tri.length; i++) {
    const [x, y] = [tri[i - 1]!, tri[i]!];
    if (x.jour === y.jour) a.push(`Deux séances le même jour : ${x.titre.toLowerCase()} et ${y.titre.toLowerCase()}.`);
    else if (y.jour - x.jour === 1 && estIntense(x.type) && estIntense(y.type)) a.push('Deux séances intenses se suivent : laisse un jour facile entre les deux si possible.');
    else if (y.jour - x.jour === 1 && estIntense(x.type) && y.type === 'longue') a.push('La sortie longue suit une séance intense : pars très doucement.');
  }
  return a;
}

export interface Projection { longueMaxKm: number; veloMaxKm: number; continuMaxM: number; messages: string[] }

/** Où mène le plan actuel : sert à montrer que l'objectif tient (ou pas) après un refus. */
export function projeter(plan: Semaine[], p: Profil): Projection {
  const max = (f: (s: Seance) => number, phase: Phase) =>
    Math.max(0, ...plan.filter((s) => s.phase === phase).flatMap((s) => s.seances).filter((x) => !estJourJ(x.type)).map(f));
  const longueMaxKm = max((x) => (x.type === 'longue' ? x.kmCourse : 0), 'A');
  const longueMaxMin = max((x) => (x.type === 'longue' ? x.dureeMin : 0), 'A');
  const veloMaxKm = max((x) => x.kmVelo, 'C');
  const courseMaxKm = max((x) => (x.type === 'longue' ? x.kmCourse : 0), 'C');
  const nage = plan.some((s) => s.phase === 'C' && s.seances.some((x) => sportDe(x.type) === 'natation'));
  const km = (x: number) => x.toLocaleString('fr-FR');
  const messages = [
    `Ta plus longue sortie sera de ${km(longueMaxKm)} km (${dureeClaire(formatDuree(longueMaxMin))}). ${longueMaxMin >= 140 ? 'C\'est ce qu\'il faut pour ton but.' : longueMaxMin >= 110 ? 'C\'est un peu court pour ton but, mais tu pourras finir.' : 'C\'est court : prévois de marcher un peu pendant le marathon.'}`,
    `Tu iras jusqu'à ${veloMaxKm} km à vélo et ${km(courseMaxKm)} km à pied. ${veloMaxKm >= 80 && courseMaxKm >= 15 ? 'C\'est ce qu\'il faut pour finir.' : veloMaxKm >= 60 && courseMaxKm >= 11 ? 'C\'est un peu court, mais tu pourras finir tranquillement.' : 'C\'est court : ajoute une séance par semaine si tu peux.'}`,
  ];
  return { longueMaxKm, veloMaxKm, continuMaxM: nage ? continuNatation(PREMIERE_C + REPERES_C.natationComplete - 1, p) : 0, messages };
}

export const semaineDuPlan = (plan: Semaine[], date: string): Semaine | null =>
  plan.find((s) => s.debut <= date && date <= s.fin) ?? null;

/** Première semaine à valider : la semaine en cours ou la prochaine non validée. */
export function prochaineAValider(plan: Semaine[], verrouillees: Record<number, unknown>, aujourdhui: string): number | null {
  return plan.find((s) => s.fin >= aujourdhui && !verrouillees[s.numero])?.numero ?? null;
}

export function resumeSemaine(s: Semaine): string {
  const c = s.seances.find((x) => estJourJ(x.type));
  const n = s.seances.length - (c ? 1 : 0);
  const base = n ? `${n} séance${n > 1 ? 's' : ''}, ${dureeClaire(formatDuree(s.minutes))}${s.kmCourse ? `, ${s.kmCourse.toLocaleString('fr-FR')} km à pied` : ''}` : '';
  if (!c) return base || 'aucune séance';
  return base ? `${base}, puis ${c.titre}` : c.titre;
}
