import { CONFIG } from '../config';
import { allureFacile, formatDuree } from './allures';
import { type InfoSemaine, NB_CHARGE_A, PREMIERE_C, REPERES_C, SEMAINES, courseDeLaSemaine } from './calendrier';
import { ecartJours } from './dates';
import { continuNatation, doseNatation } from './natation';
import { type APlacer, interdit, placer } from './placement';
import { NOMS_TYPES, VITESSE_VELO, type ContexteSeance, type Dose, arrondi, creerSeance, estIntense, estJourJ, plancher, sportDe } from './seances';
import type { Ajustement, Cle, ContextePlan, Phase, Profil, Seance, Semaine, Suivi, TypeSeance } from './types';

export const AJUSTEMENT_NEUTRE: Ajustement = {
  version: 'normale', facteur: 1, sansIntensite: false, nbSeances: null,
  joursBloques: [], types: {}, jours: {}, retirees: [], gel: false,
};

/** Contexte complet : `conservees` = séances déjà faites ou passées d'une semaine rouverte. */
export interface Contexte extends ContextePlan { conservees?: Record<number, Seance[]> }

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
  // Semaine passée jamais validée : seules les séances notées comptent, on ne construit pas sur le reste.
  const nonSuivie = !c.verrouillees[s.numero] && s.fin < c.aujourdhui;
  const r: Charge = { km: 0, minutes: 0, longueKm: 0 };
  for (const x of s.seances) {
    if (estJourJ(x.type)) continue;
    const part = nonSuivie && !c.suivi[x.id] ? 0 : partFaite(x, c.suivi);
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
  const nage = (t: TypeSeance = 'natation'): TypeSeance => (p.natation.piscine ? t : 'mobilite');

  if (info.phase === 'B') {
    return [{ cle: 'natation', type: nage() }, { cle: 'footing', type: 'footing' }];
  }
  if (info.phase === 'A') {
    const i = info.numPhase;
    if (info.type === 'course') {
      const avant: APlacer[] = [
        { cle: 'footing', type: 'footing' },
        { cle: 'qualite', type: 'footing' },
        { cle: 'natation', type: p.natation.desJanvier ? nage() : 'mobilite' },
      ];
      return [{ cle: 'jour_j', type: 'marathon', fixe: course!.jour }, ...avant.slice(0, Math.max(1, nb - 1))];
    }
    // Fractionné court semaines 2, 4, 6 ; allure marathon semaines 5, 7 et rappel à l'affûtage.
    const qualite: TypeSeance =
      info.type === 'affutage' ? 'allure_marathon' : i % 2 === 0 ? 'fractionne' : i >= 5 ? 'allure_marathon' : 'footing';
    const liste: APlacer[] = [
      { cle: 'longue', type: 'longue' },
      { cle: 'qualite', type: qualite },
      { cle: 'footing', type: 'footing' },
      { cle: 'natation', type: p.natation.desJanvier ? nage() : 'mobilite' },
      { cle: 'extra', type: 'footing' },
    ];
    return liste.slice(0, nb);
  }
  // Phase C
  const i = info.numPhase;
  const natation: APlacer = { cle: 'natation', type: i > REPERES_C.natationComplete && info.type !== 'course' ? 'eau_libre' : 'natation' };
  if (info.type === 'course') {
    const avant: APlacer[] = [natation, { cle: 'velo', type: 'velo_facile' }, { cle: 'footing', type: 'footing' }];
    return [{ cle: 'jour_j', type: 'half', fixe: course!.jour }, ...avant.slice(0, Math.max(1, nb - 1))];
  }
  const intensite = i >= REPERES_C.intensiteDe && i <= REPERES_C.intensiteA;
  const liste: APlacer[] = [
    { cle: 'velo_long', type: i >= REPERES_C.brick ? 'brick' : 'velo_long' },
    { cle: 'longue', type: 'longue' },
    natation,
    { cle: 'footing', type: 'footing' },
    { cle: 'velo', type: intensite ? 'velo_intensite' : 'velo_facile' },
  ];
  return liste.slice(0, nb);
}

