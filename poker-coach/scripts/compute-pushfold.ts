/**
 * Calcul des tableaux « tapis ou passe » — propriétaire : agent I.
 *
 *   npx tsx scripts/compute-pushfold.ts                 → tout recalculer (≈ 6 min sur 4 cœurs : 3,5 min d'équité + 2,5 min de Nash)
 *   npx tsx scripts/compute-pushfold.ts --boards 640000 → plus de tableaux tirés (plus précis, plus long)
 *   npx tsx scripts/compute-pushfold.ts --reuse-equity  → garder la matrice d'équité déjà enregistrée
 *
 * Étape 1 — matrice d'équité préflop 169 × 169 (Monte-Carlo « tous contre tous ») :
 *   on tire un tableau de 5 cartes au hasard, on évalue les 1 081 mains de départ compatibles avec ce
 *   tableau, puis on compare TOUTES les paires de mains sans carte commune (≈ 500 000 duels par tableau).
 *   Chaque classe contre chaque classe reçoit ainsi un échantillon pondéré exactement comme il faut
 *   (uniforme sur les triplets main A, main B, tableau compatibles). Le travail est réparti sur
 *   plusieurs processus. Écart-type ≈ 0,5 / √(tableaux) par duel de classes (≈ 0,1 point avec 320 000).
 *
 * Étape 2 — équilibres de Nash (src/core/pushfold-nash.ts), en EV de jetons, sans ICM :
 *   - tête-à-tête SB (tapis ou passe) contre BB (suivre ou passer), tapis de 1 à 20 BB par pas de 0,1 ;
 *   - modèle approché pour UTG / MP / CO / BTN (le premier qui suit ferme l'action), pas de 0,5 BB ;
 *   chaque fois sans ante et avec ante de grosse blinde (1 BB payée par la BB).
 *
 * Résultat : src/data/pushfold-data.ts (matrice compacte + seuils en dixièmes de BB).
 */
import { fork } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CARD_HI, CARD_LO, evaluatePacked } from "../src/core/evaluator";
import { ALL_CLASSES, handClass } from "../src/core/ranges";
import {
  type CallerSpec,
  type Strategy,
  NUM_CLASSES,
  decodeEquity,
  encodeEquity,
  percentAtStack,
  solvePushVsCallers,
  strategyPercent,
  thresholdsFrom,
} from "../src/core/pushfold-nash";

const N = NUM_CLASSES;
const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), "..");
const OUT = path.join(ROOT, "src/data/pushfold-data.ts");

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

/* ------------------------------------------------------------------ */
/* Étape 1 : équité (processus enfant)                                 */
/* ------------------------------------------------------------------ */

interface Accum {
  wins: number[]; // 2 × victoires + partages, orienté (classe i, classe j)
  count: number[]; // nombre de duels
}

