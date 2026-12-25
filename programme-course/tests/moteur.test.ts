import { describe, expect, test } from 'vitest';
import { CONFIG } from '../src/config';
import { alluresDuPlan } from '../src/moteur/allures';
import { relief } from '../src/moteur/relief';
import { NB_C, SEMAINES, SEMAINE_HALF, SEMAINE_MARATHON } from '../src/moteur/calendrier';
import { ecartJours, formatDate, jourSemaine } from '../src/moteur/dates';
import { continuNatation } from '../src/moteur/natation';
import { genererPlan, volumeSemaine } from '../src/moteur/plan';
import { estExigeante, estIntense, estJourJ } from '../src/moteur/seances';
import type { Profil, Semaine } from '../src/moteur/types';
import { contexte, profil } from './outils';

/** Grille : tous les buts, toutes les contraintes de la vie de tous les jours. */
const PLANS: { nom: string; p: Profil; plan: Semaine[] }[] = [];
for (const objectifMin of [210, 255, 285, 360]) {
  for (const joursIndisponibles of [[], [0, 4], [1, 6], [0, 2, 3, 5]]) {
    for (const piscine of [true, false]) {
      for (const materiel of ['route', 'home_trainer', 'aucun'] as const) {
        for (const seances of [{ A: 4, C: 5 }, { A: 3, C: 4 }, { A: 5, C: 6 }, { A: 5, C: 3 }]) {
          const p = profil({ joursIndisponibles, natation: { piscine }, velo: { materiel } });
          PLANS.push({ nom: `${objectifMin} min, sans ${joursIndisponibles}, piscine ${piscine}, vélo ${materiel}, ${seances.A}/${seances.C}`, p, plan: genererPlan(contexte(p, { seances, objectifMin })) });
        }
      }
    }
  }
}
const pourTous = (f: (plan: Semaine[], p: Profil, nom: string) => void) => { for (const x of PLANS) f(x.plan, x.p, x.nom); };
const defaut = genererPlan(contexte(profil()));
/** 1h40 à l'allure facile du but. */
const kmDepart = (nom: string) => (CONFIG.programme.departLongueMin * 60) / alluresDuPlan(Number(/^\d+/.exec(nom)![0])).facile;

describe('calendrier', () => {
  test('9 semaines jusqu\'au marathon, 14 de plus jusqu\'au half', () => {
    expect(SEMAINE_MARATHON).toBe(9);
    expect(SEMAINE_HALF - SEMAINE_MARATHON).toBe(14);
    expect(NB_C).toBe(12);
    expect(SEMAINES).toHaveLength(23);
  });
  test('début un lundi, marathon dimanche 14 mars, half samedi 19 juin', () => {
    expect(jourSemaine(CONFIG.debut)).toBe(0);
    expect(formatDate(CONFIG.debut)).toBe('11/01/2027');
    const marathon = defaut[8]!.seances.find((s) => s.type === 'marathon')!;
    expect([marathon.date, marathon.jour, marathon.kmCourse]).toEqual(['2027-03-14', 6, 42.195]);
    const half = defaut[22]!.seances.find((s) => s.type === 'half')!;
    expect([half.date, half.jour, half.mNatation, half.kmVelo, half.kmCourse]).toEqual(['2027-06-19', 5, 1900, 90, 21.1]);
  });
  test('phases : récupération du 15 au 28 mars, puis 12 semaines Openlakes', () => {
    expect([defaut[9]!.debut, defaut[9]!.phase]).toEqual(['2027-03-15', 'B']);
    expect([defaut[10]!.fin, defaut[10]!.phase]).toEqual(['2027-03-28', 'B']);
    expect([defaut[11]!.debut, defaut[11]!.phase]).toEqual(['2027-03-29', 'C']);
  });
  test('décharge toutes les 4 semaines : jamais plus de 3 semaines de charge d\'affilée', () => {
    let suite = 0;
    for (const s of SEMAINES) { suite = s.type === 'charge' ? suite + 1 : 0; expect(suite).toBeLessThanOrEqual(3); }
    expect(SEMAINES.filter((s) => s.type === 'allegee').map((s) => s.numero)).toEqual([4, 15, 19]);
  });
});

