/**
 * Construction de Poker Coach.
 *   node scripts/build.mjs           → dist/ (index.html, app.js, app.css, fichiers de public/)
 *   node scripts/build.mjs --watch   → reconstruit à chaque modification
 * Le bundle est un script classique (IIFE) pour fonctionner aussi bien dans un navigateur
 * que dans la WebView Android (chargement depuis les assets de l'APK).
 */
import * as esbuild from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(RACINE, "dist");
const pkg = JSON.parse(await fs.readFile(path.join(RACINE, "package.json"), "utf8"));
const watch = process.argv.includes("--watch");

const options = {
  entryPoints: { app: path.join(RACINE, "src/main.ts") },
  bundle: true,
  outdir: DIST,
  format: "iife",
  target: ["es2020", "chrome80"],
  minify: !watch,
  sourcemap: watch ? "inline" : false,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  loader: { ".svg": "text" },
  logLevel: "info",
};

async function copierPublic() {
  await fs.cp(path.join(RACINE, "public"), DIST, { recursive: true });
}

await fs.rm(DIST, { recursive: true, force: true });
await fs.mkdir(DIST, { recursive: true });
if (watch) {
  const ctx = await esbuild.context({ ...options, plugins: [{ name: "public", setup(b) { b.onEnd(copierPublic); } }] });
  await ctx.watch();
  console.log("Surveillance active (Ctrl+C pour arrêter).");
} else {
  await esbuild.build(options);
  await copierPublic();
  console.log(`Poker Coach ${pkg.version} construit dans dist/`);
}
