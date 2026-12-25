/** Lien avec les notifications du téléphone. Le contenu et les heures viennent de moteur/rappels.ts. */
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Rappel } from './moteur/rappels';

export type Autorisation = 'oui' | 'non' | 'a_demander' | 'indisponible';

const CANAL = 'seances';
const ID_ESSAI = 9999;

const lire = (x: string): Autorisation => (x === 'granted' ? 'oui' : x === 'denied' ? 'non' : 'a_demander');

export async function autorisation(): Promise<Autorisation> {
  if (!Capacitor.isNativePlatform()) return 'indisponible';
  try { return lire((await LocalNotifications.checkPermissions()).display); } catch { return 'indisponible'; }
}

/** Demande l'autorisation à Android si besoin. */
export async function demander(): Promise<Autorisation> {
  const a = await autorisation();
  if (a !== 'a_demander') return a;
  try { return lire((await LocalNotifications.requestPermissions()).display); } catch { return 'indisponible'; }
}

const programmer = async (liste: { id: number; titre: string; texte: string; at: Date }[]): Promise<void> => {
  await LocalNotifications.createChannel({ id: CANAL, name: 'Séances', description: 'Rappels des séances et bilan de la semaine', importance: 4 });
  // À l'heure exacte quand Android le permet, sinon à quelques minutes près. Ne jamais ouvrir les réglages d'Android à l'improviste.
  const exact = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
  await LocalNotifications.schedule({
    notifications: liste.map((r) => ({
      id: r.id, title: r.titre, body: r.texte, channelId: CANAL, isExactNotification: exact, schedule: { at: r.at, allowWhileIdle: true },
    })),
  });
};

let file: Promise<unknown> = Promise.resolve();

/** Remplace tous les rappels en attente. En file : le dernier appel gagne. Liste vide = tout annuler. */
export function synchroniser(liste: Rappel[]): Promise<unknown> {
  file = file.then(async () => {
    if (await autorisation() !== 'oui') return;
    const { notifications } = await LocalNotifications.getPending();
    const anciens = notifications.filter((n) => n.id !== ID_ESSAI).map(({ id }) => ({ id }));
    if (anciens.length) await LocalNotifications.cancel({ notifications: anciens });
    if (liste.length) await programmer(liste.map((r) => ({ ...r, at: new Date(r.quand) })));
  }).catch(() => undefined);
  return file;
}

/** Rappel d'essai, quelques secondes plus tard : le temps de quitter l'app. */
export async function essayer(): Promise<boolean> {
  if (await demander() !== 'oui') return false;
  try {
    await programmer([{ id: ID_ESSAI, titre: 'Rappel d\'essai', texte: 'Les rappels fonctionnent sur ton téléphone.', at: new Date(Date.now() + 10_000) }]);
    return true;
  } catch { return false; }
}