describe(`règles de charge (${PLANS.length} plans)`, () => {
  test('hausse plafonnée par rapport à la plus grosse des 3 semaines précédentes : 10 % en course, 15 % tous sports', () => {
    pourTous((plan, _p, nom) => {
      expect(plan[0]!.seances.filter((s) => s.sport === 'course').reduce((t, s) => t + s.dureeMin, 0), nom).toBeLessThanOrEqual(CONFIG.programme.departMin);
      for (const phase of ['A', 'C'] as const) {
        const s = plan.filter((x) => x.phase === phase);
        s.forEach((x, i) => {
          if (i === 0) return;
          const max = Math.max(...s.slice(Math.max(0, i - 3), i).map(volumeSemaine));
          expect(volumeSemaine(x), `${nom}, semaine ${x.numero}`).toBeLessThanOrEqual(max * (phase === 'A' ? 1.1 : 1.15) + 1e-6);
        });
      }
    });
  });
  test('sortie longue : jamais plus de 10 % au-dessus de la plus longue des 30 derniers jours', () => {
    pourTous((plan, _p, nom) => {
      const km = plan.map((s) => Math.max(0, ...s.seances.filter((x) => x.type === 'longue').map((x) => x.kmCourse)));
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 16, 17, 18, 20, 21]) {
        const avant = Math.max(kmDepart(nom) * (n < 9 ? 1 : 0.5), ...km.slice(Math.max(0, n - 5), n - 1));
        expect(km[n - 1], `${nom}, S${n}`).toBeLessThanOrEqual(avant * 1.1 + 0.75); // arrondis à 5 min et 0,5 km
      }
    });
  });
  test('la phase half démarre sous le pic de la phase marathon', () => {
    pourTous((plan, _p, nom) => {
      expect(plan[11]!.minutes, nom).toBeLessThanOrEqual(Math.max(...plan.slice(0, 9).map((s) => s.minutes)));
    });
  });
  test('semaines allégées : entre -25 et -30 %', () => {
    pourTous((plan, _p, nom) => {
      for (const s of plan.filter((x) => x.type === 'allegee')) {
        const avant = volumeSemaine(plan[s.numero - 2]!);
        const part = volumeSemaine(s) / avant;
        const pas = (s.phase === 'A' ? 0.5 : 5) / avant; // tolérance : un cran d'arrondi
        expect(part, `${nom}, semaine ${s.numero}`).toBeLessThanOrEqual(0.75 + pas);
        expect(part, `${nom}, semaine ${s.numero}`).toBeGreaterThanOrEqual(0.7 - pas);
      }
    });
  });
  test('avant Rome : un cinquième en moins, puis moitié moins au moins', () => {
    pourTous((plan, _p, nom) => {
      const pic = Math.max(...plan.slice(0, 6).map((s) => s.kmCourse));
      expect(plan[6]!.kmCourse, `${nom}, S7`).toBeLessThanOrEqual(pic * 0.8 + 1e-6);
      for (const n of [8, 9]) expect(plan[n - 1]!.kmCourse, `${nom}, S${n}`).toBeLessThanOrEqual(pic / 2 + 1e-6);
      for (const n of [22, 23]) expect(plan[n - 1]!.minutes, `${nom}, S${n}`).toBeLessThanOrEqual(Math.max(...plan.slice(18, 21).map((s) => s.minutes)) / 2);
    });
  });
  test('longue course avant Rome : 2h30 au plus, la plus longue trois semaines avant', () => {
    const longues = (plan: Semaine[]) => plan.slice(0, 8).map((x) => x.seances.find((s) => s.type === 'longue')?.dureeMin ?? 0);
    pourTous((plan, _p, nom) => {
      const l = longues(plan);
      expect(Math.max(...l), nom).toBeLessThanOrEqual(150);
      expect(l.indexOf(Math.max(...l)), nom).toBe(5);
    });
    expect(longues(defaut)).toEqual([100, 110, 120, 90, 130, 145, 110, 60]);
  });
  test('aucune durée ni distance absurde', () => {
    pourTous((plan, _p, nom) => {
      const mauvaises = plan.flatMap((x) => x.seances).filter((s) =>
        s.dureeMin < 10 || !Number.isFinite(s.kmCourse + s.kmVelo + s.mNatation) || (!estJourJ(s.type) && s.dureeMin > 285));
      expect(mauvaises, nom).toEqual([]);
    });
  });
});

