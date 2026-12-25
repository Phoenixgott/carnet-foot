import { describe, expect, test } from 'vitest';
import { CONFIG } from '../src/config';
import { NB_C, SEMAINES, SEMAINE_HALF, SEMAINE_MARATHON, SEMAINE_RECUP } from '../src/moteur/calendrier';
import { ecartJours, formatDate, jourSemaine } from '../src/moteur/dates';
import { continuNatation } from '../src/moteur/natation';
import { genererPlan, volumeSemaine } from '../src/moteur/plan';
import { estExigeante, estIntense, estJourJ } from '../src/moteur/seances';
import type { NiveauNatation, Profil, Semaine } from '../src/moteur/types';
import { contexte, profil } from './outils';

/** Grille de profils : du débutant au coureur régulier, avec des contraintes variées. */
const PROFILS: [string, Profil, { A: number; C: number }][] = [];
for (const volumeHebdoKm of [12, 20, 30, 45, 60]) {
  for (const allureHabituelle of [330, 400, 480]) {
    for (const continu of [25, 500, 1000] as NiveauNatation[]) {
      for (const joursIndisponibles of [[], [0, 4], [1, 6]]) {
        for (const nb of [{ A: 4, C: 5 }, { A: 3, C: 4 }, { A: 5, C: 3 }]) {
          PROFILS.push([
            `${volumeHebdoKm} km, ${allureHabituelle} s/km, nage ${continu}, sans ${joursIndisponibles}, ${nb.A}/${nb.C}`,
            profil({
              volumeHebdoKm, allureHabituelle, joursIndisponibles, reference: null, longueRecenteKm: Math.round(volumeHebdoKm * 0.45),
              natation: { continu, piscine: continu !== 25, desJanvier: continu !== 500 },
              velo: { heures: volumeHebdoKm > 30 ? 3 : 0, materiel: 'route' },
            }), nb,
          ]);
        }
      }
    }
  }
}
const PLANS = PROFILS.map(([nom, p, seances]) => ({ nom, p, plan: genererPlan(contexte(p, { seances })) }));
const pourTous = (f: (plan: Semaine[], p: Profil, nom: string) => void) => { for (const x of PLANS) f(x.plan, x.p, x.nom); };
const defaut = genererPlan(contexte(profil()));

