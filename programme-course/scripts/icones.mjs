/** Régénère les icônes Android (à relancer seulement si le dessin change). */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
// Krikri en noir devant le soleil, sur une piste noire à lignes blanches. Le dessin tient dans un carré de 100 et déborde autour.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
const racine = new URL('..', import.meta.url).pathname;
const tmp = mkdtempSync(`${racine}node_modules/.icones-`);
writeFileSync(`${tmp}/k.tsx`, `import { renderToStaticMarkup as r } from 'react-dom/server'; import { Krikri } from '${racine}src/ui/dessins'; export const krikri = r(<Krikri x={43} y={89} k={0.77} />);`);
process.env.NODE_ENV = 'production';
await build({ root: racine, logLevel: 'error', configFile: false, build: { ssr: `${tmp}/k.tsx`, outDir: `${tmp}/sortie`, emptyOutDir: true } });
const { krikri } = await import(`${tmp}/sortie/k.js`);
rmSync(tmp, { recursive: true });
const CSS = `<style>${readFileSync(`${racine}src/ui/dessins.css`, 'utf8')} * { animation: none !important; }</style>`;
const virage = (y) => `M-60 ${y + 22}Q50 ${y - 14} 160 ${y + 22}`;
const PAYSAGE = `
  <rect x="-60" y="-60" width="220" height="220" fill="#f56200"/><circle cx="50" cy="44" r="43" fill="#fff1e4"/>
  <path d="${virage(80)}V170H-60Z" fill="#16130f"/>
  <path d="${virage(80)}M-60 114Q50 78 160 114M-60 128Q50 92 160 128" stroke="#fff1e4" stroke-width="2.400" fill="none"/>`;
const svg = (part, fond) => {
  const cote = 100 / part; const m = (cote - 100) / 2;
  const forme = fond === 'rond' ? `<circle cx="50" cy="50" r="${cote / 2}"/>` : `<rect x="${-m}" y="${-m}" width="${cote}" height="${cote}" rx="${fond === 'carre' ? cote * 0.2 : 0}"/>`;
  return `${CSS}<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="100%" height="100vh" viewBox="${-m} ${-m} ${cote} ${cote}"><clipPath id="f">${forme}</clipPath><g clip-path="url(#f)">${PAYSAGE}${krikri}</g></svg>`;
};
const nav = await chromium.launch();
const page = await nav.newPage();
const res = new URL('../android/app/src/main/res/', import.meta.url).pathname;
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  for (const [nom, taille, part, fond] of [['ic_launcher', 48, 0.8, 'carre'], ['ic_launcher_round', 48, 0.72, 'rond'], ['ic_launcher_foreground', 108, 0.52, null]]) {
    const t = taille * k;
    await page.setViewportSize({ width: t, height: t });
    await page.setContent(`<body style="margin:0;background:transparent">${svg(part, fond)}</body>`);
    await page.screenshot({ path: `${res}mipmap-${d}/${nom}.png`, omitBackground: true });
  }
}
await nav.close();