describe('placement des séances', () => {
  test('aucune séance la veille d\'une course, rien d\'intense dans les 2 jours avant', () => {
    pourTous((plan, _p, nom) => {
      const toutes = plan.flatMap((x) => x.seances);
      for (const c of [CONFIG.marathon.date, CONFIG.half.date]) {
        for (const s of toutes) {
          const e = ecartJours(s.date, c);
          expect(e, nom).not.toBe(1);
          if (e === 2) expect(estExigeante(s.type), nom).toBe(false);
        }
      }
    });
  });
  test('aucune séance intense la semaine du half', () => {
    pourTous((plan) => expect(plan[22]!.seances.some((s) => estIntense(s.type))).toBe(false));
  });
  test('jamais deux séances le même jour ni un jour indisponible (hors course)', () => {
    pourTous((plan, p, nom) => {
      for (const s of plan) {
        expect(new Set(s.seances.map((x) => x.jour)).size, nom).toBe(s.seances.length);
        for (const x of s.seances) if (!estJourJ(x.type)) expect(p.joursIndisponibles, nom).not.toContain(x.jour);
      }
    });
  });
  test('pas deux séances intenses deux jours de suite', () => {
    pourTous((plan, _p, nom) => {
      const i = plan.flatMap((s) => s.seances).filter((s) => estIntense(s.type)).map((s) => s.date).sort();
      i.slice(1).forEach((d, k) => expect(ecartJours(i[k]!, d), nom).toBeGreaterThan(1));
    });
  });
});

