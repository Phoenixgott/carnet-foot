/**
 * Parcours complet dans un vrai navigateur (Playwright), sur dist/ servi localement.
 * Usage : npm run build && node scripts/parcours.mjs [dossier de captures]
 */
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const racine = new URL('../dist/', import.meta.url).pathname;
const sortie = process.argv[2];
if (sortie) mkdirSync(sortie, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const serveur = createServer((q, r) => {
  const f = join(racine, q.url === '/' ? 'index.html' : q.url.split('?')[0]);
  if (!existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f));
});
await new Promise((ok) => serveur.listen(0, ok));
const url = `http://localhost:${serveur.address().port}/`;
const nav = await chromium.launch();
const erreurs = [];

async function ouvrir(date, { sombre = false, largeur = 360, etat = null, intro = false } = {}) {
  const c = await nav.newContext({ viewport: { width: largeur, height: 780 }, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', reducedMotion: intro ? 'no-preference' : 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
  c.setDefaultTimeout(5000);
  const p = await c.newPage();
  p.on('pageerror', (e) => erreurs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  if (!intro) await p.clock.setFixedTime(new Date(`${date}T10:00:00`));
  if (etat) await p.addInitScript((e) => { if (!localStorage.getItem('CapacitorStorage.plan-course-etat')) localStorage.setItem('CapacitorStorage.plan-course-etat', e); }, etat);
  await p.goto(url);
  return p;
}
const lireEtat = (p) => p.evaluate(() => localStorage.getItem('CapacitorStorage.plan-course-etat'));
const photo = async (p, nom, full = true) => {
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth ? null
    : [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).map((e) => `${e.tagName}.${e.className} ${e.textContent.slice(0, 30)}`).slice(-3).join(' | '));
  assert.equal(large, null, `débordement horizontal : ${nom}`);
  if (sortie) await p.screenshot({ path: join(sortie, `${nom}.png`), fullPage: full });
};
const b = (p, nom, exact = true) => p.getByRole('button', { name: nom, exact });

try {
  // 1. Intro (animée), puis « Passer », et jamais rejouée
  let p = await ouvrir('2026-12-25', { intro: true });
  for (const [i, ms] of [[1, 1500], [2, 2600], [3, 3600]]) { await p.waitForTimeout(ms); await photo(p, `intro-${i}`, false); }
  await b(p, 'Commencer').click();
  await p.getByRole('heading', { name: 'Salut Christophe !' }).waitFor();
  await p.reload();
  await p.getByRole('heading', { name: 'Salut Christophe !' }).waitFor();
  await p.context().close();

  // 2. Onboarding : erreurs, saisie, faisabilité
  p = await ouvrir('2026-12-25');
  await b(p, 'Passer').click();
  await b(p, 'Continuer').click();
  assert.equal(await p.locator('small.erreur').count(), 3);
  await p.getByLabel('Allure habituelle').fill('6:40');
  await p.getByLabel('Plus longue sortie').fill('14');
  await p.getByLabel('Temps sur 10 km').fill('55:30');
  await photo(p, 'onboarding-1');
  await b(p, 'Continuer').click();
  await p.getByLabel('Allure en natation').fill('9:00');
  await b(p, 'Tester mon objectif').click();
  assert.equal(await p.locator('small.erreur').count(), 1);
  await p.getByLabel('Allure en natation').fill('2:40');
  await photo(p, 'onboarding-2');
  await b(p, 'Tester mon objectif').click();
  await p.getByRole('heading', { name: '4h15 est ambitieux' }).waitFor();
  await photo(p, 'onboarding-3');
  await p.getByRole('radio', { name: /^4h15/ }).click();
  await b(p, 'Créer mon plan').click();
  await p.getByRole('heading', { name: 'Salut Christophe' }).waitFor();
  await p.getByText('J-79').waitFor();
  await photo(p, 'jour-avant-depart');

  // 3. Valider la semaine 1, refuser puis modifier la 2
  await b(p, 'Voir la proposition').click();
  await photo(p, 'semaine-proposee');
  await b(p, 'Valider').click();
  await b(p, 'Semaines').click();
  await p.getByRole('button', { name: /^2.*À valider/ }).click();
  await b(p, 'Refuser').click();
  await p.getByRole('radio', { name: 'Autre' }).click();
  await p.getByLabel('Ta raison').fill('déplacement professionnel');
  await photo(p, 'refus', false);
  await p.getByRole('radio', { name: 'Gêne ou douleur' }).click();
  await p.getByText('avis médical').waitFor();
  await p.getByRole('radio', { name: 'Fatigue' }).click();
  await b(p, 'Choisir cette version').first().click();
  await b(p, 'Modifier').click();
  await p.getByRole('radio', { name: '5' }).click();
  assert.equal(await p.locator('.seances .ligne').count(), 5);
  await b(p, 'dim').click();
  assert.equal(await p.locator('.seances .ligne', { hasText: 'dim.' }).count(), 0);
  await photo(p, 'modifier');
  await p.locator('.seances .ligne').first().click();
  await photo(p, 'modifier-seance', false);
  await p.locator('dialog').getByRole('button', { name: 'Renfo', exact: false }).or(p.locator('dialog').getByRole('button', { name: 'Mobilité et renforcement' })).first().click();
  await b(p, 'Fermer').click();
  await b(p, 'Terminer les modifications').click();
  await b(p, 'Valider').click();
  await photo(p, 'jour-valide');
  const etat = await lireEtat(p);
  await p.context().close();

  // 4. En cours de programme : séance du jour, note, progrès
  p = await ouvrir('2027-01-12', { etat });
  await photo(p, 'jour-seance');
  await b(p, 'Fait').click();
  const f = p.locator('dialog');
  await f.getByRole('button', { name: '6', exact: true }).click();
  await f.getByLabel('Distance réelle').fill('8');
  await f.getByLabel('Durée réelle').fill('52');
  await f.getByText('6:30/km').waitFor();
  await photo(p, 'noter', false);
  await f.getByRole('button', { name: 'Fait', exact: true }).click();
  await p.getByText('Faite, ressenti 6/10').waitFor();
  await b(p, 'Progrès').click();
  await p.locator('.courbe svg').click({ position: { x: 150, y: 90 } });
  await photo(p, 'progres');
  await b(p, 'Outils').click();
  await p.getByText('2:40/100 m').waitFor();
  assert.doesNotMatch(await p.locator('body').innerText(), /bpm|cardia/i);
  await photo(p, 'outils');
  await b(p, 'Copier ma sauvegarde').click();
  const copie = await p.getByLabel('Sauvegarde', { exact: true }).inputValue();
  await p.getByText('Restaurer une sauvegarde').click();
  await p.getByLabel('Colle ta sauvegarde').fill('abc');
  await p.getByText('pas une sauvegarde complète').waitFor();
  await p.getByLabel('Colle ta sauvegarde').fill(copie);
  await p.getByText('Sauvegarde valide : 2 semaines validées, 1 séances notées').waitFor();
  // Rouvrir la semaine en cours : la séance notée reste
  await b(p, 'Semaines').click();
  await photo(p, 'semaines');
  await p.getByRole('button', { name: /^1.*faites/ }).click();
  await b(p, 'Rouvrir pour adapter').click();
  await b(p, 'Refuser').click();
  await p.getByRole('radio', { name: 'Manque de temps' }).click();
  await b(p, 'Choisir cette version').first().click();
  await p.locator('.ligne.notee').waitFor();
  await photo(p, 'semaine-rouverte');
  const etat2 = await lireEtat(p);
  await p.context().close();

  // 5. Dates clés, sombre, petit écran
  for (const [date, nom, o] of [
    ['2027-03-14', 'rome', {}], ['2027-03-18', 'recup', {}], ['2027-03-29', 'phase-half', { sombre: true }], ['2027-05-29', 'brick', {}], ['2027-06-19', 'der', { sombre: true }], ['2027-06-25', 'fin', { largeur: 320 }],
  ]) {
    p = await ouvrir(date, { etat: etat2, ...o });
    await photo(p, `jour-${nom}`);
    if (nom === 'rome') await p.getByRole('heading', { name: 'Marathon de Rome' }).waitFor();
    if (nom === 'phase-half') {
      await b(p, 'Semaines').click(); await p.getByRole('button', { name: /^12.*À valider/ }).click();
      await p.getByRole('radio', { name: /4 séances/ }).click();
      await photo(p, 'semaine-half-4');
      await b(p, 'Progrès').click(); await photo(p, 'progres-sombre');
    }
    if (nom === 'fin') for (const t of ['Semaines', 'Progrès', 'Outils']) { await b(p, t).click(); await photo(p, `fin-${t}`); }
    await p.context().close();
  }

  // 6. Semaines oubliées, bilan, natation en mètres, rappels
  p = await ouvrir('2027-02-03', { etat });
  await p.getByRole('heading', { name: 'Semaine 4 : je garde la proposition' }).waitFor();
  await p.getByRole('heading', { name: 'Semaine 1 : qu\'as-tu fait ?' }).waitFor();
  await photo(p, 'oubli');
  await b(p, 'Tout fait').click();
  await p.getByRole('heading', { name: 'Semaine 2 : qu\'as-tu fait ?' }).waitFor();
  await p.locator('.bilan .ligne', { hasText: 'Natation' }).first().click();
  const g = p.locator('dialog');
  await g.getByText('en mètres, facultatif').waitFor();
  await g.getByLabel('Durée réelle').fill('35');
  await g.getByLabel('Distance réelle').fill('95');
  await g.getByText('ne paraît pas possible').waitFor();
  await g.getByLabel('Distance réelle').fill('950');
  await g.getByText('3:41/100 m').waitFor();
  await photo(p, 'noter-natation', false);
  await g.getByRole('button', { name: 'Fait', exact: true }).click();
  await b(p, 'Rien fait').click();
  await p.getByRole('heading', { name: 'Semaine 3 : qu\'as-tu fait ?' }).waitFor();
  assert.equal(Object.values(JSON.parse(await lireEtat(p)).suivi).find((x) => x.km)?.km, 0.95);
  await b(p, 'Activer les rappels').click();
  await b(p, 'Voir la semaine').click();
  await p.getByText('gardée d\'office').waitFor();
  await b(p, 'Rouvrir pour adapter').waitFor();
  await b(p, 'Outils').click();
  await p.getByLabel('Heure du rappel').fill('18:15');
  await p.getByText('à 18:15').waitFor();
  await p.locator('.carte', { has: p.getByRole('heading', { name: 'Rappels' }) }).scrollIntoViewIfNeeded();
  await photo(p, 'rappels');
  await b(p, 'Couper les rappels').click();
  await b(p, 'Activer les rappels').waitFor();
  const etat3 = JSON.parse(await lireEtat(p));
  await p.context().close();

  // 7. Trois sorties faciles nettement plus rapides : l'app propose, l'athlète décide
  for (const s of [1, 2, 3].flatMap((n) => etat3.verrouillees[n].seances)) {
    if (['footing', 'longue'].includes(s.type)) etat3.suivi[s.id] = { statut: 'fait', ressenti: 3, km: s.kmCourse, minutes: Math.round(s.dureeMin * 0.88), noteLe: s.date };
  }
  p = await ouvrir('2027-02-03', { etat: JSON.stringify(etat3), sombre: true, largeur: 320 });
  await p.getByRole('heading', { name: 'Tu progresses' }).waitFor();
  await photo(p, 'allure-proposee');
  await b(p, 'Ajuster').click();
  await p.getByRole('heading', { name: 'Tu progresses' }).waitFor({ state: 'detached' });
  await b(p, 'Outils').click();
  await p.getByText('Corrigées de 3 %').waitFor();
  await photo(p, 'allures-corrigees');
  await b(p, 'Revenir aux allures du profil').click();
  await p.getByText('Corrigées de 3 %').waitFor({ state: 'detached' });
  await p.context().close();

  assert.deepEqual(erreurs, []);
  console.log('Parcours complet : OK');
} finally {
  await nav.close();
  serveur.close();
}
