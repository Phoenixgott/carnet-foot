/**
 * Éditeur de range de l'outil « Équité » (propriétaire : agent G).
 *   editRange({ title, initial }) → Promise<Map<classe, poids> | null>
 * Grille 13×13 à peindre du doigt + trois façons de la remplir : « Top X % », texte en notation, tableau préflop.
 */
import { type Combo } from "../core/cards";
import type { ChartCell, PreflopChart } from "../core/types";
import { ALL_CLASSES, classCombos, comboCount, parseRange, rangePercent, rangeToString, topRange } from "../core/ranges";
import { PREFLOP_CHARTS } from "../data/charts";
import { load, save } from "../data/storage";
import { h } from "../ui/dom";
import { pct, segmented } from "../ui/components";
import { handGrid } from "../ui/hand-grid";

export type Range = Map<string, number>;

export const RANGE_COLOR = "#d6604a";
const PARTIAL_BG = "#2b3832";

/** Fond d'une case de range (couleur pleine, ou remplie à proportion du poids). */
export function rangeCellBackground(w: number | undefined): string | undefined {
  if (!w || w <= 0) return undefined;
  if (w >= 0.999) return RANGE_COLOR;
  const p = (Math.min(w, 1) * 100).toFixed(0);
  return `linear-gradient(90deg, ${RANGE_COLOR} ${p}%, ${PARTIAL_BG} ${p}%)`;
}

/** Nombre de combinaisons (pondérées) d'une range. */
export function rangeComboCount(r: Range): number {
  let n = 0;
  for (const [label, w] of r) if (w > 0) n += comboCount(label) * Math.min(w, 1);
  return n;
}

/** Vrai si une main de la range n'est jouée qu'en partie (poids < 1). */
export function hasPartialWeights(r: Range): boolean {
  for (const w of r.values()) if (w > 0 && w < 0.999) return true;
  return false;
}

/**
 * Combinaisons d'une range en tenant compte des poids : une main jouée à 50 % n'apporte que la moitié
 * de ses combinaisons (choisies régulièrement parmi les couleurs). Le moteur d'équité ne connaît pas les poids.
 */
export function weightedRangeCombos(r: Range): Combo[] {
  const out: Combo[] = [];
  for (const [label, w] of r) {
    if (!(w > 0)) continue;
    const all = classCombos(label);
    if (w >= 0.999) {
      out.push(...all);
      continue;
    }
    const keep = Math.max(1, Math.round(all.length * w));
    for (let i = 0; i < keep; i++) out.push(all[Math.floor((i * all.length) / keep)]!);
  }
  return out;
}

/** Résumé court : « 15,1 % des mains (200 combinaisons) ». */
export function rangeSummary(r: Range): string {
  const n = Math.round(rangeComboCount(r));
  return `${pct(rangePercent(r))} des mains (${n} combinaison${n > 1 ? "s" : ""})`;
}

/** Fréquence totale jouée d'une case de tableau, pour les actions choisies. */
function chartCellWeight(cell: ChartCell | undefined, keys: Set<string>): number {
  if (cell === undefined) return 0;
  if (typeof cell === "string") return keys.has(cell) ? 1 : 0;
  let total = 0;
  for (const [k, v] of Object.entries(cell)) if (keys.has(k) && v > 0) total += v;
  return Math.min(1, total);
}

export function chartRange(chart: PreflopChart, keys: Set<string>): Range {
  const r: Range = new Map();
  for (const label of ALL_CLASSES) {
    const w = chartCellWeight(chart.hands[label], keys);
    if (w > 0) r.set(label, Math.round(w * 1000) / 1000);
  }
  return r;
}

type FillMode = "top" | "text" | "chart";

export interface EditRangeOptions {
  title: string;
  initial: Range;
}

