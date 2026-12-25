import { describe, expect, test } from 'vitest';
import { allureMarathon, allureReelle, alluresDuPlan, formatAllure, formatChrono, formatDuree, passagesHalf, passagesMarathon, vitessesVelo } from '../src/moteur/allures';
import { ajouterJours, formatDate, lundiDe } from '../src/moteur/dates';
import { genererPlan } from '../src/moteur/plan';
import { calculerProgression, seuilNiveau } from '../src/moteur/progression';
import type { Suivi } from '../src/moteur/types';
import { contexte, profil } from './outils';

describe('allures', () => {
  test('4h15 = 6:03/km, passages réguliers', () => {
    expect(formatAllure(allureMarathon(255))).toBe('6:03');
    const p = Object.fromEntries(passagesMarathon(255).map((x) => [x.nom, formatChrono(x.secondes)]));
    expect([p['10 km'], p.Semi, p['30 km'], p['Arrivée']]).toEqual(['1:00:26', '2:07:30', '3:01:18', '4:15:00']);
    expect(Object.keys(p)).toHaveLength(10);
  });
  test('cinq allures tirées du but, de la plus lente à la plus rapide', () => {
    for (const min of [210, 255, 285, 360]) {
      const a = alluresDuPlan(min);
      expect([a.recup, a.facile, a.marathon, a.semi, a.vite]).toEqual([a.recup, a.facile, a.marathon, a.semi, a.vite].sort((x, y) => y - x));
    }
    // 4h15 vaut 2h02 au semi et 26 min 35 sur 5 km (Riegel).
    expect(Object.values(alluresDuPlan(255)).map(formatAllure)).toEqual(['7:15', '6:45', '6:03', '5:50', '5:20']);
  });
  test('allures données par l\'athlète : elles remplacent les estimations', () => {
    const p = profil({ natation: { piscine: true, allure100: 120 }, velo: { materiel: 'route', vitesse: 30 } });
    expect(vitessesVelo(p)).toEqual({ facile: 27, endurance: 30, half: 31, soutenue: 34 });
    const h = passagesHalf(p, 255);
    expect(h[0]!.allure).toBe('2:06/100 m');
    expect(h[2]!.minutes).toBe(180);
    expect(h.map((x) => x.limite)).toEqual([70, null, 360, null, 480]);
  });
  test('triathlon : fini dans les temps limites, avec de la marge à chaque étape', () => {
    for (const e of passagesHalf(profil(), 255)) if (e.limite) expect(e.cumul).toBeLessThanOrEqual(e.limite - (e.nom === 'Natation' ? 10 : 20));
  });
  test('allure réelle d\'une séance notée', () => {
    expect(allureReelle('course', 8, 52)).toBe('6:30/km');
    expect(allureReelle('natation', 1, 25)).toBe('2:30/100 m');
    expect(allureReelle('velo', 40, 96)).toBe('25 km/h');
    expect(allureReelle('course', null, 52)).toBeNull();
  });
  test('lecture des temps', () => {
  });
  test('formats', () => {
    expect(formatDuree(255)).toBe('4h15');
    expect(formatDuree(45)).toBe('45 min');
    expect(formatDate('2027-03-14')).toBe('14/03/2027');
    expect(ajouterJours('2027-03-27', 2)).toBe('2027-03-29'); // passage à l'heure d'été
    expect(lundiDe('2027-03-14')).toBe('2027-03-08');
  });
});

describe('progression', () => {
  const plan = genererPlan(contexte(profil()));
  const fait = (ids: string[], statut: 'fait' | 'sautee' = 'fait'): Suivi => Object.fromEntries(ids.map((i) => [i, { statut, ressenti: 5, km: null, minutes: null, noteLe: '' }]));
  test('rien fait : niveau 1, zéro point', () => {
    expect(calculerProgression(plan, {})).toMatchObject({ niveau: 1, points: 0 });
    expect(seuilNiveau(1)).toBe(0);
  });
  test('semaine complète : points, badges', () => {
    const r = calculerProgression(plan, fait(plan[0]!.seances.map((s) => s.id)));
    expect(r.points).toBe(75);
    expect(r.niveau).toBe(2);
    expect(r.badges.filter((b) => b.obtenu).map((b) => b.id)).toEqual(['premiere', 'longue', 'semaine']);
  });
  test('une séance passée ne retire aucun point', () => {
    const base = fait([plan[0]!.seances[0]!.id]);
    const avecSaut = { ...base, ...fait([plan[0]!.seances[1]!.id], 'sautee') };
    expect(calculerProgression(plan, avecSaut).points).toBe(calculerProgression(plan, base).points);
  });
});