function sansImpact(type: TypeSeance, cle: Cle, p: Profil): TypeSeance {
  if (type === 'brick') return 'velo_long';
  if (sportDe(type) !== 'course' || estJourJ(type)) return type;
  if (p.velo.materiel !== 'aucun') return 'velo_facile';
  return p.natation.piscine && cle !== 'extra' ? 'natation' : 'mobilite';
}

const ADOUCI: Partial<Record<TypeSeance, TypeSeance>> = { fractionne: 'footing', allure_marathon: 'footing', velo_intensite: 'velo_facile' };

// ---------------------------------------------------------------- doses

interface Reference { plafond: number; reference: number; longuePrecedenteKm: number }

/** Répartit les km de course de la phase marathon. */
function dosesA(info: InfoSemaine, items: APlacer[], ref: Reference, facteur: number, p: Profil): Map<Cle, Dose> {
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
    const base = p.volumeHebdoKm;
    const hausse = Math.min(1 + CONFIG.hausseMax, Math.max(1, (48 / base) ** (1 / Math.max(1, NB_CHARGE_A - 1))));
    total = Math.min(base * hausse ** rang, ref.plafond);
  } else if (info.type === 'allegee') total = ref.reference * CONFIG.semaineAllegee;
  else if (info.type === 'affutage') total = ref.reference * CONFIG.semaineAffutage;
  else total = Math.min(12, ref.reference * 0.25);
  total = plancher(total * facteur, 0.5);

  const longueMax = Math.min(
    CONFIG.longueMaxKm,
    (CONFIG.longueMaxMin * 60) / allureFacile(p),
    ref.longuePrecedenteKm + (rang === 0 ? 0 : 3),
    info.type === 'affutage' ? 14 : Infinity,
  );
  const partLongue = info.type === 'affutage' ? 0.5 : 0.5 + 0.12 * avance;
  const longue = plancher(Math.min(total * partLongue, longueMax), 0.5);
  if (aLongue) d.set(courses.find((i) => i.type === 'longue')!.cle, { km: longue });

  // Aucune autre séance ne dépasse les trois quarts de la sortie longue : on préfère courir moins.
  const maxAutre = info.type === 'course' ? 7 : plancher(Math.max(longue * 0.8, 4), 0.5);
  let reste = total - longue;
  if (info.type === 'course') reste = total;
  // Mieux vaut une sortie de moins que des sorties de 1 km : les séances sans dose sont retirées.
  autres = autres.slice(0, Math.max(1, Math.floor(reste / 2.5)));
  autres.forEach((i, k) => {
    const restantes = autres.length - k;
    const poids = i.type === 'fractionne' || i.type === 'allure_marathon' ? 1.1 : 1;
    const km = k === autres.length - 1 ? reste : arrondi((reste / restantes) * poids, 0.5);
    const dose = Math.min(Math.max(1, km), maxAutre);
    reste -= dose;
    d.set(i.cle, { km: dose });
  });
  return d;
}

