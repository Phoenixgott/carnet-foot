/** Outil « Équité » de l'écran Calculs (propriétaire : agent G). */
import { type Card, type Combo, cardLabel } from "../core/cards";
import { type EquityResult, calcEquityAsync, isCancelledError } from "../core/equity";
import { ALL_CLASSES, rangeCombos, rangePercent, topRange } from "../core/ranges";
import { load, save } from "../data/storage";
import { h, mount } from "../ui/dom";
import { button, pct, segmented } from "../ui/components";
import { cardRow } from "../ui/card-view";
import { handGrid } from "../ui/hand-grid";
import { type CalcTool, cardsField, explain, intFr, pct0 } from "./calc-common";
import { type Range, editRange, hasPartialWeights, rangeCellBackground, rangeSummary, weightedRangeCombos } from "./calc-range";

type OppMode = "random" | "hand" | "range";
interface Opp {
  mode: OppMode;
  hand: Card[];
  range: Range;
}
interface EquityState {
  hero: Card[];
  board: Card[];
  opps: Opp[];
}

const STORE_KEY = "calc.equity";
const MAX_OPPS = 5;
/** Tirages Monte-Carlo : marge d'environ ± 0,3 %, en une à trois secondes sur un téléphone. */
const ITERATIONS = 100_000;

let allCombos: Combo[] | null = null;
function randomRange(): Combo[] {
  return (allCombos ??= rangeCombos(ALL_CLASSES));
}

function loadState(): EquityState {
  const raw = load<{ hero?: Card[]; board?: Card[]; opps?: { mode?: OppMode; hand?: Card[]; range?: [string, number][] }[] } | null>(STORE_KEY, null);
  const ok = (a: unknown): Card[] => (Array.isArray(a) ? a.filter((c) => Number.isInteger(c) && c >= 0 && c < 52) : []);
  const opps = (raw?.opps ?? []).slice(0, MAX_OPPS).map((o) => ({
    mode: o.mode === "hand" || o.mode === "range" ? o.mode : "random",
    hand: ok(o.hand).slice(0, 2),
    range: new Map((Array.isArray(o.range) ? o.range : []).filter((e) => ALL_CLASSES.includes(e[0]) && e[1] > 0)),
  })) as Opp[];
  const st: EquityState = { hero: ok(raw?.hero).slice(0, 2), board: ok(raw?.board).slice(0, 5), opps };
  if (![0, 3, 4, 5].includes(st.board.length)) st.board = [];
  if (st.opps.length === 0) st.opps.push({ mode: "random", hand: [], range: topRange(0.2) });
  return st;
}

function saveState(st: EquityState): void {
  save(STORE_KEY, { hero: st.hero, board: st.board, opps: st.opps.map((o) => ({ mode: o.mode, hand: o.hand, range: [...o.range] })) });
}

function oppShort(o: Opp): string {
  if (o.mode === "hand" && o.hand.length === 2) return o.hand.map(cardLabel).join(" ");
  if (o.mode === "range") return `range de ${pct(rangePercent(o.range))}`;
  if (o.mode === "hand") return "main à choisir";
  return "main au hasard";
}


