#!/usr/bin/env node
// =============================================================================
// L'Œil de Bastille — test de fumée de l'APK SANS téléphone ni émulateur.
//
//   node jeu-detective/scripts/verifier-apk.mjs [chemin/vers.apk]
//   (défaut : jeu-detective/dist/oeil-de-bastille-v<version>.apk)
//
// Extrait assets/www de l'APK et le charge dans Chromium (Playwright) exactement à l'adresse
// utilisée par l'application : https://appassets.androidplatform.net/assets/www/index.html,
// avec un User-Agent de WebView Android (« ; wv) »), en 360×640 tactile, et AUCUN réseau :
// toute requête hors des assets est refusée, comme dans l'APK.
// Vérifie : fichiers référencés présents, aucune requête externe, aucune erreur JS,
// moteur démarré (body[data-pret="oui"]), localStorage persistant, NOIR.retour() présent.
// Capture d'écran : jeu-detective/dist/apercu-webview.png
// Code de sortie 1 si un problème est trouvé.
//
// Limite : c'est Chromium de bureau, pas le vrai WebView Android (même moteur Blink, mais
// la partie Java — WebViewAssetLoader, bouton retour, plein écran — n'est pas exercée).
// =============================================================================
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = resolve(ICI, '..');
const DOMAINE = 'appassets.androidplatform.net';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2'
};

function versionName() {
  const p = readFileSync(join(RACINE, 'android', 'version.properties'), 'utf8');
  return (p.match(/^versionName=(.*)$/m) || [])[1].trim();
}

async function main() {
  const apk = resolve(process.argv[2] || join(RACINE, 'dist', `oeil-de-bastille-v${versionName()}.apk`));
  if (!existsSync(apk)) throw new Error('APK introuvable : ' + apk);
  const tmp = mkdtempSync(join(tmpdir(), 'oeil-apk-'));
  try {
    execFileSync('unzip', ['-q', apk, 'assets/www/*', '-d', tmp]);
    let pw;
    try { pw = createRequire(import.meta.url)('playwright'); } catch (_) { pw = await import('playwright'); }
    const nav = await pw.chromium.launch();
    const ctx = await nav.newContext({
      viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36'
    });
    const manquants = new Set(), bloques = new Set(), erreurs = [];
    await ctx.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.protocol === 'https:' && u.host === DOMAINE && u.pathname.startsWith('/assets/')) {
        const f = join(tmp, decodeURIComponent(u.pathname));
        if (existsSync(f)) {
          return route.fulfill({ status: 200, contentType: MIME[extname(f)] || 'application/octet-stream', body: readFileSync(f) });
        }
        manquants.add(u.pathname);
        return route.fulfill({ status: 404, body: '' });
      }
      if (u.protocol !== 'data:' && u.protocol !== 'blob:') bloques.add(u.href);
      return route.fulfill({ status: 403, body: '' });
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });

    await page.goto(`https://${DOMAINE}/assets/www/index.html`);
    await page.waitForTimeout(2000);
    const etat = await page.evaluate(() => {
      let ls;
      try { localStorage.setItem('__verif_apk', 'ok'); ls = localStorage.getItem('__verif_apk'); } catch (e) { ls = String(e); }
      return {
        pret: document.body.getAttribute('data-pret'),
        ecran: document.body.getAttribute('data-ecran'),
        retour: typeof (window.NOIR && window.NOIR.retour),
        ls
      };
    });
    await page.reload();
    await page.waitForTimeout(500);
    etat.lsApresRechargement = await page.evaluate(() => {
      const v = localStorage.getItem('__verif_apk'); localStorage.removeItem('__verif_apk'); return v;
    });
    const capture = join(RACINE, 'dist', 'apercu-webview.png');
    await page.screenshot({ path: capture });
    await nav.close();

    const problemes = [];
    if (manquants.size) problemes.push('Fichiers absents de l\'APK : ' + [...manquants].join(', '));
    if (bloques.size) problemes.push('Requêtes hors ligne interdites : ' + [...bloques].join(', '));
    if (erreurs.length) problemes.push('Erreurs JavaScript : ' + erreurs.join(' | '));
    if (etat.pret !== 'oui') problemes.push('Le moteur n\'a pas démarré (body[data-pret] = ' + etat.pret + ')');
    if (etat.retour !== 'function') problemes.push('NOIR.retour absent : le bouton retour Android fermera l\'appli');
    if (etat.ls !== 'ok' || etat.lsApresRechargement !== 'ok') problemes.push('localStorage non persistant');

    console.log(`APK : ${apk}`);
    console.log(`Écran : ${etat.ecran} ; moteur prêt : ${etat.pret} ; NOIR.retour : ${etat.retour} ; localStorage : ${etat.lsApresRechargement}`);
    console.log(`Capture : ${capture}`);
    if (problemes.length) {
      problemes.forEach((p) => console.log('PROBLÈME : ' + p));
      process.exitCode = 1;
    } else {
      console.log('OK : le jeu se charge hors ligne comme dans le WebView.');
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
