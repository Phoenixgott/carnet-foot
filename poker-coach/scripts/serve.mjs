/** Petit serveur statique : node scripts/serve.mjs <dossier> <port> */
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";

const dossier = path.resolve(process.argv[2] ?? "dist");
const port = Number(process.argv[3] ?? 4180);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };

http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let fichier = path.join(dossier, decodeURIComponent(url.pathname));
  if (!fichier.startsWith(dossier)) { res.writeHead(403).end(); return; }
  try {
    if ((await fs.stat(fichier)).isDirectory()) fichier = path.join(fichier, "index.html");
    const contenu = await fs.readFile(fichier);
    res.writeHead(200, { "Content-Type": types[path.extname(fichier)] ?? "application/octet-stream" }).end(contenu);
  } catch {
    res.writeHead(404).end("Introuvable");
  }
}).listen(port, () => console.log(`Poker Coach servi sur http://localhost:${port}`));
