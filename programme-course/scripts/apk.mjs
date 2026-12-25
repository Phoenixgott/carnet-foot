/** Compile l'APK signé et le range dans livraison/. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
const racine = new URL('..', import.meta.url).pathname;
const { version } = JSON.parse(readFileSync(`${racine}package.json`, 'utf8'));
if (!existsSync(`${racine}cle.properties`)) console.warn('Attention : cle.properties absent, APK signé avec la clé de test (mise à jour par-dessus une autre version impossible).');
execFileSync('./gradlew', ['assembleRelease', '--console=plain', '-q'], { cwd: `${racine}android`, stdio: 'inherit' });
mkdirSync(`${racine}livraison`, { recursive: true });
const cible = `${racine}livraison/plan-course-2027-v${version}.apk`;
copyFileSync(`${racine}android/app/build/outputs/apk/release/app-release.apk`, cible);
console.log(`${cible} (${(statSync(cible).size / 1e6).toFixed(1)} Mo)`);
