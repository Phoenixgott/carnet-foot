/** Régénère les icônes Android (à relancer seulement si le dessin change). */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
// La tulipe de Krikri, seule et très grosse : on la reconnaît de loin parmi les autres applis. Dessin dans un carré de 100.
const FOND = '#FFD35C';
const TULIPE = `
  <path d="M50 52V92" stroke="#145C37" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M50 90C48 72 36 62 18 62C20 80 32 90 50 90Z" fill="#145C37"/>
  <path d="M50 90C52 74 63 66 80 66C78 82 67 90 50 90Z" fill="#1F8A53"/>
  <path d="M50 58C34 58 25 47 25 32C25 23 27 14 30 8C37 11 43 16 50 25C57 16 63 11 70 8C73 14 75 23 75 32C75 47 66 58 50 58Z" fill="#B3152F"/>
  <path d="M50 58C40 50 37 40 38 28C40 18 44 10 50 3C56 10 60 18 62 28C63 40 60 50 50 58Z" fill="#E2384F"/>`;
const svg = (part, fond) => {
  const cote = 100 / part; const m = (cote - 100) / 2;
  const forme = fond === 'rond' ? `<circle cx="50" cy="50" r="${cote / 2}" fill="${FOND}"/>` : fond === 'carre' ? `<rect x="${-m}" y="${-m}" width="${cote}" height="${cote}" rx="${cote * 0.2}" fill="${FOND}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="100%" height="100vh" viewBox="${-m} ${-m} ${cote} ${cote}">${forme}<g transform="translate(0 2)">${TULIPE}</g></svg>`;
};
const nav = await chromium.launch();
const page = await nav.newPage();
const res = new URL('../android/app/src/main/res/', import.meta.url).pathname;
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  for (const [nom, taille, part, fond] of [['ic_launcher', 48, 0.84, 'carre'], ['ic_launcher_round', 48, 0.74, 'rond'], ['ic_launcher_foreground', 108, 0.54, null]]) {
    const t = taille * k;
    await page.setViewportSize({ width: t, height: t });
    await page.setContent(`<body style="margin:0;background:transparent">${svg(part, fond)}</body>`);
    await page.screenshot({ path: `${res}mipmap-${d}/${nom}.png`, omitBackground: true });
  }
}
await nav.close();
