/** Appels envoyés à Android, avec un faux téléphone. */
import { beforeEach, expect, test, vi } from 'vitest';

const tel = vi.hoisted(() => ({
  natif: true, droit: 'granted', exact: 'granted',
  attente: new Map<number, { id: number; schedule?: { at: Date }; isExactNotification?: boolean }>(),
  demandes: 0,
}));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => tel.natif } }));
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: async () => ({ display: tel.droit }),
    requestPermissions: async () => { tel.demandes++; tel.droit = 'granted'; return { display: 'granted' }; },
    checkExactNotificationSetting: async () => ({ exact_alarm: tel.exact }),
    createChannel: async () => undefined,
    getPending: async () => ({ notifications: [...tel.attente.values()] }),
    cancel: async (o: { notifications: { id: number }[] }) => { for (const { id } of o.notifications) tel.attente.delete(id); },
    schedule: async (o: { notifications: { id: number }[] }) => { for (const n of o.notifications) tel.attente.set(n.id, n); },
  },
}));
import { autorisation, demander, essayer, synchroniser } from '../src/rappels';

const r = (id: number, quand = '2027-01-12T17:30') => ({ id, quand, titre: 'Footing', texte: '8 km' });
beforeEach(() => { tel.natif = true; tel.droit = 'granted'; tel.exact = 'granted'; tel.attente.clear(); tel.demandes = 0; });

test('les nouveaux rappels remplacent les anciens, à l\'heure locale du téléphone', async () => {
  await synchroniser([r(11), r(13)]);
  await synchroniser([r(13), r(16)]);
  expect([...tel.attente.keys()]).toEqual([13, 16]);
  const at = tel.attente.get(13)!.schedule!.at;
  expect([at.getHours(), at.getMinutes(), at.getDate()]).toEqual([17, 30, 12]);
});
test('appels rapprochés : le dernier gagne ; liste vide : tout est annulé', async () => {
  void synchroniser([r(11)]); void synchroniser([r(12)]);
  await synchroniser([r(13)]);
  expect([...tel.attente.keys()]).toEqual([13]);
  await synchroniser([]);
  expect(tel.attente.size).toBe(0);
});
test('sans autorisation ou dans un navigateur, rien n\'est programmé ni demandé', async () => {
  tel.droit = 'denied'; await synchroniser([r(11)]);
  tel.droit = 'prompt'; await synchroniser([r(11)]);
  tel.natif = false; await synchroniser([r(11)]);
  expect(await autorisation()).toBe('indisponible');
  expect(await essayer()).toBe(false);
  expect(tel.attente.size).toBe(0);
  expect(tel.demandes).toBe(0);
});
test('la demande n\'a lieu qu\'une fois, quand Android ne sait pas encore', async () => {
  tel.droit = 'prompt';
  expect(await demander()).toBe('oui');
  expect(await demander()).toBe('oui');
  expect(tel.demandes).toBe(1);
});
test('alarme exacte seulement si Android l\'autorise ; l\'essai ne disparaît pas à la mise à jour des rappels', async () => {
  tel.exact = 'denied'; await synchroniser([r(11)]);
  expect(tel.attente.get(11)!.isExactNotification).toBe(false);
  tel.exact = 'granted';
  expect(await essayer()).toBe(true);
  await synchroniser([r(11)]);
  expect(tel.attente.get(11)!.isExactNotification).toBe(true);
  expect(tel.attente.size).toBe(2);
});
