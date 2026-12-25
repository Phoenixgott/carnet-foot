import { describe, expect, test } from 'vitest';
import { genererPlan } from '../src/moteur/plan';
import { heureDesRappels, rappelsAProgrammer } from '../src/moteur/rappels';
import { contexte, profil } from './outils';

const plan = genererPlan(contexte(profil()));
const lundi = '2027-01-11T06:00';
const calculer = (suivi = {}, maintenant = lundi, heure = '17:30') => rappelsAProgrammer(plan, suivi, heure, maintenant);

describe('rappels', () => {
  test('un rappel par jour de séance, avec la distance et l\'allure', () => {
    const s = plan[0]!.seances[0]!;
    const r = calculer().find((x) => x.quand === `${s.date}T17:30`)!;
    expect(r.titre).toBe(`Aujourd'hui : ${s.titre.toLowerCase()}`);
    expect(r.texte).toMatch(/km, .*\d min( \d\d)? par km$/);
    for (const x of plan[0]!.seances) expect(calculer().filter((q) => q.quand === `${x.date}T17:30`)).toHaveLength(1);
  });
  test('dans l\'ordre, sans passé, six semaines au plus, identifiants uniques', () => {
    const maintenant = '2027-01-13T17:30';
    const l = calculer({}, maintenant);
    expect(l.map((r) => r.quand)).toEqual(l.map((r) => r.quand).sort());
    expect(l.every((r) => r.quand > maintenant && r.quand.slice(0, 10) <= '2027-02-24')).toBe(true);
    expect(new Set(l.map((r) => r.id)).size).toBe(l.length);
    expect(l.length).toBeLessThan(64);
  });
  test('une séance notée n\'est plus rappelée', () => {
    const s = plan[0]!.seances[0]!;
    const suivi = { [s.id]: { statut: 'fait' as const, ressenti: 5, km: null, minutes: null, noteLe: s.date } };
    expect(calculer(suivi).some((r) => r.quand.startsWith(`${s.date}T17:30`))).toBe(false);
  });
  test('bilan le dimanche soir', () => {
    expect(calculer().find((r) => r.quand === '2027-01-17T19:00')!.titre).toBe('Ta semaine est finie');
  });
  test('courses : la veille à 18 h, rien le jour même', () => {
    const l = calculer({}, '2027-03-08T06:00');
    expect(l.find((r) => r.quand === '2027-03-13T18:00')!.titre).toMatch(/^Demain : Marathon/i);
    expect(l.some((r) => r.quand.startsWith('2027-03-14'))).toBe(false);
    const fin = calculer({}, '2027-06-14T06:00');
    expect(fin.at(-1)!.quand).toBe('2027-06-18T18:00');
  });
  test('l\'heure suit le créneau préféré, sauf choix contraire', () => {
    expect(heureDesRappels({ actif: true, heure: null }, 'matin')).toBe('07:00');
    expect(heureDesRappels({ actif: true, heure: null }, 'soir')).toBe('17:30');
    expect(heureDesRappels({ actif: true, heure: '20:15' }, 'matin')).toBe('20:15');
  });
});
