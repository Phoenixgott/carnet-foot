import { CONFIG } from '../config';
import { SEMAINE_HALF, SEMAINE_MARATHON } from './calendrier';
import { allureClaire, dureeClaire, titreClair } from './clair';
import { ajouterJours } from './dates';
import { detailSeance, estJourJ } from './seances';
import type { Creneau, Semaine, Suivi } from './types';

/** actif : null tant que l'athlète n'a pas répondu. heure : « 17:30 », ou null pour suivre le créneau préféré. */
export interface ReglageRappels { actif: boolean | null; heure: string | null }

export interface Rappel {
  /** Stable d'un calcul à l'autre : semaine x 10 + jour, 8 pour la veille de course, 9 pour le bilan. */
  id: number;
  /** Heure locale du téléphone, « 2027-01-12T17:30 ». */
  quand: string;
  titre: string;
  texte: string;
}

const HEURES: Record<Creneau, string> = { matin: '07:00', midi: '11:30', soir: '17:30' };
export const heureDesRappels = (r: ReglageRappels, creneau: Creneau): string => r.heure ?? HEURES[creneau];

/** Rappels à programmer sur le téléphone, dans l'ordre. Aucun pour une séance déjà notée ni pour le jour d'une course. */
export function rappelsAProgrammer(plan: Semaine[], suivi: Suivi, heure: string, maintenant: string): Rappel[] {
  const fin = ajouterJours(maintenant.slice(0, 10), CONFIG.rappelsJours);
  const liste: Rappel[] = [];
  for (const s of plan) {
    const parJour = new Map<number, typeof s.seances>();
    for (const x of s.seances) {
      if (estJourJ(x.type)) {
        liste.push({
          id: s.numero * 10 + 8, quand: `${ajouterJours(x.date, -1)}T18:00`,
          titre: `Demain : ${titreClair(x)}`, texte: 'Prépare ta tenue, ton dossard et ton petit déjeuner. Couche-toi tôt.',
        });
      } else if (!suivi[x.id]) parJour.set(x.jour, [...(parJour.get(x.jour) ?? []), x]);
    }
    for (const [jour, seances] of parJour) {
      liste.push({
        id: s.numero * 10 + jour, quand: `${ajouterJours(s.debut, jour)}T${heure}`,
        titre: `Aujourd'hui : ${seances.map((x) => titreClair(x).toLowerCase()).join(' et ')}`,
        texte: seances.map((x) => allureClaire(detailSeance(x)).replace(/\d+h\d\d/g, dureeClaire)).join(' ; '),
      });
    }
    if (s.numero !== SEMAINE_MARATHON && s.numero !== SEMAINE_HALF) {
      liste.push({
        id: s.numero * 10 + 9, quand: `${s.fin}T19:00`,
        titre: 'Ta semaine est finie', texte: 'Dis-moi ce que tu as fait, puis regarde la semaine prochaine.',
      });
    }
  }
  return liste.filter((r) => r.quand > maintenant && r.quand.slice(0, 10) <= fin).sort((a, b) => (a.quand < b.quand ? -1 : 1));
}
