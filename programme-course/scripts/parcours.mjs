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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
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
/** Sur chaque écran : rien ne dépasse, rien de trop petit à lire ou à toucher, ni pouls ni renforcement musculaire. */
const verifier = async (p, nom) => {
  const r = await p.evaluate(() => {
    const vus = [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && !e.closest('svg'));
    const dit = (e) => `${e.tagName}.${e.className} « ${e.textContent.slice(0, 30)} »`;
    return {
      large: document.documentElement.scrollWidth > innerWidth || vus.some((e) => e.matches('button, b, em, h1, h2, h3, p, small, output') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') ? vus.filter((e) => e.getBoundingClientRect().right > innerWidth + 1 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')).map(dit).slice(-3) : [],
      petits: vus.filter((e) => e.matches('button, summary, input, textarea') && Math.min(e.offsetHeight, e.offsetWidth) < 48).map(dit),
      illisibles: vus.filter((e) => !e.closest('nav') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 16).map(dit),
      texte: document.body.innerText,
    };
  });
  assert.deepEqual([r.large, r.petits, r.illisibles], [[], [], []], nom);
  assert.doesNotMatch(r.texte, /bpm|cardia|renfo|gainage|mobilité|undefined|NaN|\bnull\b/i, nom);
};
const photo = async (p, nom, full = true) => {
  await verifier(p, nom);
  if (sortie) await p.screenshot({ path: join(sortie, `${nom}.png`), fullPage: full });
};
const b = (p, nom, exact = true) => p.getByRole('button', { name: nom, exact });
const titre = (p, nom) => p.getByRole('heading', { name: nom, exact: true }).waitFor();

async function film() {
  // 1. Le film du début (animé), puis « Commencer » ; il n'est jamais rejoué
  const p = await ouvrir('2026-12-25', { intro: true });
  await b(p, 'Passer').waitFor();
  for (const [i, ms] of [[1, 1200], [2, 2400], [3, 4200]]) { await p.waitForTimeout(ms); await photo(p, `intro-${i}`, false); }
  await b(p, 'Commencer').click();
  await titre(p, 'Bonjour Christophe !');
  await p.reload();
  await titre(p, 'Bonjour Christophe !');
  await p.context().close();
}