function equityWorker(seed: number, boards: number): Accum {
  const H1: number[] = [];
  const H2: number[] = [];
  const HC: number[] = [];
  const idx = new Map(ALL_CLASSES.map((c, i) => [c, i] as const));
  for (let a = 0; a < 52; a++) {
    for (let b = a + 1; b < 52; b++) {
      H1.push(a);
      H2.push(b);
      HC.push(idx.get(handClass([a, b]))!);
    }
  }
  const NH = H1.length;
  const pi: number[] = [];
  const pj: number[] = [];
  for (let i = 0; i < NH; i++) {
    for (let j = i + 1; j < NH; j++) {
      if (H1[i] === H1[j] || H1[i] === H2[j] || H2[i] === H1[j] || H2[i] === H2[j]) continue;
      pi.push(i);
      pj.push(j);
    }
  }
  const NP = pi.length;
  const PI = Int32Array.from(pi);
  const PJ = Int32Array.from(pj);
  const PC = new Int32Array(NP);
  for (let p = 0; p < NP; p++) PC[p] = HC[PI[p]!]! * N + HC[PJ[p]!]!;
  const L1 = Int32Array.from(H1);
  const L2 = Int32Array.from(H2);

  const W = new Float64Array(N * N);
  const C = new Float64Array(N * N);
  const score = new Int32Array(NH);
  const onBoard = new Uint8Array(52);
  const deck = Array.from({ length: 52 }, (_, i) => i);
  // xorshift32 (graine différente par processus).
  let s = seed >>> 0 || 1;
  const rnd = (): number => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  const t0 = Date.now();
  for (let it = 0; it < boards; it++) {
    for (let k = 0; k < 5; k++) {
      const r = k + Math.floor(rnd() * (52 - k));
      const t = deck[k]!;
      deck[k] = deck[r]!;
      deck[r] = t;
    }
    onBoard.fill(0);
    let lo = 0;
    let hi = 0;
    for (let k = 0; k < 5; k++) {
      const c = deck[k]!;
      lo |= CARD_LO[c]!;
      hi |= CARD_HI[c]!;
      onBoard[c] = 1;
    }
    for (let i = 0; i < NH; i++) {
      const a = L1[i]!;
      const b = L2[i]!;
      score[i] = onBoard[a] || onBoard[b] ? -1 : evaluatePacked(lo | CARD_LO[a]! | CARD_LO[b]!, hi | CARD_HI[a]! | CARD_HI[b]!);
    }
    for (let p = 0; p < NP; p++) {
      const si = score[PI[p]!]!;
      if (si < 0) continue;
      const sj = score[PJ[p]!]!;
      if (sj < 0) continue;
      const c = PC[p]!;
      C[c]!++;
      if (si > sj) W[c]! += 2;
      else if (si === sj) W[c]! += 1;
    }
    if (seed % 1000 === 1 && it > 0 && it % 5000 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`  … ${it} / ${boards} tableaux (processus 1), ${el.toFixed(0)} s, reste ≈ ${((el / it) * (boards - it)).toFixed(0)} s`);
    }
  }
  return { wins: Array.from(W), count: Array.from(C) };
}

async function computeEquity(boards: number, workers: number): Promise<Float64Array> {
  const per = Math.ceil(boards / workers);
  console.log(`Équité : ${per * workers} tableaux tirés, ${workers} processus…`);
  const parts = await Promise.all(
    Array.from({ length: workers }, (_, w) =>
      new Promise<Accum>((resolve, reject) => {
        const child = fork(SELF, ["--equity-worker", String(w * 1000 + 1 + 7919 * w), String(per)], { execArgv: process.execArgv });
        child.on("message", (m) => resolve(m as Accum));
        child.on("error", reject);
        child.on("exit", (code) => {
          if (code !== 0) reject(new Error(`processus ${w} terminé avec le code ${code}`));
        });
      }),
    ),
  );
  const W = new Float64Array(N * N);
  const C = new Float64Array(N * N);
  for (const p of parts) {
    for (let i = 0; i < N * N; i++) {
      W[i]! += p.wins[i]!;
      C[i]! += p.count[i]!;
    }
  }
  const eq = new Float64Array(N * N);
  for (let a = 0; a < N; a++) {
    for (let b = 0; b < N; b++) {
      // Duels (a, b) comptés dans les deux orientations selon l'ordre des mains : on les réunit.
      const ab = a * N + b;
      const ba = b * N + a;
      const n = a === b ? C[ab]! : C[ab]! + C[ba]!;
      const w = a === b ? n : W[ab]! + (2 * C[ba]! - W[ba]!);
      eq[ab] = n > 0 ? w / (2 * n) : 0.5;
    }
  }
  let minN = Infinity;
  for (let i = 0; i < N * N; i++) minN = Math.min(minN, C[i]! + C[(i % N) * N + Math.floor(i / N)]!);
  console.log(`  plus petit échantillon d'un duel de classes : ${minN} duels`);
  return eq;
}

/* ------------------------------------------------------------------ */
/* Étape 2 : Nash                                                      */
/* ------------------------------------------------------------------ */

interface Scenario {
  key: string; // ex. "sb", "btn"
  behind: number; // joueurs encore à parler derrière celui qui fait tapis
  heroBlind: number;
  step: number;
}

const SCENARIOS: Scenario[] = [
  { key: "sb", behind: 1, heroBlind: 0.5, step: 0.1 },
  { key: "btn", behind: 2, heroBlind: 0, step: 0.5 },
  { key: "co", behind: 3, heroBlind: 0, step: 0.5 },
  { key: "mp", behind: 5, heroBlind: 0, step: 0.5 },
  { key: "utg", behind: 8, heroBlind: 0, step: 0.5 },
];

function callersFor(behind: number): CallerSpec[] {
  if (behind === 1) return [{ blind: 1 }];
  return [...Array.from({ length: behind - 2 }, () => ({ blind: 0 })), { blind: 0.5 }, { blind: 1 }];
}