export function editRange(opts: EditRangeOptions): Promise<Range | null> {
  const range: Range = new Map(opts.initial);
  let fill: FillMode = load<FillMode>("calc.rangeFill", "top");
  if (!["top", "text", "chart"].includes(fill)) fill = "top";

  return new Promise((resolve) => {
    let closed = false;
    const summary = h("div", { class: "calc-rg-summary" });
    const okBtn = h("button", { type: "button", class: "btn btn-primary", onclick: () => close(new Map(range)) }, "Valider");

    // ----- Grille à peindre -----
    let paintAdd: boolean | null = null;
    const grid = handGrid({
      drag: true,
      highlightTap: false,
      ariaLabel: "Range : glisse le doigt pour ajouter ou retirer des mains",
      cell: (label) => {
        const w = range.get(label);
        return { background: rangeCellBackground(w), title: w ? `${label} : dans la range${w < 0.999 ? ` (${Math.round(w * 100)} %)` : ""}` : `${label} : hors range` };
      },
      onTap: (label) => {
        if (paintAdd === null) paintAdd = !(range.get(label)! >= 0.999);
        if (paintAdd) range.set(label, 1);
        else range.delete(label);
        changed("grid");
      },
    });
    const resetPaint = () => { paintAdd = null; };
    grid.el.addEventListener("pointerdown", resetPaint, true);
    grid.el.addEventListener("keydown", resetPaint, true);

    // ----- Remplir : top X % -----
    const initialPct = Math.round(rangePercent(range) * 100);
    let topValue = initialPct > 0 ? initialPct : 20;
    const topLabel = h("strong", { class: "calc-rg-topval" });
    const slider = h("input", {
      type: "range",
      min: "1",
      max: "100",
      step: "1",
      value: String(topValue),
      class: "calc-slider",
      "aria-label": "Pourcentage des meilleures mains",
      oninput: () => applyTop(Number(slider.value)),
    }) as HTMLInputElement;
    function applyTop(v: number): void {
      topValue = v;
      slider.value = String(v);
      const r = topRange(v / 100);
      range.clear();
      for (const [k, w] of r) range.set(k, w);
      changed("top");
    }
    const quick = h(
      "div",
      { class: "calc-chips" },
      [5, 10, 15, 25, 40, 60].map((v) => h("button", { type: "button", class: "calc-chip", onclick: () => applyTop(v) }, `${v} %`)),
    );
    const topBox = h(
      "div",
      { class: "stack" },
      h("div", { class: "row" }, h("span", null, "Les meilleures mains :"), topLabel),
      slider,
      quick,
      h("p", { class: "muted small" }, "Classement des 169 mains selon leur force contre une main au hasard. Un joueur serré joue ~15 %, un joueur large 30 % ou plus."),
    );

    // ----- Remplir : texte -----
    const textErr = h("p", { class: "calc-error", role: "alert" });
    const textarea = h("textarea", {
      class: "calc-rg-text",
      rows: 3,
      spellcheck: false,
      autocapitalize: "off",
      autocomplete: "off",
      placeholder: "Ex. : 22+, A2s+, KTs+, QJs, AJo+, KQo",
    }) as HTMLTextAreaElement;
    const applyText = () => {
      try {
        const r = parseRange(textarea.value);
        range.clear();
        for (const [k, w] of r) if (w > 0) range.set(k, w);
        textErr.textContent = "";
        changed("text");
      } catch (e) {
        textErr.textContent = e instanceof Error ? e.message : String(e);
      }
    };
    const textBox = h(
      "div",
      { class: "stack" },
      textarea,
      textErr,
      h("button", { type: "button", class: "btn btn-secondary", onclick: applyText }, "Appliquer ce texte"),
      h("p", { class: "muted small" }, "Notation : « QQ+ » = QQ, KK, AA ; « A2s+ » = as assortis ; « 22-55 » ; « KQo » = dépareillée ; « 76s:0.5 » = jouée une fois sur deux."),
    );

    // ----- Remplir : tableau préflop -----
    let chart: PreflopChart = PREFLOP_CHARTS.find((c) => c.id === load("calc.rangeChart", "")) ?? PREFLOP_CHARTS[0]!;
    const select = h("select", { class: "calc-rg-select", "aria-label": "Tableau préflop", onchange: () => { chart = PREFLOP_CHARTS.find((c) => c.id === select.value) ?? chart; save("calc.rangeChart", chart.id); keys = new Set(chart.actions.filter((a) => a.key !== "fold").map((a) => a.key)); drawActions(); applyChart(); } }) as HTMLSelectElement;
    const groups = new Map<string, PreflopChart[]>();
    for (const c of PREFLOP_CHARTS) groups.set(c.group, [...(groups.get(c.group) ?? []), c]);
    for (const [g, list] of groups) {
      select.appendChild(h("optgroup", { label: g }, list.map((c) => h("option", { value: c.id }, c.title))));
    }
    select.value = chart.id;
    let keys = new Set(chart.actions.filter((a) => a.key !== "fold").map((a) => a.key));
    const actionsBox = h("div", { class: "calc-rg-actions" });
    function drawActions(): void {
      actionsBox.replaceChildren(
        ...chart.actions.filter((a) => a.key !== "fold").map((a) => {
          const cb = h("input", { type: "checkbox", checked: keys.has(a.key), onchange: () => { if (cb.checked) keys.add(a.key); else keys.delete(a.key); applyChart(); } }) as HTMLInputElement;
          return h("label", { class: "calc-rg-action" }, cb, h("span", { class: "calc-swatch", style: { background: a.color } }), a.label);
        }),
      );
    }
    function applyChart(): void {
      const r = chartRange(chart, keys);
      range.clear();
      for (const [k, w] of r) range.set(k, w);
      changed("chart");
    }
    drawActions();
    const chartBox = h(
      "div",
      { class: "stack" },
      select,
      h("div", { class: "muted small" }, "Actions comptées dans la range :"),
      actionsBox,
      h("button", { type: "button", class: "btn btn-secondary", onclick: applyChart }, "Utiliser ce tableau"),
      h("p", { class: "muted small" }, "Exemple : la range d'ouverture d'un joueur au bouton. Les mains jouées en partie sont comptées en partie."),
    );

    const boxes: Record<FillMode, HTMLElement> = { top: topBox, text: textBox, chart: chartBox };
    const fillHost = h("div", { class: "calc-rg-fill" });
    const showFill = (m: FillMode) => {
      fill = m;
      save("calc.rangeFill", m);
      fillHost.replaceChildren(boxes[m]);
    };
    showFill(fill);

    function changed(source: "grid" | "top" | "text" | "chart" | "init"): void {
      grid.refresh();
      summary.replaceChildren(
        h("strong", null, range.size ? rangeSummary(range) : "Range vide"),
        h("span", { class: "muted small" }, range.size ? " · glisse le doigt sur la grille pour ajouter ou retirer des mains" : " · touche des cases ou utilise un remplissage ci-dessous"),
      );
      topLabel.textContent = `${topValue} %`;
      if (source !== "text") {
        textarea.value = range.size ? rangeToString(range) : "";
        textErr.textContent = "";
      }
      okBtn.disabled = range.size === 0;
    }
    changed("init");

    const sheet = h(
      "div",
      { class: "cpk-sheet calc-rg-sheet", role: "dialog", "aria-modal": "true", "aria-label": opts.title },
      h(
        "div",
        { class: "cpk-head" },
        h("h2", { class: "cpk-title" }, opts.title),
        h("button", { type: "button", class: "cpk-close", "aria-label": "Fermer sans valider", onclick: () => close(null) }, "×"),
      ),
      h(
        "div",
        { class: "calc-rg-body" },
        summary,
        grid.el,
        h(
          "div",
          { class: "row calc-rg-quick" },
          h("button", { type: "button", class: "calc-chip", onclick: () => { range.clear(); changed("grid"); } }, "Vider"),
          h("button", { type: "button", class: "calc-chip", onclick: () => { for (const l of ALL_CLASSES) range.set(l, 1); changed("grid"); } }, "Toutes les mains"),
        ),
        h("div", { class: "calc-label" }, "Remplir avec"),
        segmented<FillMode>(
          [
            { value: "top", label: "Top %" },
            { value: "text", label: "Texte" },
            { value: "chart", label: "Tableau" },
          ],
          fill,
          showFill,
        ),
        fillHost,
      ),
      h("div", { class: "cpk-foot" }, h("button", { type: "button", class: "btn btn-ghost", onclick: () => close(null) }, "Annuler"), okBtn),
    );
    const backdrop = h("div", { class: "cpk-backdrop", onclick: (e: Event) => { if (e.target === backdrop) close(null); } }, sheet);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(null);
      }
    };
    const onRoute = () => close(null);
    function close(r: Range | null): void {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("hashchange", onRoute);
      backdrop.classList.remove("cpk-open");
      setTimeout(() => backdrop.remove(), 180);
      resolve(r);
    }
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("hashchange", onRoute);
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add("cpk-open"));
  });
}