export function equityTool(): CalcTool {
  const st = loadState();
  const root = h("div", { class: "calc-tool calc-equity" });
  let job: { cancel(): void } | null = null;
  let lastResult: { r: EquityResult; labels: string[] } | null = null;

  const used = (exclude?: Card[]): Card[] => {
    const all = [...st.hero, ...st.board, ...st.opps.flatMap((o) => (o.mode === "hand" ? o.hand : []))];
    return exclude ? all.filter((c) => !exclude.includes(c)) : all;
  };

  // ----- Ta main -----
  const heroField = cardsField({
    title: "Ta main",
    slots: 2,
    size: "lg",
    get: () => st.hero,
    set: (c) => { st.hero = c; changed(); },
    used: () => used(st.hero),
  });

  // ----- Tableau -----
  const boardField = cardsField({
    title: "Tableau (cartes communes)",
    slots: 5,
    counts: [0, 3, 4, 5],
    get: () => st.board,
    set: (c) => { st.board = c; changed(); },
    used: () => used(st.board),
    hint: "Aucune carte (avant le flop), 3 (flop), 4 (turn) ou 5 (river). Les cartes grisées sont déjà utilisées.",
  });
  const boardClear = h("button", { type: "button", class: "calc-chip", onclick: () => { st.board = []; boardField.refresh(); changed(); } }, "Effacer le tableau");
  const boardInfo = h("p", { class: "muted small calc-board-info" });

  // ----- Adversaires -----
  const oppsHost = h("div", { class: "calc-opps" });
  const addOpp = h("button", { type: "button", class: "btn btn-secondary btn-block", onclick: () => { if (st.opps.length < MAX_OPPS) { st.opps.push({ mode: "random", hand: [], range: topRange(0.2) }); drawOpps(); changed(); } } }, "+ Ajouter un adversaire");

  function drawOpps(): void {
    oppsHost.replaceChildren(...st.opps.map((o, i) => oppBlock(o, i)));
    addOpp.disabled = st.opps.length >= MAX_OPPS;
    addOpp.textContent = st.opps.length >= MAX_OPPS ? "5 adversaires au maximum" : "+ Ajouter un adversaire";
  }

  function oppBlock(o: Opp, i: number): HTMLElement {
    const body = h("div", { class: "calc-opp-body" });
    const drawBody = () => {
      if (o.mode === "random") {
        mount(body, h("p", { class: "muted small" }, "N'importe quelles deux cartes : c'est la façon la plus simple d'estimer la force de ta main."));
      } else if (o.mode === "hand") {
        const f = cardsField({
          title: `Main de l'adversaire ${i + 1}`,
          slots: 2,
          get: () => o.hand,
          set: (c) => { o.hand = c; changed(); },
          used: () => used(o.hand),
        });
        mount(body, h("div", { class: "row" }, f.el, h("span", { class: "muted small calc-grow" }, "Utile pour comparer deux mains précises, par exemple après un tapis.")));
      } else {
        const mini = handGrid({ mini: true, cell: (l) => ({ background: rangeCellBackground(o.range.get(l)) }), ariaLabel: "Aperçu de la range" });
        const open = async () => {
          const r = await editRange({ title: `Range de l'adversaire ${i + 1}`, initial: o.range });
          if (r) {
            o.range = r;
            drawBody();
            changed();
          }
        };
        mount(
          body,
          h(
            "div",
            { class: "calc-opp-range" },
            h("button", { type: "button", class: "calc-mini-grid", "aria-label": "Modifier la range", onclick: open }, mini.el),
            h(
              "div",
              { class: "stack calc-grow" },
              h("div", null, h("strong", null, rangeSummary(o.range))),
              hasPartialWeights(o.range) ? h("div", { class: "muted small" }, "Certaines mains ne sont jouées qu'en partie.") : null,
              button("Modifier la range", open, "secondary"),
            ),
          ),
        );
      }
    };
    drawBody();
    return h(
      "div",
      { class: "calc-opp" },
      h(
        "div",
        { class: "calc-opp-head" },
        h("strong", null, `Adversaire ${i + 1}`),
        st.opps.length > 1
          ? h("button", { type: "button", class: "calc-chip calc-chip-danger", onclick: () => { st.opps.splice(i, 1); drawOpps(); changed(); } }, "Retirer")
          : null,
      ),
      segmented<OppMode>(
        [
          { value: "random", label: "Au hasard" },
          { value: "hand", label: "Main précise" },
          { value: "range", label: "Range" },
        ],
        o.mode,
        (m) => {
          o.mode = m;
          if (m === "range" && o.range.size === 0) o.range = topRange(0.2);
          drawBody();
          changed();
        },
      ),
      body,
    );
  }

  // ----- Calcul -----
  const runBtn = h("button", { type: "button", class: "btn btn-primary btn-block", onclick: () => run() }, "Calculer l'équité");
  const stopBtn = h("button", { type: "button", class: "btn btn-danger", onclick: () => stop() }, "Arrêter");
  const progressHost = h("div", { class: "calc-progress hidden" });
  const resultHost = h("div", { class: "calc-result", "aria-live": "polite" });

  function stop(): void {
    job?.cancel();
  }

  function labels(): string[] {
    return ["Toi", ...st.opps.map((o, i) => `Adversaire ${i + 1} · ${oppShort(o)}`)];
  }

  function validate(): string | null {
    if (st.hero.length !== 2) return "Choisis d'abord les deux cartes de ta main.";
    for (let i = 0; i < st.opps.length; i++) {
      const o = st.opps[i]!;
      if (o.mode === "hand" && o.hand.length !== 2) return `Choisis les deux cartes de l'adversaire ${i + 1} (ou passe-le « au hasard »).`;
      if (o.mode === "range" && o.range.size === 0) return `La range de l'adversaire ${i + 1} est vide.`;
    }
    return null;
  }

  function run(): void {
    job?.cancel();
    const err = validate();
    if (err) {
      mount(resultHost, h("div", { class: "callout callout-warning" }, err));
      return;
    }
    const players: Combo[][] = [[[st.hero[0]!, st.hero[1]!]]];
    for (const o of st.opps) {
      if (o.mode === "random") players.push(randomRange());
      else if (o.mode === "hand") players.push([[o.hand[0]!, o.hand[1]!]]);
      else players.push(weightedRangeCombos(o.range));
    }
    const names = labels();
    const started = performance.now();
    const handle = calcEquityAsync({ players, board: st.board.slice(), iterations: ITERATIONS }, (r, done) => {
      if (job !== handle) return;
      setProgress(done);
      if (done < 1) drawResult(r, names, true);
    });
    job = handle;
    runBtn.disabled = true;
    setProgress(0);
    handle.promise.then(
      (r) => {
        if (job !== handle) return;
        job = null;
        lastResult = { r, labels: names };
        drawResult(r, names, false, performance.now() - started);
        endRun();
      },
      (e: unknown) => {
        if (job !== handle) return;
        job = null;
        endRun();
        if (isCancelledError(e)) {
          mount(resultHost, h("div", { class: "callout callout-info" }, "Calcul arrêté. Touche « Calculer l'équité » pour recommencer."));
        } else {
          mount(resultHost, h("div", { class: "callout callout-danger" }, e instanceof Error ? e.message : String(e)));
        }
      },
    );
  }

  // Construit une seule fois : recréer le bouton « Arrêter » à chaque étape ferait rater les touchers.
  const progressText = h("span");
  const progressFill = h("div", { class: "progress-fill tone-info" });
  mount(progressHost, h("div", { class: "calc-progress-top" }, progressText, stopBtn), h("div", { class: "progress" }, progressFill));
  function setProgress(done: number): void {
    progressHost.classList.remove("hidden");
    progressText.textContent = `Calcul en cours… ${Math.floor(done * 100)} %`;
    progressFill.style.width = `${(done * 100).toFixed(1)}%`;
  }

  function endRun(): void {
    runBtn.disabled = false;
    progressHost.classList.add("hidden");
  }

  function drawResult(r: EquityResult, names: string[], partial: boolean, ms?: number): void {
    const n = names.length;
    const hero = r.equity[0] ?? 0;
    const rows = names.map((name, i) =>
      h(
        "div",
        { class: ["calc-eq-row", i === 0 && "calc-eq-hero"] },
        h("div", { class: "calc-eq-line" }, h("span", { class: "calc-eq-name" }, name), h("strong", { class: "calc-eq-val" }, pct(r.equity[i] ?? 0))),
        h("div", { class: "calc-bar" }, h("div", { class: "calc-bar-fill", style: { width: `${((r.equity[i] ?? 0) * 100).toFixed(2)}%` } })),
        h("div", { class: "muted small" }, `Gagne ${pct(r.win[i] ?? 0)} · partage ${pct(r.tie[i] ?? 0)}`),
      ),
    );
    const margin = 1.96 * Math.sqrt((hero * (1 - hero)) / Math.max(1, r.samples));
    const method = r.exact
      ? `Calcul exact : les ${intFr(r.samples)} cas possibles ont tous été comptés.`
      : `Estimation sur ${intFr(r.samples)} tirages au hasard (précision d'environ ± ${pct(margin, 1)}).`;
    const target =
      st.opps.length > 1
        ? `ces ${st.opps.length} adversaires`
        : st.opps[0]!.mode === "random"
          ? "une main au hasard"
          : st.opps[0]!.mode === "hand"
            ? "cette main"
            : "cette range";
    const fair = 1 / n;
    const verdict =
      hero > fair + 0.03
        ? `C'est plus que ta part « normale » (${pct0(fair)} à ${n} joueurs) : tu es favori.`
        : hero < fair - 0.03
          ? `C'est moins que ta part « normale » (${pct0(fair)} à ${n} joueurs) : tu pars derrière.`
          : `C'est proche de ta part « normale » (${pct0(fair)} à ${n} joueurs) : situation équilibrée.`;
    const tieNote = (r.tie[0] ?? 0) > 0.005 ? " Les partages comptent pour leur part du pot." : "";
    mount(
      resultHost,
      h(
        "section",
        { class: ["panel", "calc-eq-result", partial && "calc-partial"] },
        h("h2", { class: "panel-title" }, partial ? "Résultat provisoire…" : "Résultat"),
        h("div", { class: "calc-eq-cards" }, st.hero.length === 2 ? cardRow(st.hero, "sm") : null, st.board.length ? h("span", { class: "muted small" }, " sur ") : null, st.board.length ? cardRow(st.board, "sm") : null),
        rows,
        partial
          ? null
          : h(
              "div",
              { class: "callout callout-tip calc-sentence" },
              h("strong", null, `Ta main gagne environ ${pct0(hero)} du temps contre ${target}.`),
              ` ${verdict}${tieNote}`,
            ),
        partial ? null : explain(`L'équité, c'est la part du pot que ta main remporte en moyenne si toutes les cartes sont abattues sans autre mise.`),
        h("p", { class: "muted small" }, partial ? "Le calcul continue…" : method + (ms !== undefined && ms >= 1000 ? ` Durée : ${(ms / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} s.` : "")),
      ),
    );
  }

  function changed(): void {
    saveState(st);
    boardInfo.textContent =
      st.board.length === 0 ? "Avant le flop : touche les emplacements pour ajouter un flop, une turn ou une river." : st.board.length === 3 ? "Au flop : 2 cartes à venir." : st.board.length === 4 ? "À la turn : 1 carte à venir." : "À la river : plus de carte à venir.";
    boardClear.classList.toggle("hidden", st.board.length === 0);
    if (job) {
      const j = job;
      job = null;
      j.cancel();
      endRun();
    }
    if (lastResult || resultHost.firstChild) {
      lastResult = null;
      mount(resultHost, h("p", { class: "muted small center" }, "Les cartes ont changé : touche « Calculer l'équité »."));
    }
  }

  mount(
    root,
    h(
      "section",
      { class: "panel" },
      h("h2", { class: "panel-title" }, "Ta main"),
      h("div", { class: "row" }, heroField.el, h("p", { class: "muted small calc-grow" }, "Touche les cartes pour les choisir.")),
    ),
    h("section", { class: "panel" }, h("h2", { class: "panel-title" }, "Adversaires"), oppsHost, addOpp),
    h("section", { class: "panel" }, h("h2", { class: "panel-title" }, "Tableau (facultatif)"), boardField.el, boardInfo, boardClear),
    runBtn,
    progressHost,
    resultHost,
  );
  drawOpps();
  changed();
  resultHost.replaceChildren();

  return {
    el: root,
    dispose: () => {
      const j = job;
      job = null;
      j?.cancel();
    },
  };
}
