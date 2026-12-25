/** Le « relief » d'une séance : la suite des moments, du plus calme au plus vif. C'est lui qui est dessiné sur la fiche. */
import { estJourJ } from './seances';
import type { Seance, TypeSeance } from './types';

/** Effort : 0 repos, 1 tranquille, 2 rythme du marathon ou du triathlon, 3 bon rythme, 4 vite. */
export interface Moment { min: number; effort: 0 | 1 | 2 | 3 | 4 }

const FORT: Partial<Record<TypeSeance, Moment['effort']>> = {
  fractionne: 4, allure_semi: 3, allure_marathon: 2, longue: 2, footing: 2, natation_series: 3, velo_intensite: 3, velo_long: 2, brick: 2,
};

/** « 1h40 », « 25 min », « 2:45 » ou « 20 s » en minutes. */
export function enMinutes(t: string): number {
  const h = /^(\d+)h(\d\d)$/.exec(t); if (h) return Number(h[1]) * 60 + Number(h[2]);
  const c = /^(\d+):(\d\d)$/.exec(t); if (c) return Number(c[1]) + Number(c[2]) / 60;
  const s = /^(\d+) s$/.exec(t); if (s) return Number(s[1]) / 60;
  return Number(/^(\d+)/.exec(t)?.[1] ?? 0);
}
const D = '(\\d+h\\d\\d|\\d+ min|\\d+ s|\\d+:\\d\\d)';
const re = (t: string) => new RegExp(t.replaceAll('{D}', D));
const R = {
  accelerations: re('(\\d+) × {D} à .*, {D} à .* entre chaque'),
  blocs: re('^(\\d+) × {D} à .*?(?:, récupération {D}|, {D} à .* entre les blocs)'),
  longueurs: re('(\\d+) × [\\d ]+ m à .* \\({D} chacun\\), {D} de repos'),
  nage: re('\\({D}\\)$'),
  course: re('^Course : {D}'),
  simple: re('^{D} à '),
};

export function relief(s: Pick<Seance, 'type' | 'etapes'>): Moment[] {
  if (estJourJ(s.type)) return [];
  const fort = FORT[s.type] ?? 1;
  const n = s.etapes.length;
  return s.etapes.flatMap((brut, i): Moment[] => {
    const e = brut.replace(/[\u202f\u00a0]/g, ' ');
    const repeter = (nb: string, min: string, repos: string, effort: Moment['effort'], creux: Moment['effort']) =>
      Array.from({ length: Number(nb) }, (_, k): Moment[] => [{ min: enMinutes(min), effort }, ...(k < Number(nb) - 1 ? [{ min: enMinutes(repos), effort: creux }] : [])]).flat();
    let m = R.accelerations.exec(e); if (m) return [...repeter(m[1]!, m[2]!, m[3]!, 4, 1), { min: enMinutes(m[3]!), effort: 1 }];
    m = R.blocs.exec(e); if (m) return repeter(m[1]!, m[2]!, m[3] ?? m[4]!, fort, 1);
    m = R.longueurs.exec(e); if (m) return repeter(m[1]!, m[2]!, m[3]!, s.type === 'natation_series' ? 3 : 1, 0);
    m = R.nage.exec(e); if (m) return [{ min: enMinutes(m[1]!), effort: e.includes('sans t\'arrêter') ? 2 : 1 }];
    m = R.course.exec(e); if (m) return [{ min: enMinutes(m[1]!), effort: 2 }];
    m = R.simple.exec(e); if (m) return [{ min: enMinutes(m[1]!), effort: i === 1 && n >= 3 ? fort : 1 }];
    return [];
  });
}
