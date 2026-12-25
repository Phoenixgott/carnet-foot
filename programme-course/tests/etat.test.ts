import { describe, expect, test } from 'vitest';
import { ETAT_INITIAL, type Etat, accepterOubliees, annulerCorrection, bilansAFaire, enregistrerProfil, lireSauvegarde, noterReste, noterSeance, planDe, refuser, repondreAllure, rouvrir, valider } from '../src/etat';
import { alluresDuPlan } from '../src/moteur/allures';
import type { PropositionAllure } from '../src/moteur/ajustement';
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

describe('semaines commencées sans réponse', () => {
  test('la proposition du premier jour est gardée, et la suite monte normalement', () => {
    const jour = '2027-02-16';
    const e = accepterOubliees(depart, jour);
    expect(Object.keys(e.verrouillees)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(e.verrouillees[6]!.auto).toBe(true);
    const suivi = validerJusqua(6);
    expect(Object.values(e.verrouillees).map((s) => s.seances)).toEqual(Object.values(suivi.verrouillees).map((s) => s.seances));
    expect(planDe(e, jour)[6]!.kmCourse).toBe(planDe(suivi, jour)[6]!.kmCourse);
    expect(e.historique.at(-1)).toMatchObject({ semaine: 6, action: 'acceptee' });
  });
  test('le lundi, la semaine reste à valider ; le mardi, elle est gardée ; rien ne change ensuite', () => {
    expect(accepterOubliees(depart, '2027-01-11')).toBe(depart);
    const e = accepterOubliees(depart, '2027-01-12');
    expect(e.verrouillees[1]!.seances).toHaveLength(4);
    expect(accepterOubliees(e, '2027-01-12')).toBe(e);
    expect(accepterOubliees(ETAT_INITIAL, '2027-03-01')).toBe(ETAT_INITIAL);
  });
  test('les refus et modifications déjà faits sont respectés', () => {
    const v = versionsApresRefus('fatigue', undefined, planDe(depart, J)[0]!)[0]!;
    const e = refuser(depart, 1, 'fatigue', '', v, J);
    expect(accepterOubliees(e, '2027-01-13').verrouillees[1]!.seances).toEqual(planDe(e, J)[0]!.seances);
  });
  test('semaine rouverte puis laissée sans réponse : on garde ce qui était proposé à la réouverture', () => {
    const e = rouvrir(accepterOubliees(depart, '2027-01-13'), 1, '2027-01-14');
    expect(accepterOubliees(e, '2027-01-14')).toBe(e);
    const vue = planDe(e, '2027-01-14')[0]!.seances;
    expect(accepterOubliees(e, '2027-01-20').verrouillees[1]!.seances).toEqual(vue);
  });
  test('app installée en cours de programme : les semaines d\'avant ne sont ni gardées ni comptées à zéro', () => {
    const tard = enregistrerProfil(ETAT_INITIAL, profil(), 255, '2027-02-03');
    const e = accepterOubliees(tard, '2027-02-04');
    expect(Object.keys(e.verrouillees)).toEqual(['4']);
    expect(e.verrouillees[4]!.seances.every((s) => s.date >= '2027-02-03')).toBe(true);
    expect(planDe(tard, '2027-02-03')[4]!.kmCourse).toBeGreaterThanOrEqual(25);
  });
});

describe('bilan des semaines passées', () => {
  const jour = '2027-01-26';
  const e = accepterOubliees(depart, jour);
  test('une semaine à la fois, la plus ancienne d\'abord, quatre semaines au plus', () => {
    const b = bilansAFaire(e, planDe(e, jour), jour);
    expect(b.map((x) => x.semaine.numero)).toEqual([1, 2]);
    const tard = accepterOubliees(depart, '2027-03-02');
    expect(bilansAFaire(tard, planDe(tard, '2027-03-02'), '2027-03-02').map((x) => x.semaine.numero)).toEqual([4, 5, 6, 7]);
  });
  test('« tout fait » garde la suite, « rien fait » la réduit, une séance déjà notée ne bouge pas', () => {
    const plan = planDe(e, jour);
    const premiere = plan[1]!.seances[0]!;
    const note = noterSeance(e, plan, premiere, { ...fait, ressenti: 7 }, jour);
    const tout = (statut: 'fait' | 'sautee') => bilansAFaire(note, plan, jour).reduce((x, b) => noterReste(x, b, statut, jour), note);
    expect(bilansAFaire(tout('fait'), plan, jour)).toEqual([]);
    expect(tout('sautee').suivi[premiere.id]!.ressenti).toBe(7);
    // La semaine 3, gardée d'office la veille, est refaite d'après la réponse, sans doublon dans l'historique.
    const suite = (x: Etat) => planDe(x, jour)[2]!.kmCourse;
    expect(tout('sautee').verrouillees[3]!.auto).toBe(true);
    expect(tout('sautee').historique.filter((h) => h.semaine === 3)).toHaveLength(1);
    expect(suite(tout('fait'))).toBe(suite(e));
    expect(suite(tout('sautee'))).toBeLessThan(suite(e));
  });
});

describe('allures ajustées', () => {
  const proposition: PropositionAllure = { sport: 'course', sens: 'plus_vite', facteur: 0.97, seances: 4, ressenti: 3, avant: '6:40/km', apres: '6:28/km' };
  const facile = (e: Etat) => alluresDuPlan(e.profil!, 255).facile;
  test('accepter change les semaines à venir, pas celles déjà validées', () => {
    const e = validerJusqua(2);
    const n = repondreAllure(e, proposition, true, '2027-01-20');
    expect(facile(n)).toBeLessThan(facile(e));
    expect(n.verrouillees).toEqual(e.verrouillees);
    expect(planDe(n, '2027-01-20')[2]!.seances[0]!.cible).not.toBe(planDe(e, '2027-01-20')[2]!.seances[0]!.cible);
    expect(n.decisionsAllure.course).toBe('2027-01-24');
    expect(facile(annulerCorrection(n, '2027-01-21'))).toBe(facile(e));
  });
  test('refuser ne change rien et ne redemande pas pour les mêmes séances', () => {
    const n = repondreAllure(depart, proposition, false, '2027-02-01');
    expect(n.profil).toBe(depart.profil);
    expect(n.decisionsAllure.course).toBe('2027-02-01');
  });
  test('un nouveau temps de référence remplace la correction, un autre réglage la garde', () => {
    const n = repondreAllure(depart, proposition, true, '2027-02-01');
    const { coefAllure: _, ...p } = n.profil!;
    expect(enregistrerProfil(n, { ...p, prenom: 'Autre' }, 255, '2027-02-02').profil!.coefAllure).toBe(0.97);
    expect(enregistrerProfil(n, { ...p, reference: { distance: '10k', secondes: 3000 } }, 255, '2027-02-02').profil!.coefAllure).toBeUndefined();
  });
  test('une sauvegarde de la version 1.2.0 s\'ouvre avec les nouveaux réglages par défaut', () => {
    const { rappels: _, decisionsAllure: __, ...ancienne } = validerJusqua(1);
    expect(lireSauvegarde(JSON.stringify(ancienne))).toEqual(validerJusqua(1));
  });
});
