import { describe, expect, test } from 'vitest';
import { ETAT_INITIAL, type Etat, enregistrerProfil, lireSauvegarde, noterSeance, planDe, refuser, rouvrir, valider } from '../src/etat';
import { versionsApresRefus } from '../src/moteur/decisions';
import { calculerProgression } from '../src/moteur/progression';
import { profil } from './outils';

const J = '2026-12-25';
const depart: Etat = enregistrerProfil(ETAT_INITIAL, profil(), 255, J);
const validerJusqua = (n: number, date = J) => {
  let e = depart;
  for (let i = 1; i <= n; i++) e = valider(e, planDe(e, date)[i - 1]!, date);
  return e;
};
const fait = { statut: 'fait', ressenti: 5, km: null, minutes: null, noteLe: J } as const;

describe('passage à la version 1.2.0', () => {
  test('l\'ancien programme validé est rouvert, sauf la semaine où une séance est notée', () => {
    let e = validerJusqua(3);
    const s1 = e.verrouillees[1]!;
    e = noterSeance(e, planDe(e, J), s1.seances[0]!, fait, J);
    const { programme: _, ...ancien } = e;
    const lue = lireSauvegarde(JSON.stringify(ancien))!;
    expect(Object.keys(lue.verrouillees)).toEqual(['1']);
    expect(Object.keys(lue.suivi)).toHaveLength(1);
    expect(lue.programme).toBe(2);
    expect(Object.keys(lireSauvegarde(JSON.stringify(e))!.verrouillees)).toEqual(['1', '2', '3']);
  });
});

describe('décisions', () => {
  test('valider verrouille et laisse une trace', () => {
    const e = validerJusqua(1);
    expect(e.verrouillees[1]!.seances).toHaveLength(4);
    expect(e.historique.at(-1)).toMatchObject({ semaine: 1, action: 'validee' });
  });
  test('refuser garde le motif, le texte libre et la version choisie', () => {
    const v = versionsApresRefus('autre', undefined, planDe(depart, J)[0]!)[0]!;
    const e = refuser(depart, 1, 'autre', 'déplacement pro', v, J);
    expect(e.historique.at(-1)!.detail).toBe('Autre : déplacement pro. Version choisie : plus légère');
    expect(planDe(e, J)[0]!.minutes).toBeLessThan(planDe(depart, J)[0]!.minutes);
  });
  test('rouvrir conserve les séances notées ou passées et relibère la suite', () => {
    let e = validerJusqua(2);
    const s1 = e.verrouillees[1]!;
    e = noterSeance(e, planDe(e, '2027-01-12'), s1.seances[0]!, fait, '2027-01-12');
    e = rouvrir(e, 1, '2027-01-14');
    expect(Object.keys(e.verrouillees)).toEqual([]);
    expect(e.conservees[1]!.map((x) => x.id)).toEqual(s1.seances.filter((x) => x.date < '2027-01-14').map((x) => x.id));
    const apres = planDe(e, '2027-01-14')[0]!;
    expect(new Set(apres.seances.map((x) => x.id)).size).toBe(apres.seances.length);
    expect(apres.seances[0]).toEqual(s1.seances[0]);
  });
  test('semaine rouverte puis oubliée : les notes comptent, sans fausse « semaine complète »', () => {
    let e = validerJusqua(1);
    e = noterSeance(e, planDe(e, '2027-01-12'), e.verrouillees[1]!.seances[0]!, fait, '2027-01-12');
    e = rouvrir(e, 1, '2027-01-13');
    const plan = planDe(e, '2027-01-25');
    expect(plan[0]!.seances).toHaveLength(4);
    expect(calculerProgression(plan, e.suivi).badges.find((b) => b.id === 'semaine')!.obtenu).toBe(false);
  });
  test('une semaine passée ne se rouvre pas', () => {
    const e = validerJusqua(1);
    expect(rouvrir(e, 1, '2027-01-18')).toBe(e);
  });
  test('noter une séance non validée valide sa semaine ; annuler la note ne la rouvre pas', () => {
    const plan = planDe(depart, '2027-01-12');
    let e = noterSeance(depart, plan, plan[0]!.seances[0]!, fait, '2027-01-12');
    expect(e.verrouillees[1]).toBeDefined();
    e = noterSeance(e, planDe(e, '2027-01-12'), plan[0]!.seances[0]!, null, '2027-01-12');
    expect(e.suivi).toEqual({});
  });
});

describe('sauvegarde', () => {
  test('aller-retour fidèle', () => {
    const e = validerJusqua(3);
    expect(lireSauvegarde(JSON.stringify(e))).toEqual(e);
    expect(lireSauvegarde(JSON.stringify(ETAT_INITIAL))).toEqual(ETAT_INITIAL);
  });
  test('texte invalide refusé', () => {
    for (const t of ['', 'bonjour', '{}', 'null', '{"version":2}', '{"version":1}', JSON.stringify({ ...depart, profil: { prenom: 'x' } })]) expect(lireSauvegarde(t)).toBeNull();
  });
});
