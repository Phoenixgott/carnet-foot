import { describe, expect, test } from 'vitest';
import { SEMAINES } from '../src/moteur/calendrier';
import { genererPlan } from '../src/moteur/plan';
import { butDeLaSemaine, pourquoi, sansCroisee } from '../src/moteur/pourquoi';
import type { TypeSeance } from '../src/moteur/types';
import { contexte, profil } from './outils';

const plan = genererPlan(contexte(profil()));

describe('le programme est expliqué', () => {
  test('chaque semaine a un but, chaque séance une raison, en mots simples', () => {
    const textes: string[] = [];
    for (const s of SEMAINES) { const b = butDeLaSemaine(s.numero); textes.push(b.titre, b.texte); }
    for (const C of [3, 4, 5, 6]) {
      for (const s of genererPlan(contexte(profil(), { seances: { A: Math.min(C, 5), C } })).flatMap((x) => x.seances)) textes.push(pourquoi(s));
    }
    for (const t of textes) {
      expect(t.length).toBeGreaterThan(5);
      expect(t.length, t).toBeLessThan(260);
      expect(t, t).not.toMatch(/undefined|\bNaN\b|affûtage|VMA|seuil|volume|séance clé|spécifique|bpm|gainage/i);
    }
  });
  test('la plus longue course s\'explique la semaine où elle a lieu', () => {
    const longues = plan.slice(0, 8).map((s) => s.seances.find((x) => x.type === 'longue')!);
    const pic = longues.reduce((a, b) => (b.dureeMin > a.dureeMin ? b : a));
    expect(longues.filter((s) => pourquoi(s).startsWith('C\'est ta plus longue course avant Rome'))).toEqual([pic]);
  });
  test('pas de vélo ni de piscine : l\'app dit pourquoi, seulement les deux dernières semaines avant Rome', () => {
    expect(SEMAINES.filter((s) => sansCroisee(s.numero)).map((s) => s.numero)).toEqual([8, 9]);
  });
  test('« Hier, tu as couru longtemps » : vrai seulement le lundi, après une longue course', () => {
    for (const s of plan.slice(0, 9)) {
      for (const x of s.seances.filter((k) => k.type === 'natation')) {
        const hier = plan[s.numero - 2]?.seances.some((k) => k.type === 'longue' && k.jour === 6) ?? false;
        expect(pourquoi(x).startsWith('Hier')).toBe(x.jour === 0 && hier);
      }
    }
  });
  test('toute séance choisie à la main a aussi une raison', () => {
    const types: TypeSeance[] = ['footing', 'fractionne', 'allure_semi', 'allure_marathon', 'natation', 'velo_facile', 'longue'];
    for (const s of plan.slice(0, 9)) for (const type of types) expect(pourquoi({ ...s.seances[0]!, type })).toBeTruthy();
  });
});
