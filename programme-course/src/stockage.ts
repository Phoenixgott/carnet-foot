import { Preferences } from '@capacitor/preferences';
import { ETAT_INITIAL, type Etat, lireSauvegarde } from './etat';

const CLE = 'plan-course-etat';
const CLE_ILLISIBLE = 'plan-course-etat-illisible';

export async function charger(): Promise<Etat> {
  const { value } = await Preferences.get({ key: CLE });
  if (!value) return ETAT_INITIAL;
  const e = lireSauvegarde(value);
  if (e) return e;
  // Jamais d'écrasement silencieux : on garde une copie des données illisibles.
  await Preferences.set({ key: CLE_ILLISIBLE, value });
  return ETAT_INITIAL;
}

let file: Promise<unknown> = Promise.resolve();
/** Écritures en file : la dernière demandée est toujours la dernière écrite. */
export function enregistrer(e: Etat): void {
  file = file.then(() => Preferences.set({ key: CLE, value: JSON.stringify(e) })).catch(() => undefined);
}
