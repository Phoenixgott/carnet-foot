import { describe, expect, test } from 'vitest';
import { allureFacile, allureNage, alluresDuPlan, saisieDouteuse, vitessesVelo } from '../src/moteur/allures';
import { profilAjuste, proposerAllure } from '../src/moteur/ajustement';
import { genererPlan } from '../src/moteur/plan';
import type { Seance, Sport, Suivi } from '../src/moteur/types';
import { contexte, profil } from './outils';

const p = profil();
const plan = genererPlan(contexte(p));
const enA = '2027-02-15';
const enC = '2027-05-24';

/** Note les séances d'un sport, chacune exactement à son allure prévue multipliée par `ecart`. */
function noter(sport: Sport, ecart: number, ressenti: number | null, jusque: string, max = 99): Suivi {
  const choisies = plan.flatMap((s) => s.seances.map((x) => ({ x, phase: s.phase })))
    .filter(({ x, phase }) => x.date < jusque && phase !== 'B' && ['footing', 'longue', 'natation', 'velo_facile', 'velo_long'].includes(x.type) && x.sport === sport)
    .slice(-max);
  const km = (x: Seance) => (sport === 'natation' ? x.mNatation / 1000 : sport === 'velo' ? x.kmVelo : x.kmCourse);
  const min = (x: Seance, phase: string) => (sport === 'natation' ? (x.mNatation / 100) * (allureNage(p) + 5) / 60
    : sport === 'velo' ? (km(x) / vitessesVelo(p)[x.type === 'velo_facile' ? 'facile' : 'endurance']) * 60
      : phase === 'A' ? x.dureeMin : (km(x) * allureFacile(p)) / 60);
  return Object.fromEntries(choisies.map(({ x, phase }) => [x.id, { statut: 'fait' as const, ressenti, km: km(x), minutes: Math.round(min(x, phase) * ecart), noteLe: x.date }]));
}

describe('proposer une nouvelle allure', () => {
  test('rien à dire quand les séances suivent le plan, quel que soit le ressenti', () => {
    for (const [sport, jour] of [['course', enA], ['course', enC], ['natation', enC], ['velo', enC]] as const) {
      for (const r of [2, 5, 8]) expect(proposerAllure(plan, noter(sport, 1, r, jour), p, {}, jour)).toBeNull();
    }
  });
  test('plus vite et facile : 3 % plus rapide au maximum', () => {
    for (const [sport, jour] of [['course', enA], ['course', enC], ['natation', enC], ['velo', enC]] as const) {
      const x = proposerAllure(plan, noter(sport, 0.85, 3, jour), p, {}, jour)!;
      expect(x).toMatchObject({ sport, sens: 'plus_vite', facteur: 0.97 });
      expect(x.avant).not.toBe(x.apres);
    }
  });
  test('moins vite et dur : plus lent', () => {
    expect(proposerAllure(plan, noter('course', 1.08, 8, enA), p, {}, enA)).toMatchObject({ sens: 'moins_vite', facteur: 1.03 });
  });
  test('plus vite mais dur, ou moins vite mais facile : rien', () => {
    expect(proposerAllure(plan, noter('course', 0.9, 8, enA), p, {}, enA)).toBeNull();
    expect(proposerAllure(plan, noter('course', 1.1, 3, enA), p, {}, enA)).toBeNull();
  });
  test('il faut trois séances, un ressenti, et des séances d\'après la dernière réponse', () => {
    expect(proposerAllure(plan, noter('course', 0.9, 3, enA, 2), p, {}, enA)).toBeNull();
    expect(proposerAllure(plan, noter('course', 0.9, 3, enA, 3), p, {}, enA)).not.toBeNull();
    expect(proposerAllure(plan, noter('course', 0.9, null, enA), p, {}, enA)).toBeNull();
    expect(proposerAllure(plan, noter('course', 0.9, 3, enA), p, { course: enA }, enA)).toBeNull();
  });
});

describe('profil corrigé', () => {
  test('course : tout suit sauf l\'allure marathon et le temps de référence', () => {
    const q = profilAjuste(p, 'course', 0.97);
    const [a, b] = [alluresDuPlan(p, 255), alluresDuPlan(q, 255)];
    expect(b.facile).toBeLessThan(a.facile);
    expect(b.vite).toBeLessThan(a.vite);
    expect(b.marathon).toBe(a.marathon);
    expect(q.reference).toEqual(p.reference);
    expect(profilAjuste(q, 'course', 0.97).coefAllure).toBeCloseTo(0.941, 3);
  });
  test('natation et vélo : la valeur du profil change, même quand elle était estimée', () => {
    expect(profilAjuste(p, 'natation', 0.97).natation.allure100).toBe(165);
    expect(vitessesVelo(profilAjuste(p, 'velo', 0.97)).endurance).toBe(26);
    expect(vitessesVelo(profilAjuste(p, 'velo', 0.995)).endurance).toBe(25.5);
    expect(vitessesVelo(profilAjuste(p, 'velo', 1.005)).endurance).toBe(24.5);
  });
});

test('fautes de frappe repérées, vraies séances acceptées', () => {
  expect(saisieDouteuse('natation', 950, 35)).toBe(true);
  expect(saisieDouteuse('natation', 0.95, 35)).toBe(false);
  expect(saisieDouteuse('course', 8, 52)).toBe(false);
  expect(saisieDouteuse('course', 80, 52)).toBe(true);
  expect(saisieDouteuse('velo', 40, 95)).toBe(false);
  expect(saisieDouteuse('velo', 400, 95)).toBe(true);
  expect(saisieDouteuse('course', null, 52)).toBe(false);
});