describe('calendrier', () => {
  test('9 semaines jusqu\'au marathon, 14 de plus jusqu\'au half', () => {
    expect(SEMAINE_MARATHON).toBe(9);
    expect(SEMAINE_HALF - SEMAINE_MARATHON).toBe(14);
    expect(NB_C).toBe(13);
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
  test('phases : récupération du 15 au 21 mars, half à partir du 22 mars', () => {
    expect([defaut[9]!.debut, defaut[9]!.fin, defaut[9]!.phase]).toEqual(['2027-03-15', '2027-03-21', 'B']);
    expect([defaut[10]!.debut, defaut[10]!.phase]).toEqual(['2027-03-22', 'C']);
  });
  test('décharge toutes les 4 semaines : jamais plus de 3 semaines de charge d\'affilée', () => {
    let suite = 0;
    for (const s of SEMAINES) { suite = s.type === 'charge' ? suite + 1 : 0; expect(suite).toBeLessThanOrEqual(3); }
    expect(SEMAINES.filter((s) => s.type === 'allegee').map((s) => s.numero)).toEqual([4, 14, 18]);
  });
});

describe(`règles de charge (${PROFILS.length} profils)`, () => {
  test('hausse de 10 % au maximum par rapport à la plus grosse des 3 semaines précédentes', () => {
    pourTous((plan, p, nom) => {
      expect(volumeSemaine(plan[0]!), nom).toBeLessThanOrEqual(p.volumeHebdoKm);
      for (const phase of ['A', 'C'] as const) {
        const s = plan.filter((x) => x.phase === phase);
        s.forEach((x, i) => {
          if (i === 0) return;
          const max = Math.max(...s.slice(Math.max(0, i - 3), i).map(volumeSemaine));
          expect(volumeSemaine(x), `${nom}, semaine ${x.numero}`).toBeLessThanOrEqual(max * 1.1 + 1e-6);
        });
      }
    });
  });
  test('la phase half démarre sous le pic de la phase marathon', () => {
    pourTous((plan, _p, nom) => {
      expect(plan[10]!.minutes, nom).toBeLessThanOrEqual(Math.max(...plan.slice(0, 9).map((s) => s.minutes)));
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
  test('affûtage : volume divisé par deux au moins', () => {
    pourTous((plan, _p, nom) => {
      for (const n of [8, 9]) expect(plan[n - 1]!.kmCourse, `${nom}, S${n}`).toBeLessThanOrEqual(plan[6]!.kmCourse / 2);
      for (const n of [22, 23]) expect(plan[n - 1]!.minutes, `${nom}, S${n}`).toBeLessThanOrEqual(Math.max(...plan.slice(18, 21).map((s) => s.minutes)) / 2);
    });
  });
  test('sortie longue marathon : 30 km au plus, et 28 à 30 km si la base le permet', () => {
    pourTous((plan, _p, nom) => {
      for (const s of plan.slice(0, 9).flatMap((x) => x.seances)) if (s.type === 'longue') expect(s.kmCourse, nom).toBeLessThanOrEqual(30);
    });
    const pic = Math.max(...defaut.slice(0, 9).flatMap((s) => s.seances).filter((s) => s.type === 'longue').map((s) => s.kmCourse));
    expect(pic).toBeGreaterThanOrEqual(28);
  });
  test('aucune durée ni distance absurde', () => {
    pourTous((plan, _p, nom) => {
      const mauvaises = plan.flatMap((x) => x.seances).filter((s) =>
        s.dureeMin < 10 || !Number.isFinite(s.kmCourse + s.kmVelo + s.mNatation) || (!estJourJ(s.type) && s.dureeMin > 240));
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
  test('phase marathon : 3 courses et 1 natation, fractionné en 2, 4 et 6', () => {
    for (let n = 1; n <= 8; n++) {
      expect(defaut[n - 1]!.seances.filter((s) => s.sport === 'course')).toHaveLength(3);
      expect(types(n)).toContain('natation');
    }
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => types(n).includes('fractionne'))).toEqual([2, 4, 6]);
  });
  test('allure marathon chaque semaine de la 4e à la 8e, jamais avant', () => {
    const a = (n: number) => defaut[n - 1]!.seances.some((s) => s.type === 'allure_marathon' || (s.type === 'longue' && s.etapes.some((e) => e.includes('6:03/km'))));
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(a)).toEqual([false, false, false, true, true, true, true, true]);
  });
  test('récupération : deux séances faciles, sans allure cible', () => {
    expect(defaut[9]!.seances).toHaveLength(2);
    for (const s of defaut[9]!.seances) { expect(s.intensite).toBe('facile'); expect(s.allure).toBeNull(); }
  });
  test('phase half : 5 séances, soit 1 natation, 2 vélos et 2 courses', () => {
    for (let n = 11; n <= 22; n++) {
      const s = defaut[n - 1]!.seances;
      expect(s).toHaveLength(5);
      expect(s.filter((x) => x.sport === 'natation')).toHaveLength(1);
      expect(s.filter((x) => x.sport === 'velo' || x.sport === 'brick')).toHaveLength(2);
      expect(s.filter((x) => x.sport === 'course')).toHaveLength(2);
    }
  });
  test('enchaînement chaque semaine à partir de la 8e, intensité vélo de la 6e à la 9e', () => {
    const C = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    expect(C.filter((i) => types(i + 10).includes('brick'))).toEqual([8, 9, 10, 11, 12]);
    expect(C.filter((i) => types(i + 10).includes('velo_intensite'))).toEqual([6, 7, 8, 9]);
  });
  test('vélo jusqu\'à 90 km en semaine 10, course longue entre 18 et 21 km', () => {
    expect(defaut[19]!.seances.find((s) => s.type === 'brick')!.kmVelo).toBe(90);
    const pic = Math.max(...defaut.slice(10).flatMap((s) => s.seances).filter((s) => s.type === 'longue').map((s) => s.kmCourse));
    expect(pic).toBeGreaterThanOrEqual(18);
    expect(pic).toBeLessThanOrEqual(21);
  });
  test('natation : 1,9 km d\'une traite mi-mai pour tous les niveaux, progression sans recul', () => {
    for (const continu of [25, 100, 500, 1000] as NiveauNatation[]) {
      const p = profil({ natation: { continu, piscine: true, desJanvier: true } });
      const suite = SEMAINES.filter((s) => s.numero <= 18 && s.numero !== 9 && s.numero !== SEMAINE_RECUP).map((s) => continuNatation(s.numero, p));
      expect(suite.at(-1)).toBe(1900);
      suite.slice(1).forEach((m, k) => expect(m).toBeGreaterThanOrEqual(suite[k]!));
    }
    expect(SEMAINES[17]!.debut).toBe('2027-05-10');
    expect(types(19)).toContain('eau_libre');
  });
});
