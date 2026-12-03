/**
 * Graphiques faits main (SVG / HTML, sans bibliothèque) de l'écran Bankroll. Propriétaire : agent E.
 */
import { h } from "../ui/dom";
import { formatDateFR, monthLabel, type CurvePoint, type MonthSummary } from "../core/bankroll";
import { signedEuros } from "./bankroll-store";

const SVG_NS = "http://www.w3.org/2000/svg";

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...children: Node[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  children.forEach((c) => el.appendChild(c));
  return el;
}

/** Pas « rond » (1, 2, 5 × 10^n) pour environ `target` graduations. */
export function niceStep(range: number, target = 4): number {
  if (!(range > 0)) return 1;
  const raw = range / target;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
}

/** Montant court pour un axe : « 120 € », « −40 € », « 1,5 k€ ». */
function axisLabel(v: number): string {
  const sign = v < 0 ? "−" : "";
  const a = Math.abs(v);
  if (a >= 10_000) return `${sign}${Math.round(a / 1000)} k€`;
  if (a >= 1000) return `${sign}${(a / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} k€`;
  return `${sign}${a.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;
}

/**
 * Courbe des résultats cumulés. Toucher (ou survoler) le graphique affiche le détail de la session
 * la plus proche (ligne verticale + bulle).
 */
export function resultsCurve(points: CurvePoint[]): HTMLElement {
  const W = 360, H = 210, L = 54, R = 16, T = 16, B = 28;
  const values = points.map((p) => p.value);
  let lo = Math.min(0, ...values), hi = Math.max(0, ...values);
  if (hi - lo < 1) hi = lo + 1;
  const step = niceStep(hi - lo, 4);
  lo = Math.floor(lo / step - 1e-9) * step;
  hi = Math.ceil(hi / step + 1e-9) * step;
  const n = Math.max(1, points.length - 1);
  const x = (i: number) => L + ((W - L - R) * i) / n;
  const y = (v: number) => T + ((H - T - B) * (hi - v)) / (hi - lo);

  const grid = svg("g", { class: "br-chart-grid" });
  for (let v = lo; v <= hi + step / 2; v += step) {
    const yy = y(v);
    const zero = Math.abs(v) < step / 1000;
    grid.appendChild(svg("line", { x1: L, x2: W - R, y1: yy, y2: yy, class: zero ? "br-chart-zero" : "br-chart-gridline" }));
    const t = svg("text", { x: L - 6, y: yy + 4, "text-anchor": "end", class: "br-chart-axis" });
    t.textContent = axisLabel(zero ? 0 : v);
    grid.appendChild(t);
  }

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = `${path} L${x(points.length - 1).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;
  const last = points[points.length - 1]!;
  const lastX = x(points.length - 1), lastY = y(last.value);

  const endLabel = svg("text", {
    x: lastX - 8,
    y: lastY < T + 22 ? lastY + 20 : lastY - 10,
    "text-anchor": "end",
    class: "br-chart-endlabel",
  });
  endLabel.textContent = signedEuros(last.value);

  const xFirst = svg("text", { x: L, y: H - 8, "text-anchor": "start", class: "br-chart-axis" });
  xFirst.textContent = points.length > 1 ? "Départ" : "";
  const xLast = svg("text", { x: W - R, y: H - 8, "text-anchor": "end", class: "br-chart-axis" });
  xLast.textContent = points.length > 1 ? `Session ${last.index} · ${formatDateFR(last.date, false)}` : "";

  const cross = svg("line", { x1: 0, x2: 0, y1: T, y2: H - B, class: "br-chart-cross", visibility: "hidden" });
  const hoverDot = svg("circle", { r: 5, cx: 0, cy: 0, class: "br-chart-dot", visibility: "hidden" });

  const chart = svg(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, class: "br-chart-svg", role: "img", "aria-label": `Courbe de tes résultats cumulés : ${signedEuros(last.value)} après ${last.index} sessions.` },
    grid,
    svg("path", { d: area, class: "br-chart-area" }),
    svg("path", { d: path, class: "br-chart-line" }),
    xFirst,
    xLast,
    cross,
    svg("circle", { cx: lastX, cy: lastY, r: 4.5, class: "br-chart-dot" }),
    endLabel,
    hoverDot,
  );

  const tip = h("div", { class: "br-chart-tip", hidden: true });
  const wrap = h("div", { class: "br-chart" }, chart, tip);

  const show = (clientX: number) => {
    const box = chart.getBoundingClientRect();
    if (box.width === 0) return;
    const vx = ((clientX - box.left) / box.width) * W;
    const i = Math.max(0, Math.min(points.length - 1, Math.round(((vx - L) / (W - L - R)) * n)));
    const p = points[i]!;
    const px = x(i), py = y(p.value);
    cross.setAttribute("x1", String(px));
    cross.setAttribute("x2", String(px));
    hoverDot.setAttribute("cx", String(px));
    hoverDot.setAttribute("cy", String(py));
    cross.setAttribute("visibility", "visible");
    hoverDot.setAttribute("visibility", "visible");
    tip.replaceChildren(
      i === 0
        ? h("div", null, h("strong", null, "Départ"), h("div", null, "Avant ta première session : 0 €"))
        : h(
            "div",
            null,
            h("strong", null, `Session ${p.index} · ${formatDateFR(p.date)}`),
            h("div", null, `Résultat : ${signedEuros(p.net)}`),
            h("div", null, `Total après : ${signedEuros(p.value)}`),
          ),
    );
    tip.hidden = false;
    const left = (px / W) * box.width;
    tip.style.left = `${Math.max(4, Math.min(box.width - tip.offsetWidth - 4, left - tip.offsetWidth / 2))}px`;
  };
  const hide = () => {
    cross.setAttribute("visibility", "hidden");
    hoverDot.setAttribute("visibility", "hidden");
    tip.hidden = true;
  };
  chart.addEventListener("pointerdown", (e) => show(e.clientX));
  chart.addEventListener("pointermove", (e) => show(e.clientX));
  chart.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
  return wrap;
}

/** Barres horizontales « résultat par mois » (partent du centre : gains à droite, pertes à gauche). */
export function monthBars(months: MonthSummary[]): HTMLElement {
  const maxAbs = Math.max(1, ...months.map((m) => Math.abs(m.net)));
  return h(
    "div",
    { class: "br-bars" },
    months.map((m) => {
      const w = (Math.abs(m.net) / maxAbs) * 50;
      const side = m.net >= 0 ? "pos" : "neg";
      return h(
        "div",
        { class: "br-bar-row", title: `${m.label} : ${signedEuros(m.net)} en ${m.count} session${m.count > 1 ? "s" : ""}` },
        h("div", { class: "br-bar-label" }, monthLabel(m.month, true)),
        h("div", { class: "br-bar-track" },
          h("div", { class: "br-bar-axis" }),
          w > 0 ? h("div", { class: ["br-bar", `br-bar-${side}`], style: side === "pos" ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` } }) : null),
        h("div", { class: ["br-bar-value", `br-${m.net > 0 ? "good" : m.net < 0 ? "bad" : "neutral"}`] }, signedEuros(m.net)),
      );
    }),
  );
}
