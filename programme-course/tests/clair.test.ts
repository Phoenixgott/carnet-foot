import { describe, expect, test } from 'vitest';
import { changerJour, enregistrerProfil, ETAT_INITIAL, joursPossibles, noterSeance, planDe, valider } from '../src/etat';
import { allureClaire, dureeClaire, etapeClaire, etapesClaires, motsClairs, ressentiClair, titreClair } from '../src/moteur/clair';
import { formatDateLongue } from '../src/moteur/dates';
import { genererPlan } from '../src/moteur/plan';
import { estJourJ } from '../src/moteur/seances';
import { contexte, profil } from './outils';

describe('séances en mots simples', () => {
  test('chaque étape est traduite : aucun signe de code, l\'allure reste, les durées aussi', () => {
    for (const objectifMin of [210, 255, 285, 360]) {
      for (const C of [3, 4, 5, 6]) {
        const p = profil({ joursIndisponibles: C === 5 ? [2] : [], natation: { piscine: C !== 4, allure100: C === 6 ? 125 : null }, velo: { materiel: C === 3 ? 'home_trainer' : 'route', vitesse: C === 6 ? 31 : null } });
        for (const s of genererPlan(contexte(p, { objectifMin, seances: { A: Math.min(5, C), C } })).flatMap((x) => x.seances)) {
          etapesClaires(s).forEach((e, i) => {
            const tout = [e.quoi, e.allure, e.note, ...(e.lignes ?? []).flatMap((l) => [l.quoi, l.allure])].filter(Boolean).join(' ');
            expect(tout, s.etapes[i]).not.toMatch(/×|\d\/km|\/100|undefined|NaN|récupération|bloc/);
            expect(tout, s.etapes[i]).not.toMatch(/\d:\d\d|\dh\d/);
            if (!estJourJ(s.type) && !s.etapes[i]!.startsWith('Transition')) expect(tout, s.etapes[i]).toMatch(/par km|aux 100 m|km\/h/);
            if (e.fois) expect(s.etapes[i]).toContain(`${e.fois} ×`);
          });
          for (const m of motsClairs(s)) expect(m.mot.length).toBeGreaterThan(1);
        }
      }
    }
  });
  test('exemples', () => {
    expect(etapeClaire('50 min à 6:40/km', 'footing', 0, 1)).toEqual({ quoi: '50 min tranquillement', allure: '6 min 40 par km' });
    expect(etapeClaire('6 × 20 s à 5:19/km, 50 s à 7:12/km entre chaque', 'footing', 1, 2)).toEqual({
      quoi: 'Des petites accélérations', fois: 6, lignes: [{ quoi: '20 secondes vite', allure: '5 min 19 par km' }, { quoi: '50 secondes doucement', allure: '7 min 12 par km' }],
    });
    expect(etapeClaire('5 × 400 m à 5:13/km (2:05 chacun), récupération 1 min 15 à 7:12/km', 'fractionne', 1, 3).lignes![0]!.quoi).toBe('400 m vite, en 2 min 05');
    expect(etapeClaire('12 min à 5:41/km', 'allure_semi', 1, 3).quoi).toBe('12 min à bon rythme');
    expect(etapeClaire('Échauffement : 100 m à 3:15/100 m (3 min)', 'natation', 0, 3)).toEqual({ quoi: '100 m pour t\'échauffer', allure: '3 min 15 aux 100 m', note: 'environ 3 min' });
    expect(etapeClaire('1h10 à 25 km/h', 'brick', 0, 5)).toEqual({ quoi: '1 h 10 de vélo tranquille', allure: '25 km/h' });
    expect([dureeClaire('1h00'), dureeClaire('2h00'), dureeClaire('1h05'), allureClaire('6:00/km')]).toEqual(['1 heure', '2 heures', '1 h 05', '6 min par km']);
  });
  test('titres des semaines validées avec une ancienne version, notes de 1 à 10, dates en toutes lettres', () => {
    expect(titreClair({ type: 'fractionne' })).toBe('Course avec accélérations');
    expect([1, 4, 6, 8, 10].map((r) => ressentiClair(r).l)).toEqual(['Très facile', 'Facile', 'Normal', 'Dur', 'Très dur']);
    expect([formatDateLongue('2027-01-12'), formatDateLongue('2027-05-01')]).toEqual(['mardi 12 janvier', 'samedi 1er mai']);
  });
});

describe('changer de jour sans rouvrir la semaine', () => {
  const J = '2027-01-12';
  const depart = enregistrerProfil(ETAT_INITIAL, profil({ joursIndisponibles: [3] }), 255, '2026-12-25');
  const e = valider(depart, planDe(depart, '2026-12-25')[0]!, '2026-12-25');
  const [premiere, ...autres] = e.verrouillees[1]!.seances;
  test('jours libres ou échange, jamais un jour passé, indisponible ou déjà noté', () => {
    const j = joursPossibles(e, premiere!, J);
    expect(j.every((x) => x.date >= J && x.jour !== 3 && x.jour !== premiere!.jour)).toBe(true);
    for (const x of j) expect(x.echange?.id ?? null).toBe(autres.find((s) => s.jour === x.jour)?.id ?? null);
    const noteE = noterSeance(e, planDe(e, J), autres[0]!, { statut: 'fait', ressenti: 5, km: null, minutes: null, noteLe: J }, J);
    expect(joursPossibles(noteE, premiere!, J).some((x) => x.jour === autres[0]!.jour)).toBe(false);
    expect(joursPossibles(noteE, autres[0]!, J)).toEqual([]);
  });
  test('la séance change de jour, son contenu et les autres semaines ne bougent pas', () => {
    const x = joursPossibles(e, premiere!, J).find((k) => k.echange)!;
    const n = changerJour(e, premiere!, x.jour, J);
    const s = n.verrouillees[1]!.seances;
    expect(s.find((k) => k.id === premiere!.id)).toEqual({ ...premiere, jour: x.jour, date: x.date });
    expect(s.find((k) => k.id === x.echange!.id)!.jour).toBe(premiere!.jour);
    expect(s.map((k) => k.jour)).toEqual(s.map((k) => k.jour).sort());
    expect(planDe(n, J).slice(1)).toEqual(planDe(e, J).slice(1));
    expect(changerJour(e, premiere!, 3, J)).toBe(e);
  });
  test('séance manquée hier : seulement vers un jour libre', () => {
    for (const x of joursPossibles(e, premiere!, '2027-01-13')) expect(x.echange).toBeNull();
  });
});
