import { useEffect, useRef, useState } from 'react';
import { CONFIG, NOM_APP, PERSONNAGE } from '../config';
import { formatDate } from '../moteur/dates';

const DUREE = 7200; // ms
const L = 144; // largeur logique : gros pixels, comme sur une vieille console

const melange = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i]! - x) * t)).join()})`;
const borne = (x: number) => Math.min(1, Math.max(0, x));

/** Dessine une image de l'intro. t va de 0 à 1. */
function dessiner(g: CanvasRenderingContext2D, H: number, t: number): void {
  const sol = Math.round(H * 0.66);
  const lac = borne((t - 0.45) / 0.2); // 0 = ville, 1 = lac
  // Ciel par bandes : aube sur Rome, matin clair sur le lac
  for (let i = 0; i < 8; i++) {
    g.fillStyle = melange(
      [28 + i * 24, 26 + i * 12, 66 + i * 4],
      [70 + i * 18, 140 + i * 13, 190 + i * 7], lac);
    g.fillRect(0, Math.floor((sol / 8) * i), L, Math.ceil(sol / 8) + 1);
  }
  // Soleil
  g.fillStyle = '#F2B32A';
  const sy = sol - 22 - t * 50;
  for (let y = -11; y <= 11; y++) { const w = Math.floor(Math.sqrt(121 - y * y)); g.fillRect(104 - w, Math.round(sy + y), w * 2, 1); }

  const avance = t * 520;
  // Ville : immeubles, pins parasols, arcades du Colisée. Elle sort par la gauche.
  const ville = -avance * 0.55;
  const h = (i: number) => 18 + ((i * 37) % 23);
  for (let i = 0; i < 15; i++) {
    const x = Math.round(ville * 0.85 + i * 17);
    if (x < -20 || x > L) continue;
    g.fillStyle = '#5A2A45'; g.fillRect(x, sol - h(i) - 8, 15, h(i) + 8);
  }
  const col = Math.round(ville + 40);
  g.fillStyle = '#8E3B3A'; g.fillRect(col, sol - 34, 62, 34);
  g.fillStyle = '#A94A3E'; g.fillRect(col, sol - 48, 36, 14);
  g.fillStyle = '#3A1C3C';
  for (let r = 0; r < 3; r++) for (let i = 0; i < (r === 2 ? 5 : 9); i++) g.fillRect(col + 3 + i * 7, sol - 12 - r * 15, 3, 8);
  for (const px of [118, 150, 196]) {
    const x = Math.round(ville + px);
    g.fillStyle = '#3A1C3C'; g.fillRect(x, sol - 26, 2, 26);
    g.fillStyle = '#2F5D46'; g.fillRect(x - 8, sol - 31, 18, 6); g.fillRect(x - 5, sol - 34, 12, 3);
  }
  // Lac : l'eau remplace la ville au second plan
  const bord = Math.round(L * 1.15 - lac * L * 1.3);
  if (lac > 0) {
    g.fillStyle = '#2F7D5A'; g.fillRect(bord, sol - 17, L * 2, 6);
    for (let i = 0; i < 12; i++) { const x = Math.round(bord + 6 + i * 19 - t * 30); if (x >= bord) { g.fillStyle = '#1F5E48'; g.fillRect(x, sol - 23 - (i % 3) * 3, 8, 10 + (i % 3) * 3); } }
    g.fillStyle = '#1F7FB8'; g.fillRect(bord, sol - 12, L * 2, 12);
    g.fillStyle = '#A9DCEB';
    for (let i = 0; i < 14; i++) { const x = Math.round(((i * 41 + t * 160) % (L + 40)) - 20); if (x > bord) g.fillRect(x, sol - 10 + (i % 4) * 3, 7, 1); }
  }
  // Route
  g.fillStyle = '#16213A'; g.fillRect(0, sol, L, H - sol);
  g.fillStyle = '#F2B32A';
  for (let i = -1; i < 8; i++) g.fillRect(Math.round(i * 26 - ((avance * 1.6) % 26)), sol + 9, 13, 2);

  // Coureur : silhouette articulée
  const x = Math.round(-12 + borne(t / 0.92) * 92);
  const p = t * 62;
  const y = sol + 3 - Math.round(Math.abs(Math.sin(p)) * 3);
  const membre = (x0: number, y0: number, a1: number, l1: number, a2: number, l2: number, e: number, c: string) => {
    g.fillStyle = c;
    const x1 = x0 + Math.sin(a1) * l1; const y1 = y0 + Math.cos(a1) * l1;
    for (let k = 0; k <= 10; k++) {
      g.fillRect(Math.round(x0 + ((x1 - x0) * k) / 10), Math.round(y0 + ((y1 - y0) * k) / 10), e, e);
      g.fillRect(Math.round(x1 + (Math.sin(a2) * l2 * k) / 10), Math.round(y1 + (Math.cos(a2) * l2 * k) / 10), e, e);
    }
  };
  const encre = '#0B1020'; const loin = '#2A3350';
  const jambe = (phase: number, c: string) => { const a = Math.sin(phase) * 0.95 + 0.15; membre(x, y - 16, a, 8, a - 0.35 - Math.max(0, Math.cos(phase)) * 1.3, 9, 3, c); };
  const bras = (phase: number, c: string) => { const a = Math.sin(phase) * 0.9; membre(x + 2, y - 27, a, 6, a + 1.4, 6, 2, c); };
  bras(p, loin); jambe(p + Math.PI, loin);
  g.fillStyle = encre; g.fillRect(x, y - 28, 5, 13); g.fillRect(x + 1, y - 29, 5, 6);
  g.fillStyle = '#F2B32A'; g.fillRect(x, y - 24, 6, 4); // dossard
  g.fillStyle = encre; g.fillRect(x + 2, y - 36, 6, 7); g.fillRect(x + 1, y - 35, 8, 5);
  g.fillStyle = '#E0525C'; g.fillRect(x + 1, y - 34, 8, 1); g.fillRect(x - 2, y - 34, 3, 1); // bandeau
  jambe(p, encre); bras(p + Math.PI, encre);
  // La tulipe de Krikri, plantée dans le bandeau
  const b = Math.round(Math.sin(p * 2)); // elle se balance
  g.fillStyle = '#3FA35F'; g.fillRect(x + 4, y - 42, 1, 6); g.fillRect(x + 2, y - 40, 2, 1); g.fillRect(x + 5, y - 39, 2, 1);
  g.fillStyle = '#E8354A'; g.fillRect(x + 2 + b, y - 47, 6, 5); g.fillRect(x + 2 + b, y - 49, 1, 2); g.fillRect(x + 4 + b, y - 49, 2, 2); g.fillRect(x + 7 + b, y - 49, 1, 2);
  g.fillStyle = '#FF8A94'; g.fillRect(x + 3 + b, y - 46, 1, 3);
}

export function Intro({ onFin }: { onFin: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fini, setFini] = useState(false);
  const fin = useRef(onFin);
  fin.current = onFin;

  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const H = Math.max(180, Math.round((L * window.innerHeight) / window.innerWidth));
    c.width = L; c.height = H;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dessiner(g, H, 0.8); setFini(true);
      return;
    }
    let id = 0; let debut = 0;
    const boucle = (ts: number) => {
      debut ||= ts;
      const t = Math.min(1, (ts - debut) / DUREE);
      dessiner(g, H, t);
      if (t < 1) id = requestAnimationFrame(boucle);
      else setFini(true);
    };
    id = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="intro">
      <canvas ref={ref} aria-hidden="true" />
      <button type="button" className="intro-passer" onClick={() => fin.current()}>Passer</button>
      <h1>{NOM_APP.split(' ').map((m, i) => <span key={m} style={{ animationDelay: `${0.25 + i * 0.3}s` }}>{m}</span>)}</h1>
      <div className="intro-bas">
        <p className="intro-heros">{PERSONNAGE.prenom}, alias <b>{PERSONNAGE.alias}</b></p>
        <p className="intro-niveau"><span>Niveau 1</span><span className="intro-barre"><i /></span></p>
        <p className="intro-message">Niveau 1 débloqué : départ le {formatDate(CONFIG.debut)}</p>
        <button type="button" className={`principal ${fini ? '' : 'cache'}`} tabIndex={fini ? 0 : -1} onClick={() => fin.current()}>Commencer</button>
      </div>
    </div>
  );
}