describe('contenu des phases', () => {
  const types = (n: number) => defaut[n - 1]!.seances.map((s) => s.type);
  test('phase marathon : 3 courses ; vélo le mercredi, piscine le lundi après la longue course, rien les deux dernières semaines', () => {
    const croisees = defaut.slice(0, 9).map((s) => s.seances.filter((x) => x.sport !== 'course').map((x) => `${x.sport} ${x.jour}`).join());
    expect(croisees).toEqual(['velo 2', 'natation 0', 'velo 2', 'natation 0', 'velo 2', 'velo 2', 'natation 0', '', '']);
    for (let n = 1; n <= 8; n++) {
      expect(defaut[n - 1]!.seances.filter((s) => s.sport === 'course').map((s) => s.jour)).toEqual([1, 4, 6]);
      expect(defaut[n - 1]!.seances.filter((s) => s.sport !== 'course').every((s) => s.intensite === 'facile' && s.dureeMin >= 35 && s.dureeMin <= 60)).toBe(true);
    }
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => defaut[n - 1]!.seances.find((s) => s.cle === 'qualite')!.type))
      .toEqual(['allure_semi', 'fractionne', 'allure_semi', 'footing', 'allure_semi', 'allure_marathon', 'allure_semi', 'allure_marathon']);
    pourTous((plan, _p, nom) => { for (const s of plan.slice(0, 9)) expect(s.seances.filter((x) => x.sport !== 'course').length, nom).toBeLessThanOrEqual(1); });
  });
  test('vélo jamais la veille de la longue course ni de la séance rapide, quels que soient les jours libres', () => {
    for (const joursIndisponibles of [[], [2], [2, 3], [0, 2], [0, 3], [4]]) {
      for (const s of genererPlan(contexte(profil({ joursIndisponibles }))).slice(0, 9)) {
        for (const v of s.seances.filter((x) => x.type === 'velo_facile')) {
          const lendemain = s.seances.find((x) => x.jour === v.jour + 1);
          expect(lendemain && estExigeante(lendemain.type), `sans ${joursIndisponibles}, S${s.numero}`).toBeFalsy();
        }
      }
    }
  });
  test('sans piscine, du vélo à la place ; sans vélo, la piscine à la place ; sans rien, que de la course', () => {
    const autres = (p: Partial<Profil>) => genererPlan(contexte(profil(p))).slice(0, 8).map((s) => s.seances.filter((x) => x.sport !== 'course').map((x) => x.sport).join());
    expect(autres({ natation: { piscine: false } })).toEqual([...Array(7).fill('velo'), '']);
    expect(autres({ velo: { materiel: 'aucun' } })).toEqual([...Array(7).fill('natation'), '']);
    expect(new Set(autres({ natation: { piscine: false }, velo: { materiel: 'aucun' } }))).toEqual(new Set(['']));
  });
  test('que de la course, du vélo et de la natation : aucun renforcement musculaire', () => {
    pourTous((plan, _p, nom) => {
      const seances = plan.flatMap((s) => s.seances);
      expect(seances.every((s) => ['course', 'natation', 'velo', 'brick'].includes(s.sport)), nom).toBe(true);
      expect(JSON.stringify(seances), nom).not.toMatch(/renfo|gainage|fentes|mobilité|gym/i);
    });
  });
  test('le plan part du but : volumes d\'une préparation à 4h15 en trois courses par semaine', () => {
    expect(defaut.slice(0, 8).map(volumeSemaine)).toEqual([29, 31.5, 34.5, 24.5, 37, 39.5, 31.5, 19.5]);
    const rapide = genererPlan(contexte(profil(), { objectifMin: 240 }));
    expect(rapide[4]!.seances.map((s) => s.cible)).not.toEqual(defaut[4]!.seances.map((s) => s.cible));
  });
  test('allure marathon à partir de la 2e semaine, sauf la semaine légère', () => {
    const a = (n: number) => defaut[n - 1]!.seances.some((s) => s.etapes.some((e) => e.includes('6:03/km')));
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(a)).toEqual([false, true, true, false, true, true, true, true]);
  });
  test('récupération : une semaine sans courir, puis une reprise très lente', () => {
    pourTous((plan, _p, nom) => {
      expect(plan[9]!.seances.length, nom).toBeLessThanOrEqual(2);
      expect(plan[9]!.kmCourse, nom).toBe(0);
      for (const s of [...plan[9]!.seances, ...plan[10]!.seances]) { expect(s.intensite, nom).toBe('facile'); expect(s.dureeMin, nom).toBeLessThanOrEqual(45); }
    });
    expect(defaut[10]!.seances.filter((s) => s.sport === 'course').map((s) => s.cible)).toEqual(['7:15/km', '7:15/km']);
  });
  test('phase half : 2 natations, 2 vélos et 1 course longue, plus la course des enchaînements', () => {
    for (let n = 12; n <= 22; n++) {
      const s = defaut[n - 1]!.seances;
      expect(s).toHaveLength(5);
      expect(s.filter((x) => x.sport === 'natation')).toHaveLength(2);
      expect(s.filter((x) => x.sport === 'velo' || x.sport === 'brick')).toHaveLength(2);
      expect(s.filter((x) => x.sport === 'course')).toHaveLength(1);
    }
    const six = genererPlan(contexte(profil(), { seances: { A: 4, C: 6 } }));
    expect(six[15]!.seances.filter((x) => x.sport === 'course')).toHaveLength(2);
  });
  test('enchaînement dès la 3e semaine, vélo soutenu de la 5e à la 10e hors semaine allégée', () => {
    const C = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    expect(C.filter((i) => types(i + 11).includes('brick'))).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(C.filter((i) => types(i + 11).includes('velo_intensite'))).toEqual([5, 6, 7, 9, 10]);
  });
  test('vélo jusqu\'à 90 km quatre semaines avant le Der, course longue de 16 à 21 km', () => {
    expect(defaut[19]!.seances.find((s) => s.type === 'brick')!.kmVelo).toBeGreaterThanOrEqual(88);
    const pic = Math.max(...defaut.slice(11).flatMap((s) => s.seances).filter((s) => s.type === 'longue').map((s) => s.kmCourse));
    expect(pic).toBeGreaterThanOrEqual(16);
    expect(pic).toBeLessThanOrEqual(21);
  });
  test('natation : 1,9 km d\'une traite mi-mai, progression sans recul', () => {
    for (const piscine of [true, false]) {
      const suite = SEMAINES.filter((s) => s.numero <= 18).map((s) => continuNatation(s.numero, profil({ natation: { piscine } })));
      expect(suite.at(-1)).toBe(1900);
      suite.slice(1).forEach((m, k) => expect(m).toBeGreaterThanOrEqual(suite[k]!));
    }
    expect(SEMAINES[17]!.debut).toBe('2027-05-10');
    expect(types(19)).toContain('eau_libre');
  });
});

