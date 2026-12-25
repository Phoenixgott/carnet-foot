import { describe, expect, test } from 'vitest';
import { changerNombre, changerType, deplacer, retirerJour, versionsApresRefus } from '../src/moteur/decisions';
import { AJUSTEMENT_NEUTRE, genererPlan, prochaineAValider, projeter, volumeSemaine } from '../src/moteur/plan';
import { estIntense, estJourJ } from '../src/moteur/seances';
import type { Ajustement, Motif, Semaine, Suivi } from '../src/moteur/types';
import { contexte, profil } from './outils';

const p = profil();
const avec = (ajustements: Record<number, Ajustement>, c = {}) => genererPlan(contexte(p, { ajustements, ...c }));
const normal = genererPlan(contexte(p));
/** Après une coupure (volume quasi nul), le moteur repart à 70 % de la base : c'est le seuil toléré ici. */
const REPRISE = { A: 0.7 * 32, C: 120 };
const pasDeSaut = (plan: Semaine[]) => {
  for (const phase of ['A', 'C'] as const) {
    const s = plan.filter((x) => x.phase === phase);
    s.forEach((x, i) => { if (i) expect(volumeSemaine(x)).toBeLessThanOrEqual(Math.max(REPRISE[phase], ...s.slice(Math.max(0, i - 3), i).map(volumeSemaine)) * (phase === 'A' ? 1.1 : 1.15) + 1e-6); });
  }
};

describe('refuser', () => {
  test('chaque motif propose une version plus légère ou décalée, sur toutes les semaines', () => {
    for (const motif of ['temps', 'fatigue', 'douleur', 'autre'] as Motif[]) {
      for (const s of normal) {
        for (const v of versionsApresRefus(motif, undefined, s)) {
          const plan = avec({ [s.numero]: v.ajustement });
          const apres = plan[s.numero - 1]!;
          expect(volumeSemaine(apres), `${motif} S${s.numero} ${v.version}`).toBeLessThanOrEqual(volumeSemaine(s));
          if (v.version === 'allegee') expect(apres.minutes, `${motif} S${s.numero}`).toBeLessThan(s.minutes);
          if (motif === 'fatigue' || motif === 'douleur') expect(apres.seances.some((x) => estIntense(x.type))).toBe(false);
          if (v.version === 'sans_impact') expect(apres.kmCourse).toBe(0);
          if (v.version === 'decalee') expect(Math.min(...apres.seances.map((x) => x.jour))).toBeGreaterThanOrEqual(2);
          expect(apres.seances.filter((x) => estJourJ(x.type)).length).toBe(s.seances.filter((x) => estJourJ(x.type)).length);
          pasDeSaut(plan);
        }
      }
    }
  });
  test('manque de temps : une séance en moins, la sortie longue reste', () => {
    const v = versionsApresRefus('temps', undefined, normal[4]!)[0]!;
    const s = avec({ 5: v.ajustement })[4]!;
    expect(s.seances).toHaveLength(3);
    expect(s.seances.some((x) => x.type === 'longue')).toBe(true);
  });
  test('un refus isolé ne fait pas perdre l\'objectif', () => {
    const v = versionsApresRefus('fatigue', undefined, normal[4]!)[0]!;
    const plan = avec({ 5: v.ajustement });
    expect(projeter(plan, p).longueMaxKm).toBeGreaterThanOrEqual(19);
    expect(plan[8]!.seances.some((x) => x.type === 'marathon')).toBe(true);
    expect(volumeSemaine(plan[5]!)).toBeLessThanOrEqual(volumeSemaine(plan[2]!)); // pas de hausse juste après
  });
  test('deux refus de suite allègent encore', () => {
    const a = versionsApresRefus('fatigue', undefined, normal[4]!)[0]!.ajustement;
    const s1 = avec({ 5: a })[4]!;
    const b = versionsApresRefus('fatigue', a, s1)[0]!.ajustement;
    expect(avec({ 5: b })[4]!.kmCourse).toBeLessThan(s1.kmCourse);
  });
});