/** Répartit les minutes de la phase half. */
function dosesC(info: InfoSemaine, items: APlacer[], ref: Reference, facteur: number, p: Profil): Map<Cle, Dose> {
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

  const facile = allureFacile(p);
  const departVelo = p.velo.heures >= 3 ? 60 : p.velo.heures >= 2 ? 45 : p.velo.heures >= 1 ? 35 : 25;
  const veloLong = ((apresPic ? 70 : pente(departVelo, CONFIG.half.veloKm)) / VITESSE_VELO) * 60;
  const longue = Math.min(150, ((apresPic ? 20 : pente(11, 18)) * facile) / 60);
  const brickMin = info.type === 'affutage' ? 10 : info.type === 'allegee' ? 15 : 20;

  const ideal = (i: APlacer): number => {
    if (sportDe(i.type) === 'natation') return doseNatation(continuNatation(info.numero, p)).minutes;
    if (i.type === 'mobilite') return 30;
    if (i.type === 'brick') return veloLong + brickMin;
    if (i.type === 'velo_long') return veloLong;
    if (i.type === 'longue') return longue;
    if (sportDe(i.type) === 'velo') return i.cle === 'velo_long' ? Math.min(veloLong, 90) : pente(50, 75);
    return pente(35, 45);
  };

  let max = ref.plafond;
  if (info.type === 'allegee') max = ref.reference * CONFIG.semaineAllegee;
  if (info.type === 'affutage') max = ref.reference * CONFIG.semaineAffutage;
  const voulus = actifs.map((i) => ({ i, m: ideal(i), fixe: sportDe(i.type) === 'natation' || i.type === 'mobilite' }));
  // La natation garde sa durée (technique), sauf si la semaine est réduite.
  const nage = info.type === 'affutage' ? 0.65 : info.type === 'allegee' ? 0.85 : 1;
  // ... et sans dépasser 40 % de la semaine quand le volume total est petit.
  for (const v of voulus) if (v.fixe) v.m = Math.max(20, Math.min(arrondi(v.m * nage * facteur, 5), plancher(max * facteur * 0.4, 5)));
  const fixes = voulus.filter((v) => v.fixe).reduce((s, v) => s + v.m, 0);
  const mobiles = voulus.filter((v) => !v.fixe);
  const somme = mobiles.reduce((s, v) => s + v.m, 0);
  const total = plancher(Math.min(fixes + somme, max) * facteur, 5);
  const echelle = somme > 0 ? Math.min(1, Math.max(0, total - fixes) / somme) : 0;
  const but = mobiles.map((v) => v.m * echelle);
  for (const v of mobiles) v.m = Math.max(15, plancher(v.m * echelle, 5));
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
  const messages: string[] = [];
  const conservees = c.conservees?.[info.numero] ?? [];
  const nb = adj.nbSeances ?? (info.phase === 'A' ? c.seances.A : c.seances.C);

  let items = modele(info, nb, p)
    .filter((i) => !adj.retirees.includes(i.cle))
    .map((i) => {
      let type = estJourJ(i.type) ? i.type : (adj.types[i.cle] ?? i.type);
      if (adj.sansIntensite) type = ADOUCI[type] ?? type;
      if (adj.version === 'sans_impact') type = sansImpact(type, i.cle, p);
      return { ...i, type };
    });

  const course = courseDeLaSemaine(info.numero);
  const jourCourse = course?.jour ?? null;
  // Jours déjà écoulés de la semaine en cours. Une semaine finie s'affiche telle qu'elle était prévue.
  const ecoules = ecartJours(info.debut, c.aujourdhui);
  const passes = ecoules > 0 && ecoules < 7 ? ecoules : 0;
  const permis = [0, 1, 2, 3, 4, 5, 6].filter((j) =>
    j >= passes && !p.joursIndisponibles.includes(j) && !adj.joursBloques.includes(j)
    && (jourCourse === null || j <= jourCourse - 2)
    && (info.phase !== 'B' || j >= 2));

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
    doses = dosesA(info, items, ref, adj.facteur, p);
    items = items.filter((i) => sportDe(i.type) !== 'course' || estJourJ(i.type) || doses.has(i.cle) || parCle.has(i.cle));
  }
  else if (info.phase === 'B') doses = new Map(items.map((i) => [i.cle, { minutes: Math.max(20, arrondi(30 * adj.facteur, 5)) }]));
  else doses = dosesC(info, items, ref, adj.facteur, p);

  const seances = items.map((i) => {
    const dose = { ...doses.get(i.cle) };
    if (info.phase === 'A' && sportDe(i.type) !== 'course') {
      if (i.type === 'mobilite') dose.minutes = 30;
      else if (sportDe(i.type) === 'velo') dose.minutes = i.cle === 'longue' ? 90 : 50;
      else dose.minutes = doseNatation(continuNatation(info.numero, p)).minutes;
      if (info.type === 'course') dose.minutes = Math.min(30, dose.minutes);
      dose.minutes = Math.max(20, arrondi(dose.minutes * Math.max(0.6, adj.facteur), 5));
    }
    return parCle.get(i.cle) ?? creerSeance(i.cle, i.type, dose, ctx, places.get(i.cle)!);
  }).sort((a, b) => a.jour - b.jour);

  if (info.type === 'allegee') messages.push('Semaine allégée : environ 27 % de volume en moins pour assimiler.');
  if (info.type === 'affutage') messages.push('Affûtage : volume divisé par deux. Se sentir en sous-régime est normal.');
  if (info.phase === 'B') messages.push('Récupération : si les jambes sont encore raides, remplace par de la marche.');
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
  const p = c.profil;
  const minutesBase = (p.volumeHebdoKm * allureFacile(p)) / 60;

  for (const info of SEMAINES) {
    const n = info.numero;
    const enC = info.phase === 'C';
    const premiereC = n === PREMIERE_C;
    // Référence : la plus grosse des 3 dernières semaines, pour ne pas repartir du creux d'une semaine allégée.
    const fenetre = charges.slice(Math.max(0, n - 1 - (premiereC ? 4 : 3)));
    const lire = (x: Charge) => (enC ? x.minutes : x.km);
    let reference = Math.max(0, ...fenetre.map(lire));
    if (!enC && n <= 3) reference = Math.max(reference, n === 1 ? p.volumeHebdoKm : 0);
    if (premiereC) reference *= 0.9;
    // Après une longue coupure, on repart à 70 % de la base, jamais de zéro.
    reference = Math.max(reference, enC ? Math.min(120, 0.7 * minutesBase) : 0.7 * p.volumeHebdoKm);

    const gel = (c.ajustements[n - 1]?.gel ?? false) || ressentiEleve(plan[n - 2], c.suivi);
    const hausse = gel || premiereC || n === 1 ? 1 : 1 + CONFIG.hausseMax;
    const longues = charges.slice(Math.max(0, n - 5)).map((x) => x.longueKm);
    const longuePrecedenteKm = Math.max(n <= 3 ? p.longueRecenteKm : p.longueRecenteKm * 0.8, ...longues);

    const semaine = c.verrouillees[n]
      ?? construireSemaine(info, c, { plafond: reference * hausse, reference, longuePrecedenteKm });
    if (gel && !c.verrouillees[n] && info.type === 'charge') {
      semaine.messages.push('Pas de hausse cette semaine : la précédente a été éprouvante.');
    }
    plan.push(semaine);
    charges.push(chargeEffective(semaine, c));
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
  const veloMaxKm = max((x) => x.kmVelo, 'C');
  const nage = plan.some((s) => s.phase === 'C' && s.seances.some((x) => sportDe(x.type) === 'natation'));
  const messages: string[] = [];
  messages.push(longueMaxKm >= 26
    ? `Marathon : ta plus longue sortie sera de ${longueMaxKm.toLocaleString('fr-FR')} km, l'objectif reste bien préparé.`
    : longueMaxKm >= 20
      ? `Marathon : ta plus longue sortie sera de ${longueMaxKm.toLocaleString('fr-FR')} km. Terminer reste possible, garde de la marge sur l'allure.`
      : `Marathon : ta plus longue sortie sera de ${longueMaxKm.toLocaleString('fr-FR')} km, c'est court. Prévois une alternance course et marche, et vise simplement l'arrivée.`);
  messages.push(veloMaxKm >= 80
    ? `Half : vélo jusqu'à ${veloMaxKm} km, la distance sera connue.`
    : veloMaxKm >= 60
      ? `Half : vélo jusqu'à ${veloMaxKm} km pour l'instant. Les 90 km restent faisables à allure tranquille.`
      : `Half : vélo jusqu'à ${veloMaxKm} km seulement, c'est court pour aborder 90 km. Ajoute une séance par semaine si tu peux, ou garde en tête un format plus court.`);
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
  const base = n ? `${n} séance${n > 1 ? 's' : ''}, ${formatDuree(s.minutes)}${s.kmCourse ? `, ${s.kmCourse.toLocaleString('fr-FR')} km à pied` : ''}` : '';
  if (!c) return base || 'aucune séance';
  return base ? `${base}, puis ${c.titre}` : c.titre;
}
