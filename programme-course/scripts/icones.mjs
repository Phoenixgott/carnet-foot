/** Régénère les icônes Android (à relancer seulement si le dessin change). */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
// Krikri et sa tulipe en gros pixels, dans l'esprit de l'intro. Grille 16 × 16.
const DESSIN = [
  '.........T.T....', '.........TTT....', '.........TTT....', '..........V.....', '.........HHH....', '........BBBBB...', '.........HHH....', '.........HH.....', '.....HHHHH......', '....H.HHHHH.H...',
  '....H.DDD.HHH...', '......DDD.......', '......HHH.......', '......HHHH......', '.....HH..HHH....', '....HH.....H....',
  '.HHHH......H....', '.H.........HH...',];
const C = { H: '#ffffff', B: '#F2B32A', D: '#F2B32A', T: '#FFB3BC', V: '#7FD69A' };
const pixels = DESSIN.flatMap((l, y) => [...l].map((c, x) => (C[c] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${C[c]}"/>` : ''))).join('');
const svg = (part, fond) => {
  const m = (16 / part - 16) / 2;
  const forme = fond === 'rond' ? `<circle cx="8" cy="8" r="${16 / part / 2}" fill="#B3202C"/>` : fond === 'carre' ? `<rect x="${-m}" y="${-m}" width="${16 / part}" height="${16 / part}" rx="${3.2 / part}" fill="#B3202C"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="100%" height="100vh" viewBox="${-m} ${-m} ${16 / part} ${16 / part}" shape-rendering="${fond ? 'auto' : 'crispEdges'}">${forme}<g shape-rendering="crispEdges" transform="translate(.7 -.2)">${pixels}</g></svg>`;
};
const nav = await chromium.launch();
const page = await nav.newPage();
const res = new URL('../android/app/src/main/res/', import.meta.url).pathname;
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  for (const [nom, taille, part, fond] of [['ic_launcher', 48, 0.68, 'carre'], ['ic_launcher_round', 48, 0.62, 'rond'], ['ic_launcher_foreground', 108, 0.46, null]]) {
    const t = taille * k;
    await page.setViewportSize({ width: t, height: t });
    await page.setContent(`<body style="margin:0;background:transparent">${svg(part, fond)}</body>`);
    await page.screenshot({ path: `${res}mipmap-${d}/${nom}.png`, omitBackground: true });
  }
}
await nav.close();
