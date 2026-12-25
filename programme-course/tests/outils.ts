import type { Contexte } from '../src/moteur/plan';
import type { Profil } from '../src/moteur/types';

export const profil = (p: Partial<Profil> = {}): Profil => ({
  prenom: 'Test', sortiesParSemaine: 3, allureHabituelle: 400, longueRecenteKm: 14, volumeHebdoKm: 30,
  reference: { distance: '10k', secondes: 53 * 60 },
  natation: { continu: 100, piscine: true, desJanvier: true },
  velo: { heures: 1, materiel: 'route' }, joursIndisponibles: [], creneau: 'soir', ...p,
});

export const contexte = (p: Profil, c: Partial<Contexte> = {}): Contexte => ({
  profil: p, objectifMin: 255, seances: { A: 4, C: 5 }, ajustements: {}, verrouillees: {}, suivi: {},
  aujourdhui: '2026-12-25', ...c,
});