function stacksFor(step: number): number[] {
  const out: number[] = [];
  for (let i = 0; ; i++) {
    const s = Math.round((1 + i * step) * 10) / 10;
    if (s > 20 + 1e-9) break;
    out.push(s);
  }
  return out;
}

interface ScenarioResult {
  push: Float64Array; // seuils
  call: Float64Array; // seuils de la BB
  pushPct: Map<number, number>;
  callPct: Map<number, number>;
  maxExploit: number;
  gaps: string[];
}

function runScenario(eq: Float64Array, sc: Scenario, ante: number): ScenarioResult {
  const stacks = stacksFor(sc.step);
  const callers = callersFor(sc.behind);
  const pushes: Strategy[] = [];
  const bbCalls: Strategy[] = [];
  const pushMargins: Float64Array[] = [];
  const callMargins: Float64Array[] = [];
  const pushPct = new Map<number, number>();
  const callPct = new Map<number, number>();
  let warm: { push: Strategy; calls: Strategy[] } | undefined;
  let maxExploit = 0;
  for (const S of stacks) {
    const sol = solvePushVsCallers(eq, S, ante, callers, sc.heroBlind, { maxIterations: 6000, tolerance: 2e-5, warmStart: warm });
    warm = { push: sol.push, calls: sol.calls };
    maxExploit = Math.max(maxExploit, sol.exploitability);
    const bb = sol.calls[sol.calls.length - 1]!;
    pushes.push(Float64Array.from(sol.push));
    bbCalls.push(Float64Array.from(bb));
    pushMargins.push(Float64Array.from(sol.pushEV, (v) => v + sc.heroBlind));
    callMargins.push(Float64Array.from(sol.callEVs[sol.callEVs.length - 1]!, (v) => v + 1));
    pushPct.set(S, strategyPercent(sol.push));
    callPct.set(S, strategyPercent(bb));
  }
  // Mains jouées de façon non monotone (trou : jouée, puis passée, puis de nouveau jouée).
  const gaps: string[] = [];
  for (const [name, list, margins] of [["tapis", pushes, pushMargins], ["appel BB", bbCalls, callMargins]] as const) {
    for (let h = 0; h < N; h++) {
      const played = list.map((s) => s[h]! >= 0.5);
      const first = played.indexOf(false);
      if (first >= 0 && played.slice(first).some(Boolean)) {
        const back = played.lastIndexOf(true);
        let worst = 0;
        for (let i = first; i < back; i++) if (!played[i]) worst = Math.min(worst, margins[i]![h]!);
        gaps.push(`${name} ${ALL_CLASSES[h]} (passée dès ${stacks[first]} BB, rejouée jusqu'à ${stacks[back]} BB, perte max ${(-worst).toFixed(3)} BB)`);
      }
    }
  }
  return {
    push: thresholdsFrom(stacks, pushes, pushMargins),
    call: thresholdsFrom(stacks, bbCalls, callMargins),
    pushPct,
    callPct,
    maxExploit,
    gaps,
  };
}

/* ------------------------------------------------------------------ */
/* Programme principal                                                 */
/* ------------------------------------------------------------------ */

