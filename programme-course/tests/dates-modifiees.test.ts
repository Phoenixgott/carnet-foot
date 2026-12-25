import { expect, test, vi } from 'vitest';

// Autres dates que celles de Rome et du Der : le moteur doit s'adapter seul (voir README).
vi.mock('../src/config', async (original) => {
  const m = await original<typeof import('../src/config')>();
  return { ...m, CONFIG: { ...m.CONFIG, debut: '2026-12-21', half: { ...m.CONFIG.half, date: '2027-07-04' } } };
});

test('12 semaines avant le marathon et half un dimanche : le plan reste cohérent', async () => {
  const { genererPlan, volumeSemaine } = await import('../src/moteur/plan');
  const { SEMAINE_MARATHON, NB_C } = await import('../src/moteur/calendrier');
  const { contexte, profil } = await import('./outils');
  expect([SEMAINE_MARATHON, NB_C]).toEqual([12, 14]);
  const plan = genererPlan(contexte(profil(), { aujourdhui: '2026-12-01' }));
  expect(plan.flatMap((s) => s.seances).filter((s) => s.type === 'marathon' || s.type === 'half').map((s) => s.date)).toEqual(['2027-03-14', '2027-07-04']);
  expect(plan.filter((s) => s.type === 'allegee').map((s) => `${s.phase}${s.numPhase}`)).toEqual(['A4', 'A8', 'C4', 'C8', 'C12']);
  for (const phase of ['A', 'C'] as const) {
    const s = plan.filter((x) => x.phase === phase);
    s.forEach((x, i) => { if (i) expect(volumeSemaine(x)).toBeLessThanOrEqual(Math.max(...s.slice(Math.max(0, i - 3), i).map(volumeSemaine)) * (phase === 'A' ? 1.1 : 1.15) + 1e-6); });
  }
  expect(Math.max(...plan.flatMap((s) => s.seances).filter((s) => s.type === 'brick').map((s) => s.kmVelo))).toBeGreaterThanOrEqual(75);
});
