#!/usr/bin/env node
// =============================================================================
// L'Œil de Bastille — génération des icônes Android à partir des SVG du jeu.
//
//   node jeu-detective/scripts/generer-icones.mjs
//
// Sources (créées par la direction artistique, dans www/img/) :
//   icone.svg               icône complète (carrée, fond compris) → ic_launcher / ic_launcher_round
//   icone-premier-plan.svg  premier plan de l'icône adaptative (fond transparent, toile 108×108 dp :
//                           le motif doit tenir dans le disque central de 66 dp ≈ 61 % du côté)
//   icone-monochrome.svg    (facultatif) silhouette pour les icônes à thème d'Android 13+
// Couleur du fond adaptatif : variable ICONE_FOND (#rrggbb), sinon attribut data-fond="#rrggbb"
// sur la racine <svg> de icone-premier-plan.svg ou icone.svg, sinon #16120e.
//
// Si un SVG manque, une icône TEMPORAIRE (un œil ambré) est utilisée : relancer le script
// quand les vrais fichiers existent (build-apk.sh le fait à chaque build).
//
// Rasterisation : Playwright + Chromium (chromium.launch()).
// Sorties : android/app/src/main/res/mipmap-*/ (PNG), mipmap-anydpi-v26/*.xml, values/ic_launcher_background.xml
// =============================================================================
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = resolve(ICI, '..');
const IMG = join(RACINE, 'www', 'img');
const RES = join(RACINE, 'android', 'app', 'src', 'main', 'res');

async function chargerPlaywright() {
  try {
    return createRequire(import.meta.url)('playwright'); // respecte NODE_PATH
  } catch (_) {
    return import('playwright');
  }
}

// ---------------------------------------------------------------- icône temporaire
const TEMP_FOND = '#16120e';
const TEMP_OEIL = `
  <path d="M14 50 Q50 14 86 50 Q50 86 14 50 Z" fill="#f3e6c8" stroke="#e8c27a" stroke-width="3"/>
  <circle cx="50" cy="50" r="17" fill="#e8c27a"/>
  <circle cx="50" cy="50" r="8" fill="#16120e"/>
  <circle cx="55" cy="45" r="3" fill="#fff"/>`;
const TEMP_ICONE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="${TEMP_FOND}"/>
  <rect x="6" y="6" width="88" height="88" rx="18" fill="none" stroke="#e8c27a" stroke-width="2" opacity=".5"/>
  ${TEMP_OEIL}</svg>`;
// Premier plan : toile 108, motif réduit dans la zone sûre (66/108).
const TEMP_PREMIER_PLAN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
  <g transform="translate(54 54) scale(0.62) translate(-50 -50)">${TEMP_OEIL}</g></svg>`;

function lire(nom) {
  const f = join(IMG, nom);
  return existsSync(f) ? readFileSync(f, 'utf8') : null;
}

function couleurFond(...svgs) {
  if (process.env.ICONE_FOND) return process.env.ICONE_FOND;
  for (const s of svgs) {
    const m = s && s.match(/<svg[^>]*\sdata-fond\s*=\s*["'](#[0-9a-fA-F]{6})["']/);
    if (m) return m[1];
  }
  return TEMP_FOND;
}

const DENSITES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

async function main() {
  let icone = lire('icone.svg');
  let premierPlan = lire('icone-premier-plan.svg');
  const monochrome = lire('icone-monochrome.svg');
  const temporaire = [];
  if (!icone) { icone = TEMP_ICONE; temporaire.push('icone.svg'); }
  if (!premierPlan) {
    if (temporaire.length === 0) {
      // On a la vraie icône complète : on la réduit dans la zone sûre de l'icône adaptative.
      const b64 = Buffer.from(icone).toString('base64');
      premierPlan = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 108 108">
        <image x="21" y="21" width="66" height="66" href="data:image/svg+xml;base64,${b64}"/></svg>`;
    } else {
      premierPlan = TEMP_PREMIER_PLAN;
    }
    temporaire.push('icone-premier-plan.svg');
  }
  const fond = couleurFond(premierPlan, icone);

  const { chromium } = await chargerPlaywright();
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ deviceScaleFactor: 1 });

  async function rendre(svg, taille, fichier, rond = false) {
    const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
    await page.setViewportSize({ width: taille, height: taille });
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">
      <div id="i" style="width:${taille}px;height:${taille}px;overflow:hidden;${rond ? 'border-radius:50%;' : ''}">
        <img src="${src}" style="display:block;width:${taille}px;height:${taille}px"></div></body></html>`);
    await page.waitForFunction(() => document.querySelector('img').complete);
    mkdirSync(dirname(fichier), { recursive: true });
    await page.locator('#i').screenshot({ path: fichier, omitBackground: true });
  }

  for (const [nom, f] of Object.entries(DENSITES)) {
    const dossier = join(RES, `mipmap-${nom}`);
    await rendre(icone, Math.round(48 * f), join(dossier, 'ic_launcher.png'));
    await rendre(icone, Math.round(48 * f), join(dossier, 'ic_launcher_round.png'), true);
    await rendre(premierPlan, Math.round(108 * f), join(dossier, 'ic_launcher_foreground.png'));
    const mono = join(dossier, 'ic_launcher_monochrome.png');
    if (monochrome) await rendre(monochrome, Math.round(108 * f), mono);
    else rmSync(mono, { force: true });
  }
  await navigateur.close();

  const adaptative = `<?xml version="1.0" encoding="utf-8"?>
<!-- Généré par scripts/generer-icones.mjs : ne pas modifier à la main. -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />${monochrome ? `
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome" />` : ''}
</adaptive-icon>
`;
  const anydpi = join(RES, 'mipmap-anydpi-v26');
  mkdirSync(anydpi, { recursive: true });
  writeFileSync(join(anydpi, 'ic_launcher.xml'), adaptative);
  writeFileSync(join(anydpi, 'ic_launcher_round.xml'), adaptative);
  mkdirSync(join(RES, 'values'), { recursive: true });
  writeFileSync(join(RES, 'values', 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<!-- Généré par scripts/generer-icones.mjs : ne pas modifier à la main. -->
<resources>
    <color name="ic_launcher_background">${fond}</color>
</resources>
`);

  console.log(`Icônes générées dans ${RES} (fond ${fond}).`);
  if (temporaire.length) {
    console.warn(`ATTENTION : icône TEMPORAIRE utilisée (absent de www/img : ${temporaire.join(', ')}).`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
