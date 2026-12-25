import { describe, expect, test } from 'vitest';
import { allureMarathon, allureReelle, alluresDuPlan, formatAllure, formatChrono, formatDuree, lireChrono, passagesHalf, passagesMarathon, vitessesVelo } from '../src/moteur/allures';
import { ajouterJours, formatDate, lundiDe } from '../src/moteur/dates';
import { testerFaisabilite } from '../src/moteur/faisabilite';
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
  test('cinq allures, de la plus lente à la plus rapide', () => {
    for (const min of [42, 53, 60, 70]) {
      const a = alluresDuPlan(profil({ reference: { distance: '10k', secondes: min * 60 } }), 255);
      expect(a.recup).toBeGreaterThan(a.facile);
      expect(a.marathon).toBeGreaterThan(a.semi);
      expect(a.semi).toBeGreaterThan(a.vite);
    }
    // 10 km en 53:00 : 5:33/km au semi, 5:05/km sur 5 km (Riegel).
    expect(alluresDuPlan(profil(), 255)).toEqual({ recup: 432, facile: 400, marathon: 363, semi: 333, vite: 305 });
  });
  test('allures données par l\'athlète : elles remplacent les estimations', () => {
    const p = profil({ natation: { continu: 100, piscine: true, desJanvier: true, allure100: 120 }, velo: { heures: 2, materiel: 'route', vitesse: 30 } });
    expect(vitessesVelo(p)).toEqual({ facile: 27, endurance: 30, half: 31, soutenue: 34 });
    const h = passagesHalf(p);
    expect(h[0]!.allure).toBe('2:06/100 m');
    expect(h[2]!.minutes).toBe(180);
    expect(h.map((x) => x.limite)).toEqual([70, null, 360, null, 480]);
  });
  test('allure réelle d\'une séance notée', () => {
    expect(allureReelle('course', 8, 52)).toBe('6:30/km');
    expect(allureReelle('natation', 1, 25)).toBe('2:30/100 m');
    expect(allureReelle('velo', 40, 96)).toBe('25 km/h');
    expect(allureReelle('course', null, 52)).toBeNull();
  });
  test('lecture des temps', () => {
    expect(lireChrono('55:30')).toBe(3330);
    expect(lireChrono('1:58:00')).toBe(7080);
    expect(lireChrono('1h58')).toBe(118); // sans secondes, deux nombres = min:s ; l'écran affiche le format attendu
    for (const x of ['', 'abc', '55', '5:75', '1:2:3:4']) expect(lireChrono(x)).toBeNull();
  });
  test('formats', () => {
    expect(formatDuree(255)).toBe('4h15');
    expect(formatDuree(45)).toBe('45 min');
    expect(formatDate('2027-03-14')).toBe('14/03/2027');
    expect(ajouterJours('2027-03-27', 2)).toBe('2027-03-29'); // passage à l'heure d'été
    expect(lundiDe('2027-03-14')).toBe('2027-03-08');
  });
});

describe('faisabilité', () => {
  const avec10k = (min: number, volumeHebdoKm = 35) => testerFaisabilite(profil({ reference: { distance: '10k', secondes: min * 60 }, volumeHebdoKm, longueRecenteKm: 16 }));
  test('10 km en 50 min : 4h15 atteignable', () => {
    const f = avec10k(50);
    expect(f.verdict).toBe('atteignable');
    expect(f.options.find((o) => o.recommande)!.minutes).toBe(255);
  });
  test('10 km en 57 min : 4h15 ambitieux, repli conseillé à 4h30', () => {
    const f = avec10k(57);
    expect([f.verdict, f.options.find((o) => o.recommande)!.minutes]).toEqual(['ambitieux', 270]);
  });
  test('10 km en 61 min : hors de portée, repli à 4h45', () => {
    const f = avec10k(61);
    expect(f.verdict).toBe('hors_portee');
    expect([270, 285]).toContain(f.options.find((o) => o.recommande)!.minutes);
  });
  test('10 km en 70 min : terminer, avec toutes les options laissées au choix', () => {
    const f = avec10k(70, 15);
    expect(f.options.find((o) => o.recommande)!.libelle).toMatch(/Terminer/);
    expect(f.options.map((o) => o.minutes)).toEqual(expect.arrayContaining([255, 270, 285]));
  });
  test('une seule recommandation, toujours', () => {
    for (let m = 38; m < 90; m++) for (const v of [10, 25, 50]) expect(avec10k(m, v).options.filter((o) => o.recommande)).toHaveLength(1);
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
