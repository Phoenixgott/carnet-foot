import { AJUSTEMENT_NEUTRE } from './plan';
import { courseDeLaSemaine } from './calendrier';
import { interdit } from './placement';
import { estJourJ } from './seances';
import type { Ajustement, Cle, Motif, Phase, Semaine, TypeSeance, Version } from './types';

export const MOTIFS: Record<Motif, string> = {
  temps: 'Manque de temps', fatigue: 'Fatigue', douleur: 'Gêne ou douleur', autre: 'Autre',
};

export interface PropositionVersion { version: Version; titre: string; description: string; ajustement: Ajustement }

/** Versions de remplacement proposées après un refus. La première est la recommandée. */
export function versionsApresRefus(motif: Motif, actuel: Ajustement | undefined, semaine: Semaine): PropositionVersion[] {
  const a = actuel ?? AJUSTEMENT_NEUTRE;
  const nb = semaine.seances.filter((s) => !estJourJ(s.type)).length;
  const reduire = (part: number) => Math.max(0.4, Math.round(a.facteur * part * 100) / 100);
  const base: Ajustement = { ...a, jours: {}, types: { ...a.types } };
  const nbTotal = semaine.seances.length;

  const allegee: PropositionVersion = motif === 'temps' || motif === 'autre'
    ? {
      version: 'allegee', titre: 'Plus légère',
      description: nb > 2 ? 'Une séance en moins et 15 % de volume en moins. Les séances clés restent.' : '15 % de volume en moins.',
      ajustement: { ...base, version: 'allegee', facteur: reduire(0.85), nbSeances: nb > 2 ? nbTotal - 1 : nbTotal },
    }
    : {
      version: 'allegee', titre: motif === 'douleur' ? 'Très allégée' : 'Plus légère',
      description: motif === 'douleur'
        ? '40 % de volume en moins, aucune intensité, et pas de hausse la semaine suivante.'
        : '30 % de volume en moins, aucune intensité, et pas de hausse la semaine suivante.',
      ajustement: { ...base, version: 'allegee', facteur: reduire(motif === 'douleur' ? 0.6 : 0.7), sansIntensite: true, gel: true },
    };

  if (motif === 'douleur') {
    return [{
      version: 'sans_impact', titre: 'Sans course à pied',
      description: 'Les courses deviennent du vélo, de la natation ou du renforcement, plus court et sans intensité.',
      ajustement: { ...base, types: {}, version: 'sans_impact', facteur: reduire(0.7), sansIntensite: true, gel: true },
    }, allegee];
  }
  const decalee: PropositionVersion = {
    version: 'decalee', titre: 'Décalée en fin de semaine',
    description: motif === 'fatigue'
      ? 'Trois jours de repos d\'abord, puis les séances, sans intensité.'
      : 'Rien lundi ni mardi : les séances passent en fin de semaine.',
    ajustement: {
      ...base, version: 'decalee',
      joursBloques: [...new Set([...a.joursBloques, 0, 1, ...(motif === 'fatigue' ? [2] : [])])],
      sansIntensite: a.sansIntensite || motif === 'fatigue', gel: a.gel || motif === 'fatigue',
    },
  };
  return courseDeLaSemaine(semaine.numero) ? [allegee] : [allegee, decalee];
}

export type Resultat = { ok: true; ajustement: Ajustement } | { ok: false; raison: string };

/** Déplace une séance ; si le jour est déjà pris, les deux séances échangent leur place. */
export function deplacer(a: Ajustement, semaine: Semaine, cle: Cle, jour: number): Resultat {
  const s = semaine.seances.find((x) => x.cle === cle);
  if (!s) return { ok: false, raison: 'Séance introuvable.' };
  if (estJourJ(s.type)) return { ok: false, raison: 'La date de la course est fixe.' };
  const course = courseDeLaSemaine(semaine.numero)?.jour ?? null;
  const non = interdit(s.type, jour, course);
  if (non) return { ok: false, raison: non };
  const occupant = semaine.seances.find((x) => x.jour === jour && x.cle !== cle);
  if (occupant) {
    const non2 = interdit(occupant.type, s.jour, course);
    if (non2) return { ok: false, raison: non2 };
  }
  // On fige tous les jours actuels : seule la séance choisie bouge.
  const jours: Ajustement['jours'] = {};
  for (const x of semaine.seances) if (!estJourJ(x.type)) jours[x.cle] = x.jour;
  jours[cle] = jour;
  if (occupant) jours[occupant.cle] = s.jour;
  return { ok: true, ajustement: { ...a, jours } };
}

export function retirerJour(a: Ajustement, jour: number): Ajustement {
  const jours = Object.fromEntries(Object.entries(a.jours).filter(([, j]) => j !== jour)) as Ajustement['jours'];
  return { ...a, joursBloques: [...new Set([...a.joursBloques, jour])], jours };
}
export const remettreJour = (a: Ajustement, jour: number): Ajustement => ({ ...a, joursBloques: a.joursBloques.filter((j) => j !== jour) });

export const changerNombre = (a: Ajustement, nb: number): Ajustement => ({ ...a, nbSeances: nb, jours: {}, retirees: [] });

export function changerType(a: Ajustement, semaine: Semaine, cle: Cle, type: TypeSeance): Resultat {
  const s = semaine.seances.find((x) => x.cle === cle);
  if (!s || estJourJ(s.type)) return { ok: false, raison: 'La course ne peut pas être remplacée.' };
  const non = interdit(type, s.jour, courseDeLaSemaine(semaine.numero)?.jour ?? null);
  if (non) return { ok: false, raison: non };
  const jours: Ajustement['jours'] = {};
  for (const x of semaine.seances) if (!estJourJ(x.type)) jours[x.cle] = x.jour;
  return { ok: true, ajustement: { ...a, jours, types: { ...a.types, [cle]: type } } };
}

export const retirerSeance = (a: Ajustement, cle: Cle): Ajustement => ({ ...a, retirees: [...new Set([...a.retirees, cle])] });

/** Types proposés en remplacement, selon la phase et la place de la séance. */
export function typesPossibles(phase: Phase, cle: Cle, actuel: TypeSeance): TypeSeance[] {
  if (phase === 'B') return (['footing', 'natation', 'velo_facile', 'mobilite'] as TypeSeance[]).filter((t) => t !== actuel);
  const t: TypeSeance[] = phase === 'A'
    ? ['footing', 'fractionne', 'allure_semi', 'allure_marathon', 'natation', 'velo_facile', 'mobilite']
    : ['footing', 'natation', 'natation_series', 'eau_libre', 'velo_facile', 'velo_intensite', 'mobilite'];
  if (cle === 'longue') t.unshift('longue');
  if (cle === 'velo_long') t.unshift('velo_long', 'brick');
  return t.filter((x) => x !== actuel);
}