async function main(): Promise<void> {
  const t0 = Date.now();
  const boards = Number(arg("--boards") ?? 320_000);
  const workers = Number(arg("--workers") ?? Math.max(1, Math.min(8, os.cpus().length)));

  let eq: Float64Array;
  let equityInfo: { boards: number; seconds: number };
  if (process.argv.includes("--reuse-equity")) {
    const mod = (await import("../src/data/pushfold-data")) as typeof import("../src/data/pushfold-data");
    eq = decodeEquity(mod.PF_EQUITY);
    equityInfo = { boards: mod.PF_INFO.boards, seconds: mod.PF_INFO.equitySeconds };
    console.log(`Équité reprise de ${path.relative(ROOT, OUT)} (${equityInfo.boards} tableaux).`);
  } else {
    eq = await computeEquity(boards, workers);
    equityInfo = { boards: Math.ceil(boards / workers) * workers, seconds: Math.round((Date.now() - t0) / 1000) };
    console.log(`  terminé en ${equityInfo.seconds} s`);
  }
  // On arrondit comme dans le fichier, pour que les seuils soient reproductibles depuis le fichier.
  const encoded = encodeEquity(eq);
  eq = decodeEquity(encoded);
  const show = (a: string, b: string) => {
    const i = ALL_CLASSES.indexOf(a);
    const j = ALL_CLASSES.indexOf(b);
    return `${a} vs ${b} : ${(eq[i * N + j]! * 100).toFixed(2)} %`;
  };
  console.log("  repères : " + [show("AA", "KK"), show("AKo", "QQ"), show("AKs", "22"), show("JTs", "AKo"), show("A5s", "KQo"), show("72o", "32o")].join(" · "));

  const t1 = Date.now();
  const results: Record<string, number[]> = {};
  const summary: string[] = [];
  for (const ante of [0, 1]) {
    for (const sc of SCENARIOS) {
      const ts = Date.now();
      const r = runScenario(eq, sc, ante);
      const tag = `${sc.key}-${ante ? "ante" : "noante"}`;
      results[`push-${tag}`] = Array.from(r.push, (v) => Math.round(v * 10));
      results[`call-${tag}`] = Array.from(r.call, (v) => Math.round(v * 10));
      const line = [5, 10, 15, 20]
        .map((s) => `${s} BB : tapis ${(percentAtStack(r.push, s) * 100).toFixed(1)} % / appel BB ${(percentAtStack(r.call, s) * 100).toFixed(1)} %`)
        .join(" | ");
      const msg = `${sc.key.toUpperCase()} ${ante ? "avec ante" : "sans ante"} (${((Date.now() - ts) / 1000).toFixed(1)} s, exploitabilité max ${r.maxExploit.toExponential(1)} BB) : ${line}`;
      console.log(msg);
      summary.push(msg);
      if (r.gaps.length) console.log(`   trous : ${r.gaps.slice(0, 12).join(" ; ")}${r.gaps.length > 12 ? ` … (+${r.gaps.length - 12})` : ""}`);
    }
  }
  const nashSeconds = Math.round((Date.now() - t1) / 1000);
  console.log(`Nash : ${nashSeconds} s`);

  const lines: string[] = [];
  lines.push("/**");
  lines.push(" * FICHIER GÉNÉRÉ par scripts/compute-pushfold.ts — ne pas modifier à la main (propriétaire : agent I).");
  lines.push(" *");
  lines.push(" * PF_EQUITY : matrice d'équité préflop 169 × 169 (triangle supérieur, 3 symboles par valeur,");
  lines.push(" *   voir decodeEquity dans src/core/pushfold-nash.ts).");
  lines.push(" * PF_THRESHOLDS : pour chaque tableau, seuil de chaque classe (ordre ALL_CLASSES) en DIXIÈMES de BB :");
  lines.push(" *   la main est jouée à tous les tapis de 1 BB jusqu'à ce seuil ; 0 = jamais ; 200 = jusqu'à 20 BB ou plus.");
  lines.push(" */");
  lines.push("");
  lines.push(`export const PF_INFO = ${JSON.stringify({ boards: equityInfo.boards, equitySeconds: equityInfo.seconds, nashSeconds, generated: new Date().toISOString().slice(0, 10) })} as const;`);
  lines.push("");
  lines.push("/** Résumé du calcul (pour mémoire). */");
  lines.push("export const PF_SUMMARY: readonly string[] = [");
  for (const s of summary) lines.push(`  ${JSON.stringify(s)},`);
  lines.push("];");
  lines.push("");
  lines.push("export const PF_THRESHOLDS: Readonly<Record<string, readonly number[]>> = {");
  for (const [k, v] of Object.entries(results)) lines.push(`  ${JSON.stringify(k)}: [${v.join(",")}],`);
  lines.push("};");
  lines.push("");
  lines.push("export const PF_EQUITY =");
  const CH = 160;
  for (let i = 0; i < encoded.length; i += CH) {
    lines.push(`  "${encoded.slice(i, i + CH)}"${i + CH >= encoded.length ? ";" : " +"}`);
  }
  lines.push("");
  fs.writeFileSync(OUT, lines.join("\n"));
  console.log(`Écrit : ${path.relative(ROOT, OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(0)} Ko), total ${Math.round((Date.now() - t0) / 1000)} s`);
}

if (process.argv[2] === "--equity-worker") {
  const res = equityWorker(Number(process.argv[3]), Number(process.argv[4]));
  process.send!(res, () => process.exit(0));
} else {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