async function debut() {
  // 2. Accueil : taille du texte, quatre questions, aucune sur les performances
  const p = await ouvrir('2026-12-25');
  await b(p, 'Commencer').or(b(p, 'Passer')).click();
  const taille = () => p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  const t2 = await taille();
  await p.getByRole('radio', { name: 'Très grand' }).click();
  assert.ok(await taille() > t2);
  await photo(p, 'accueil-taille');
  await p.getByRole('radio', { name: 'Grand', exact: true }).click();
  await b(p, 'Continuer').click();
  await titre(p, 'Ton programme, en trois temps');
  await p.getByText('Ton but : 4 h 15.').waitFor();
  await photo(p, 'accueil-programme');
  await b(p, 'Continuer').click();
  await b(p, 'Continuer').click(); // rien de choisi : on reste
  await p.getByText('Question 1 sur 4').waitFor();
  await photo(p, 'accueil-1');
  await p.getByRole('radio', { name: 'Oui' }).click();
  await b(p, 'Continuer').click();
  await p.getByRole('radio', { name: 'Oui, pour rouler dehors' }).click();
  await photo(p, 'accueil-2');
  await b(p, 'Continuer').click();
  for (const j of ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']) await b(p, j).click();
  await b(p, 'Continuer').click();
  await p.getByText('Garde au moins trois jours').waitFor();
  for (const j of ['Mardi', 'Mercredi', 'Vendredi']) await b(p, j).click();
  await photo(p, 'accueil-3');
  await b(p, 'Continuer').click();
  await p.getByRole('radio', { name: /soir/i }).click();
  await photo(p, 'accueil-4');
  await b(p, 'Continuer').click();
  await titre(p, 'Tout est prêt !');
  await photo(p, 'accueil-fin');
  await b(p, 'Créer mon programme').click();
  await titre(p, 'Bonjour Christophe');
  await p.getByText('79 jours').waitFor();
  assert.equal(JSON.parse(await lireEtat(p)).objectifMin, 255);
  await photo(p, 'jour-avant');

  // 3. Dire oui à la semaine 1 ; semaine 2 : trop dure, puis changée
  await b(p, 'Voir ma semaine').click();
  await titre(p, 'Semaine 1');
  await titre(p, 'On pose les bases');
  await photo(p, 'semaine-1');
  await b(p, 'Oui, ça me va').click();
  assert.equal(await p.locator('.question', { hasText: 'est prête' }).count(), 0); // la semaine 2 attendra
  await b(p, 'Programme').click();
  await b(p, 'Après').click();
  await b(p, "Non, c'est trop pour moi").click();
  await photo(p, 'refus-raison', false);
  await b(p, 'Autre chose').click();
  await p.getByLabel('Tu peux écrire pourquoi (facultatif)').fill('déplacement professionnel');
  await b(p, 'Donner une autre raison').click();
  await b(p, "J'ai mal quelque part").click();
  await p.getByText('vois un médecin avant de recourir').waitFor();
  await b(p, 'Donner une autre raison').click();
  await b(p, 'Je suis fatigué').click();
  await photo(p, 'refus-propositions', false);
  await b(p, 'Choisir celle-ci').first().click();
  await b(p, 'Changer un détail').click();
  await p.getByRole('radio', { name: '5', exact: true }).click();
  assert.equal(await p.locator('.jours-liste .ligne').count(), 5);
  await b(p, 'Mercredi').click();
  assert.equal(await p.locator('.jour', { hasText: 'Mercredi' }).locator('.ligne').count(), 0);
  await photo(p, 'changer');
  await p.locator('.jours-liste .ligne').first().click();
  await p.locator('dialog summary').click();
  await photo(p, 'changer-seance', false);
  await p.locator('dialog').getByRole('button', { name: "J'ai fini" }).click();
  await b(p, "J'ai fini").click();
  await b(p, 'Oui, ça me va').click();
  const etat = await lireEtat(p);
  assert.equal(Object.keys(JSON.parse(etat).verrouillees).length, 2);
  await p.context().close();
  return etat;
}

async function seance(etat) {
  // 4. Un jour de séance : c'est fait, comment c'était, distance et temps
  const p = await ouvrir('2027-01-12', { etat });
  await titre(p, 'Course à bon rythme');
  await titre(p, 'Pourquoi cette séance ?');
  await p.getByRole('img', { name: 'Le relief de ta séance' }).waitFor();
  await photo(p, 'jour-seance');
  await b(p, "C'est fait").click();
  await photo(p, 'noter-visages', false);
  await b(p, 'Normal').click();
  await titre(p, 'Bravo Christophe !');
  await photo(p, 'noter-bravo', false);
  await b(p, /Ajouter la distance/, false).click();
  await p.locator('dialog .rond-bouton').first().click();
  await p.locator('dialog output', { hasText: '7 km' }).waitFor();
  await photo(p, 'noter-mesures', false);
  await b(p, 'Enregistrer').click();
  await p.getByText("C'est fait, bravo !").waitFor();
  await photo(p, 'jour-fait');
  await b(p, 'Progrès').click();
  await p.getByText('1 tulipe plantée.').waitFor();
  await p.getByText('7 km', { exact: true }).waitFor();
  await photo(p, 'progres');
  await p.context().close();
}

async function report(etat) {
  // 5. Pas possible aujourd'hui : un autre jour en deux gestes, ou on laisse tomber
  const p = await ouvrir('2027-01-12', { etat });
  await b(p, "Pas possible aujourd'hui").click();
  await photo(p, 'reporter', false);
  await b(p, /^Demain/, false).click();
  await p.locator('.annonce', { hasText: 'Course à bon rythme, mercredi' }).waitFor();
  await b(p, "Pas possible aujourd'hui").or(p.getByRole('heading', { name: 'Aujourd\'hui, repos' })).first().waitFor();
  const reporte = JSON.parse(await lireEtat(p)).verrouillees[1].seances.find((s) => s.type === 'allure_semi');
  assert.equal(reporte.date, '2027-01-13');
  await p.context().close();
}

async function menu(etat) {
  // 6. Tout le menu ; changer de but change les vitesses ; sauvegarde
  const p = await ouvrir('2027-01-13', { etat });
  await b(p, 'Menu').click();
  await photo(p, 'menu');
  for (const n of ['Mon programme expliqué', 'Mes vitesses', 'Le jour du marathon', 'Le jour du triathlon', 'Boire et manger', 'Santé et inscriptions', 'Mon but et mon profil', 'Rappels', 'Taille du texte', 'Comment ça marche', 'Mes choix passés', 'Sauvegarde']) {
    await b(p, n).click();
    await titre(p, n);
    await photo(p, `menu-${n.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').replaceAll(' ', '-')}`);
    if (n === 'Mes vitesses') await p.getByText('6 min 03').waitFor();
    if (n === 'Rappels') { await b(p, 'Oui, préviens-moi').click(); await b(p, 'Arrêter les rappels').waitFor(); await photo(p, 'menu-rappels-actifs'); }
    if (n === 'Sauvegarde') {
      await b(p, 'Copier ma sauvegarde').click();
      const copie = await p.getByLabel('Sauvegarde', { exact: true }).inputValue();
      await p.getByText('Remettre une sauvegarde').click();
      await p.getByLabel('Colle ta sauvegarde ici').fill('abc');
      await p.getByText('pas une sauvegarde complète').waitFor();
      await p.getByLabel('Colle ta sauvegarde ici').fill(copie);
      await p.getByText('Sauvegarde trouvée : 2 semaines et 0 séances notées.').waitFor();
      await b(p, 'Remettre cette sauvegarde').click();
      await b(p, 'Appuie encore pour remplacer').click();
      await p.getByText('Ta sauvegarde est remise.').waitFor();
    }
    await b(p, 'Retour').click();
  }
  // Le programme expliqué s'ouvre aussi depuis l'onglet Programme ; toutes les questions se déplient
  await b(p, 'Programme').click();
  await b(p, /Mon programme expliqué/, false).click();
  await titre(p, 'Mon programme expliqué');
  await p.locator('details').evaluateAll((l) => l.forEach((d) => { d.open = true; }));
  await photo(p, 'explique-ouvert');
  await b(p, 'Retour').click();
  await b(p, 'Mon but et mon profil').click();
  await b(p, /Temps voulu à Rome/, false).click();
  for (let i = 0; i < 3; i++) await p.locator('.rond-bouton').last().click();
  await photo(p, 'menu-but');
  await b(p, 'Enregistrer').click();
  assert.equal(JSON.parse(await lireEtat(p)).objectifMin, 270);
  await b(p, 'Retour').click();
  await b(p, 'Mes vitesses').click();
  await p.getByText('6 min 24').waitFor();
  await p.context().close();
}

async function bilan(etat) {
  // 7. Semaines laissées sans réponse : l'app les garde, puis demande ce qui a été fait
  const p = await ouvrir('2027-02-03', { etat });
  await titre(p, 'La semaine 1, tu as fait quoi ?');
  await photo(p, 'bilan');
  await b(p, "J'ai tout fait").click();
  await titre(p, 'La semaine 2, tu as fait quoi ?');
  await p.getByText("J'en ai fait une partie").click();
  await p.locator('.bilan .ligne').first().click();
  await b(p, "C'est fait").last().click();
  await b(p, 'Dur').click();
  await b(p, 'Terminer').click();
  await b(p, "Je n'ai rien fait").click();
  await titre(p, 'La semaine dernière, tu as fait quoi ?');
  await b(p, "J'ai tout fait").click();
  await titre(p, 'Veux-tu que je te prévienne ?');
  await b(p, 'Non merci').click();
  await b(p, 'Programme').click();
  await p.getByText("Tu n'avais pas répondu, alors j'ai gardé cette semaine.").waitFor();
  await p.getByText('Changer cette semaine').click();
  await b(p, 'Revoir toute la semaine').click();
  await b(p, 'Changer un détail').waitFor();
  await photo(p, 'semaine-revue');
  const etat2 = await lireEtat(p);
  await p.context().close();
  return etat2;
}

async function dates(etat2) {
  // 8. Les grandes dates, en sombre, sur petit écran et en très grand texte
  await Promise.all([
    ['2027-03-14', 'rome', {}], ['2027-03-18', 'repos', { sombre: true }], ['2027-04-10', 'velo', { largeur: 320 }], ['2027-05-29', 'velo-course', { taille: 3 }],
    ['2027-06-19', 'der', { sombre: true, taille: 3 }], ['2027-06-25', 'fin', { largeur: 320, taille: 3 }],
  ].map(async ([date, nom, o]) => {
    const p = await ouvrir(date, { ...o, etat: JSON.stringify({ ...JSON.parse(etat2), taille: o.taille ?? 1 }) });
    await photo(p, `jour-${nom}`);
    if (nom === 'rome') await titre(p, 'Marathon de Rome');
    if (nom === 'der') await titre(p, 'Triathlon L du lac du Der');
    for (const t of ['Programme', 'Progrès', 'Menu']) { await b(p, t).click(); await photo(p, `${nom}-${t.toLowerCase()}`); }
    await p.context().close();
  }));
}

try {
  const [, etat] = await Promise.all([film(), debut()]);
  await Promise.all([seance(etat), report(etat), menu(etat), bilan(etat).then(dates)]);
  assert.deepEqual(erreurs, []);
  console.log('Parcours complet : OK');
} finally {
  await nav.close();
  serveur.close();
}
