// Prépare l'application de bureau : copie le build web (dist/) et les fichiers Electron dans desktop/app/.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'desktop/app');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const version = process.env.DESKTOP_VERSION || pkg.version;

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, 'dist'), join(out, 'dist'), { recursive: true });
for (const f of ['main.cjs', 'preload.cjs']) cpSync(join(root, 'desktop', f), join(out, f));
cpSync(join(root, 'desktop/build/icon.png'), join(out, 'icon.png'));
writeFileSync(
  join(out, 'package.json'),
  JSON.stringify(
    {
      name: 'outsiders',
      productName: 'Outsiders',
      version,
      description: 'Outsiders : les grosses cotes qui valent vraiment le coup.',
      author: 'Outsiders',
      main: 'main.cjs',
      license: 'UNLICENSED',
      desktopName: 'outsiders.desktop',
      repository: 'https://github.com/Phoenixgott/carnet-foot',
    },
    null,
    2,
  ) + '\n',
);
// Configuration d'empaquetage : construite depuis ce dossier isolé (aucun module du projet n'est embarqué).
const electronVersion = String(pkg.devDependencies.electron).replace(/^[^\d]*/, '');
const cfg = readFileSync(join(root, 'desktop/electron-builder.template.json'), 'utf8').replace('__ELECTRON__', electronVersion);
writeFileSync(join(out, 'electron-builder.json'), cfg);
console.log(`Application de bureau prête dans desktop/app (version ${version}, Electron ${electronVersion}).`);
