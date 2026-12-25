/** Régénère les icônes Android (à relancer seulement si le dessin change). */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
// La tulipe de Krikri devant les collines du matin. La fleur tient dans un carré de 100, le paysage déborde tout autour.
const PAYSAGE = `
  <defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9d6df"/><stop offset=".6" stop-color="#ffe3c8"/><stop offset="1" stop-color="#ffd0ab"/></linearGradient></defs>
  <rect x="-60" y="-60" width="220" height="220" fill="url(#c)"/><circle cx="50" cy="38" r="40" fill="#fff6e4"/>
  <path d="M-60 72C-20 58 10 62 40 66C80 54 120 58 160 66V160H-60Z" fill="#84aaae"/>
  <path d="M-60 92C-10 74 20 78 52 82C90 86 120 80 160 74V160H-60Z" fill="#12403f"/>`;
const TULIPE = `
  <path d="M50 52V92" stroke="#2f7a58" stroke-width="6.500" stroke-linecap="round" fill="none"/>
  <path d="M50 92C46 74 34 66 20 66C22 82 32 92 50 92ZM50 92C53 78 63 70 78 70C76 84 66 92 50 92Z" fill="#3f9068"/>
  <path d="M26 10C20 40 30 60 50 60C70 60 80 40 74 10C66 14 60 20 57.500 27C56 17 53 9 50 4C47 9 44 17 42.500 27C40 20 34 14 26 10Z" fill="#e2473d"/>
  <path d="M50 4C62 18 64 44 50 60C36 44 38 18 50 4Z" fill="#fff" opacity=".22"/>`;
const svg = (part, fond) => {
  const cote = 100 / part; const m = (cote - 100) / 2;
  const forme = fond === 'rond' ? `<circle cx="50" cy="50" r="${cote / 2}"/>` : `<rect x="${-m}" y="${-m}" width="${cote}" height="${cote}" rx="${fond === 'carre' ? cote * 0.2 : 0}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="100%" height="100vh" viewBox="${-m} ${-m} ${cote} ${cote}"><clipPath id="f">${forme}</clipPath><g clip-path="url(#f)">${PAYSAGE}<g transform="translate(0 2)">${TULIPE}</g></g></svg>`;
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