describe('modifier', () => {
  test('déplacer échange les séances si le jour est pris', () => {
    const s = normal[1]!;
    const f = s.seances.find((x) => x.cle === 'footing')!; const q = s.seances.find((x) => x.cle === 'qualite')!;
    const r = deplacer(AJUSTEMENT_NEUTRE, s, 'footing', q.jour);
    expect(r.ok).toBe(true);
    const apres = avec({ 2: (r as { ajustement: Ajustement }).ajustement })[1]!;
    expect(apres.seances.find((x) => x.cle === 'footing')!.jour).toBe(q.jour);
    expect(apres.seances.find((x) => x.cle === 'qualite')!.jour).toBe(f.jour);
    expect(volumeSemaine(apres)).toBe(volumeSemaine(s));
  });
  test('impossible de bouger la course ou de placer de l\'intensité la veille', () => {
    expect(deplacer(AJUSTEMENT_NEUTRE, normal[8]!, 'jour_j', 5).ok).toBe(false);
    const r = deplacer(AJUSTEMENT_NEUTRE, normal[8]!, 'footing', 5);
    const plan = r.ok ? avec({ 9: r.ajustement }) : normal;
    const s = plan[8]!;
    const c = changerType(r.ok ? r.ajustement : AJUSTEMENT_NEUTRE, s, 'footing', 'fractionne');
    expect(r.ok && s.seances.find((x) => x.cle === 'footing')!.jour).toBe(5); // un footing facile la veille reste un choix possible
    expect(c.ok).toBe(false);
  });
  test('passer de 4 à 5 séances ne dépasse pas la hausse de 10 %', () => {
    const plan = avec({ 5: changerNombre(AJUSTEMENT_NEUTRE, 5) });
    expect(plan[4]!.seances).toHaveLength(5);
    pasDeSaut(plan);
  });
  test('variante à 4 séances en phase half', () => {
    const plan = avec({ 13: changerNombre(AJUSTEMENT_NEUTRE, 4) });
    expect(plan[12]!.seances).toHaveLength(4);
    expect(plan[13]!.seances).toHaveLength(5);
    pasDeSaut(plan);
  });
  test('retirer un jour replace la séance ailleurs', () => {
    const plan = avec({ 3: retirerJour(AJUSTEMENT_NEUTRE, 6) });
    expect(plan[2]!.seances).toHaveLength(4);
    expect(plan[2]!.seances.every((x) => x.jour !== 6)).toBe(true);
  });
  test('douleur sans vélo ni piscine : du repos, pas de séance inventée', () => {
    const q = profil({ natation: { piscine: false }, velo: { materiel: 'aucun' } });
    const v = versionsApresRefus('douleur', undefined, normal[4]!)[0]!;
    expect(genererPlan(contexte(q, { ajustements: { 5: v.ajustement } }))[4]!.seances).toEqual([]);
  });
  test('changer un type recalcule les charges sans dépasser le plafond', () => {
    for (const type of ['footing', 'velo_facile', 'natation', 'allure_marathon'] as const) {
      const r = changerType(AJUSTEMENT_NEUTRE, normal[4]!, 'velo', type);
      const plan = avec({ 5: (r as { ajustement: Ajustement }).ajustement });
      expect(plan[4]!.seances.find((x) => x.cle === 'velo')!.type).toBe(type);
      pasDeSaut(plan);
    }
  });
});

describe('suivi réel', () => {
  test('une semaine validée ne bouge plus, même si le but change', () => {
    const fige = normal[0]!;
    const plan = genererPlan(contexte(p, { objectifMin: 240, verrouillees: { 1: fige } }));
    expect(plan[0]).toEqual(fige);
    expect(plan[1]!.kmCourse).toBeLessThanOrEqual(fige.kmCourse * 1.1);
  });
  test('séances passées : la charge suivante part de ce qui a été fait', () => {
    const verrouillees = { 1: normal[0]!, 2: normal[1]!, 3: normal[2]! };
    const suivi: Suivi = {};
    for (const s of [normal[0]!, normal[1]!, normal[2]!]) for (const x of s.seances) suivi[x.id] = { statut: 'sautee', ressenti: null, km: null, minutes: null, noteLe: '' };
    const plan = genererPlan(contexte(p, { verrouillees, suivi, aujourdhui: '2027-02-01' }));
    expect(plan[4]!.kmCourse).toBeLessThan(normal[4]!.kmCourse);
    expect(plan[4]!.kmCourse).toBeGreaterThan(0);
  });
  test('ressenti très élevé : pas de hausse la semaine suivante', () => {
    const suivi: Suivi = {};
    for (const x of normal[1]!.seances) suivi[x.id] = { statut: 'fait', ressenti: 9, km: null, minutes: null, noteLe: '' };
    const plan = genererPlan(contexte(p, { verrouillees: { 1: normal[0]!, 2: normal[1]! }, suivi }));
    expect(plan[2]!.kmCourse).toBeLessThanOrEqual(normal[1]!.kmCourse);
  });
  test('semaine rouverte : les séances faites sont conservées à l\'identique', () => {
    const faites = normal[4]!.seances.slice(0, 2);
    const plan = genererPlan(contexte(p, {
      aujourdhui: '2027-02-11', conservees: { 5: faites },
      ajustements: { 5: versionsApresRefus('fatigue', undefined, normal[4]!)[0]!.ajustement },
      verrouillees: Object.fromEntries(normal.slice(0, 4).map((s) => [s.numero, s])),
    }));
    for (const f of faites) expect(plan[4]!.seances.find((x) => x.id === f.id)).toEqual(f);
    for (const x of plan[4]!.seances) if (!faites.some((f) => f.id === x.id)) expect(x.date >= '2027-02-11').toBe(true);
  });
  test('installation en cours de semaine : pas de séances dans le passé ni d\'entassement', () => {
    const s = genererPlan(contexte(p, { aujourdhui: '2027-01-14' }))[0]!;
    expect(s.seances.every((x) => x.date >= '2027-01-14')).toBe(true);
    expect(s.seances.length).toBeLessThanOrEqual(2);
  });
  test('semaine à valider : la prochaine non validée', () => {
    expect(prochaineAValider(normal, {}, '2026-12-25')).toBe(1);
    expect(prochaineAValider(normal, { 1: 1 }, '2027-01-13')).toBe(2);
    expect(prochaineAValider(normal, {}, '2027-02-03')).toBe(4);
    expect(prochaineAValider(normal, {}, '2027-07-01')).toBeNull();
  });
});
