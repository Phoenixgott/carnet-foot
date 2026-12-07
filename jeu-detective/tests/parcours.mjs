// Parcours automatiques du chapitre 1 (Playwright, déjà installé dans l'environnement).
// Joue N parties avec des choix aléatoires (graine fixe), réussit/échoue les mini-jeux au
// hasard, vérifie qu'on n'est jamais bloqué, qu'il n'y a aucune erreur console, et mesure
// la couverture des scènes et des fins.
// Usage : node jeu-detective/tests/parcours.mjs [nombreDeParties]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ici = path.dirname(fileURLToPath(import.meta.url));
const URL_JEU = 'file://' + path.resolve(ici, '../www/index.html');
const PARTIES = Number(process.argv[2] || 12);
const PAS_MAX = 400;

function hasard(graine) {
  let s = graine >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const navigateur = await chromium.launch();
const erreurs = [];
const vues = new Set();
const fins = {};
let toutesScenes = [];
let echecs = 0;

for (let n = 0; n < PARTIES; n++) {
  const alea = hasard(1974 + n);
  const page = await navigateur.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', (e) => erreurs.push(`partie ${n} : ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(`partie ${n} : ${m.text()}`); });
  page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) erreurs.push(`réseau : ${r.url()}`); });
  await page.goto(URL_JEU);
  await page.waitForSelector('body[data-pret="oui"]');
  await page.evaluate(() => {
    localStorage.clear();
    const o = NOIR.moteur.jeu.options();
    o.vitesse = 'instantane';
    NOIR.moteur.jeu.appliquerOptions(o);
  });
  if (!toutesScenes.length) {
    toutesScenes = await page.evaluate(() => Object.keys(NOIR.chapitres.obtenir('ch1').scenes));
  }
  await page.click('[data-test=menu-nouvelle]');
  const oui = await page.$('[data-test=confirmer-oui]');
  if (oui) await oui.click();

  let fin = null;
  let immobile = 0;
  let derniere = '';
  for (let pas = 0; pas < PAS_MAX && !fin; pas++) {
    await page.waitForTimeout(60);
    const ecran = await page.evaluate(() => NOIR.moteur.jeu.ecran());
    const scene = await page.evaluate(() => { const e = NOIR.moteur.jeu.etat(); return e && e.scene; });
    if (scene) vues.add(scene);
    const signature = ecran + '|' + scene;
    immobile = signature === derniere ? immobile + 1 : 0;
    derniere = signature;
    if (immobile > 40) { erreurs.push(`partie ${n} : bloqué sur ${signature}`); break; }

    if (ecran === 'fin') {
      fin = (await page.getAttribute('[data-test=fin-ecran]', 'data-type')) + ':' + scene;
      break;
    }
    if (ecran === 'minijeu') {
      const fini = await page.evaluate((r) => NOIR.moteur.jeu.terminerMinijeu(r), alea() < 0.7);
      if (fini) { await page.waitForTimeout(150); continue; }
      for (const t of ['minijeu-reussi', 'minijeu-passer', 'minijeu-abandonner', 'minijeu-reessayer']) {
        const b = await page.$(`[data-test=${t}]:visible`);
        if (b) { await b.click({ timeout: 3000 }).catch(() => {}); break; }
      }
      continue;
    }
    if (ecran !== 'jeu') continue;

    const texte = await page.$('[data-test=scene-texte]');
    if (texte) await texte.click({ timeout: 3000 }).catch(() => {});
    const choix = await page.$$('[data-test=choix][data-possible=oui]:visible');
    if (choix.length) { await choix[Math.floor(alea() * choix.length)].click({ timeout: 3000 }).catch(() => {}); continue; }
    for (const t of ['continuer', 'minijeu-commencer']) {
      const b = await page.$(`[data-test=${t}]:visible`);
      if (b) { await b.click({ timeout: 3000 }).catch(() => {}); break; }
    }
  }
  if (!fin) { echecs++; erreurs.push(`partie ${n} : aucune fin atteinte`); }
  else fins[fin] = (fins[fin] || 0) + 1;
  await page.close();
}
await navigateur.close();

const nonVues = toutesScenes.filter((s) => !vues.has(s));
console.log(`Parties : ${PARTIES}, sans fin : ${echecs}`);
console.log('Fins atteintes :', fins);
console.log(`Couverture : ${vues.size}/${toutesScenes.length} scènes`);
if (nonVues.length) console.log('Non visitées :', nonVues.join(', '));
const sansDoublon = [...new Set(erreurs)];
if (sansDoublon.length) { console.log('ERREURS :\n  ' + sansDoublon.join('\n  ')); process.exit(1); }
if (!Object.keys(fins).some((f) => f.startsWith('chapitre'))) { console.log('ERREUR : jamais de fin de chapitre'); process.exit(1); }
console.log('OK');