describe('textes : des temps et des allures, rien d\'autre', () => {
  const ALLURE = /\d:\d\d\/km|\d:\d\d\/100 m|\d km\/h/;
  test('chaque séance de course, natation ou vélo affiche son allure à chaque étape', () => {
    pourTous((plan, _p, nom) => {
      for (const s of plan.flatMap((x) => x.seances)) {
        if (estJourJ(s.type)) continue;
        expect(s.cible, `${nom}, ${s.id}`).toMatch(ALLURE);
        for (const e of s.etapes) if (!e.startsWith('Transition')) expect(e, `${nom}, ${s.id}`).toMatch(ALLURE);
      }
    });
  });
  test('aucune fréquence cardiaque, aucune cadence, aucune valeur illisible', () => {
    pourTous((plan, _p, nom) => {
      const textes = plan.flatMap((x) => [...x.messages, ...x.seances.flatMap((s) => [s.consigne, s.titre, ...s.etapes])]).join(' ');
      expect(textes, nom).not.toMatch(/bpm|cardia|FC|tours par minute|NaN|undefined|null|-\d/);
    });
  });
  test('la durée annoncée correspond à la somme des étapes', () => {
    // Séances de course : « 1h18 à ... », « 3 × 8 min à ..., récupération 3 min », etc.
    const min = (t: string) => { const h = /^(\d+)h(\d\d)/.exec(t); return h ? Number(h[1]) * 60 + Number(h[2]) : Number(/^(\d+) min/.exec(t)?.[1] ?? NaN); };
    pourTous((plan, _p, nom) => {
      for (const s of plan.slice(0, 9).flatMap((x) => x.seances).filter((x) => x.type === 'longue' || x.type === 'allure_semi' || x.type === 'allure_marathon')) {
        const total = s.etapes.reduce((t, e) => {
          const b = /^(\d+) × (\d+) min.*récupération (\d+) min/.exec(e);
          return t + (b ? Number(b[1]) * Number(b[2]) + (Number(b[1]) - 1) * Number(b[3]) : min(e));
        }, 0);
        expect(total, `${nom}, ${s.id} : ${s.etapes.join(' | ')}`).toBe(s.dureeMin);
      }
    });
  });
  test('le relief dessiné suit la séance : même durée, une colline par effort', () => {
    pourTous((plan, _p, nom) => {
      for (const s of plan.flatMap((x) => x.seances).filter((x) => !estJourJ(x.type))) {
        const m = relief(s);
        const total = m.reduce((t, x) => t + x.min, 0);
        // À la nage, la durée comprend aussi l'installation et les pauses.
        expect(Math.abs(total - s.dureeMin), `${nom}, ${s.id} : ${total} pour ${s.dureeMin}, ${s.etapes.join(' | ')}`).toBeLessThanOrEqual(s.sport === 'natation' ? 13 : 1);
      }
    });
    const efforts = (n: number, cle: string) => relief(defaut[n - 1]!.seances.find((s) => s.cle === cle)!).filter((x) => x.effort >= 2).length;
    expect([efforts(1, 'qualite'), efforts(2, 'qualite'), efforts(5, 'longue'), efforts(1, 'longue')]).toEqual([2, 10, 2, 0]);
  });
});
