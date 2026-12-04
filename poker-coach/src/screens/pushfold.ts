/**
 * Écran « Tapis ou passe » (push/fold en tournoi) — propriétaire : agent I.
 *   #/pushfold            → réglages mémorisés (ou SB, sans ante, 10 BB)
 *   #/pushfold/<id>       → ouvre directement un tableau (ids de src/data/pushfold.ts)
 *
 * Choix : je fais tapis / je paie un tapis, position, ante, tapis effectif (1 à 20 BB).
 * Grille 13×13 : mains jouées à ce tapis, ou « carte de chaleur » (jusqu'à quel tapis chaque main se joue).
 * Vérificateur « Ma main » : verdict pour la main choisie et le tapis choisi.
 */
import { h, mount, richText } from "../ui/dom";
import type { Screen } from "../ui/screen";
import { pct, segmented } from "../ui/components";
import { cardEl } from "../ui/card-view";
import { handGrid } from "../ui/hand-grid";
import { load, save } from "../data/storage";
import { RANKS, makeCard } from "../core/cards";
import { GRID_RANKS } from "../core/ranges";
import type { PushFoldChart } from "../core/types";
import {
  PUSHFOLD_CHARTS,
  PUSHFOLD_MAX_STACK,
  PUSHFOLD_POSITIONS,
  type PushFoldPos,
  type PushFoldRole,
  findPushFoldChart,
  isPlayedAt,
  playedShare,
} from "../data/pushfold";
import { frenchSpacing } from "./lessons";
import "./pushfold.css";

const SETTINGS_KEY = "pushfold.settings";
const MIN_STACK = 1;
const STEP = 0.5;

type Mode = "stack" | "heat";

interface Settings {
  role: PushFoldRole;
  pos: PushFoldPos;
  ante: boolean;
  stack: number;
  mode: Mode;
}

const DEFAULTS: Settings = { role: "push", pos: "sb", ante: false, stack: 10, mode: "stack" };

const COLORS = {
  push: "#e0533d",
  call: "#3b8fd9",
};

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

function readSettings(): Settings {
  const s = load<Partial<Settings>>(SETTINGS_KEY, {});
  const pos = PUSHFOLD_POSITIONS.some((p) => p.key === s.pos) ? (s.pos as PushFoldPos) : DEFAULTS.pos;
  const stack = typeof s.stack === "number" && s.stack >= MIN_STACK && s.stack <= PUSHFOLD_MAX_STACK ? Math.round(s.stack / STEP) * STEP : DEFAULTS.stack;
  return {
    role: s.role === "call" ? "call" : "push",
    pos,
    ante: s.ante === true,
    stack,
    mode: s.mode === "heat" ? "heat" : "stack",
  };
}

/** 14 → « 14 », 8.5 → « 8,5 ». */
function bb(x: number): string {
  return x.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}

/** Texte court d'un seuil pour la carte de chaleur. */
function thresholdShort(t: number, max: number): string {
  if (t <= 0) return "";
  if (t >= max) return `${max}+`;
  return t >= 10 ? String(Math.floor(t)) : bb(Math.floor(t * 2) / 2);
}

/** Couleur de la carte de chaleur : sombre = seulement à très petit tapis, doré = jusqu'à 20 BB et plus. */
const HEAT_STOPS: [number, [number, number, number]][] = [
  [1, [74, 44, 82]],
  [5, [138, 47, 84]],
  [10, [205, 70, 58]],
  [15, [235, 139, 56]],
  [20, [244, 201, 84]],
];

function heatColor(t: number): string {
  const x = Math.max(HEAT_STOPS[0]![0], Math.min(t, HEAT_STOPS[HEAT_STOPS.length - 1]![0]));
  for (let i = 1; i < HEAT_STOPS.length; i++) {
    const [x1, c1] = HEAT_STOPS[i]!;
    const [x0, c0] = HEAT_STOPS[i - 1]!;
    if (x <= x1) {
      const f = (x - x0) / (x1 - x0);
      const c = c0.map((v, k) => Math.round(v + (c1[k]! - v) * f));
      return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    }
  }
  const last = HEAT_STOPS[HEAT_STOPS.length - 1]![1];
  return `rgb(${last[0]}, ${last[1]}, ${last[2]})`;
}

function heatIsLight(t: number): boolean {
  return t >= 13;
}

const RANK_NAMES: Record<string, string> = {
  A: "As", K: "Roi", Q: "Dame", J: "Valet", T: "10", "9": "9", "8": "8", "7": "7", "6": "6", "5": "5", "4": "4", "3": "3", "2": "2",
};

/** Exemple de deux cartes pour une classe. */
function exampleCards(label: string): [number, number] {
  const a = RANKS.indexOf(label[0]!);
  const b = RANKS.indexOf(label[1]!);
  if (label.length === 2) return [makeCard(a, 0), makeCard(a, 1)];
  if (label.endsWith("s")) return [makeCard(a, 1), makeCard(b, 1)];
  return [makeCard(a, 0), makeCard(b, 2)];
}

/** Libellé de classe à partir de deux hauteurs et de « assorties ». */
function classOf(r1: string, r2: string, suited: boolean): string {
  if (r1 === r2) return r1 + r2;
  const [hi, lo] = GRID_RANKS.indexOf(r1) < GRID_RANKS.indexOf(r2) ? [r1, r2] : [r2, r1];
  return hi + lo + (suited ? "s" : "o");
}

function handNameFr(label: string): string {
  const a = RANK_NAMES[label[0]!]!;
  const b = RANK_NAMES[label[1]!]!;
  if (label.length === 2) {
    const plural: Record<string, string> = { A: "d'as", K: "de rois", Q: "de dames", J: "de valets", T: "de 10" };
    return `Paire ${plural[label[0]!] ?? `de ${a}`}`;
  }
  return `${a}-${b.toLowerCase()} ${label.endsWith("s") ? "de même couleur" : "de couleurs différentes"}`;
}

/* ------------------------------------------------------------------ */
/* Écran                                                               */
/* ------------------------------------------------------------------ */

function render(root: HTMLElement, chartIdParam: string | undefined): void {
  const st = readSettings();
  if (chartIdParam) {
    const c = PUSHFOLD_CHARTS.find((x) => x.id === chartIdParam);
    if (c) {
      const m = /^(push|call-vs)-([a-z]+)(-ante)?$/.exec(c.id);
      if (m) {
        st.role = m[1] === "push" ? "push" : "call";
        st.pos = m[2] as PushFoldPos;
        st.ante = !!m[3];
      }
    }
  }
  let selected: string | null = null;
  let myHand = { r1: "A", r2: "9", suited: false };

  const chart = (): PushFoldChart | undefined => findPushFoldChart(st.role, st.pos, st.ante);
  const persist = (): void => save(SETTINGS_KEY, st);
  const actionColor = (): string => (st.role === "push" ? COLORS.push : COLORS.call);
  const actionWord = (): string => (st.role === "push" ? "tapis" : "payer");

  /* --- Réglages --- */
  const roleBox = h("div", { class: "pf-field" });
  const posLabel = h("div", { class: "pf-field-label" });
  const posBox = h("div", { class: "pf-field" });
  const anteBox = h("div", { class: "pf-field" });
  const posHint = h("p", { class: "small muted pf-hint" });

  const drawRole = () =>
    mount(roleBox,
      h("div", { class: "pf-field-label" }, "Ta situation"),
      segmented<PushFoldRole>(
        [
          { value: "push", label: "Je fais tapis" },
          { value: "call", label: "Je paie un tapis" },
        ],
        st.role,
        (v) => {
          st.role = v;
          update();
        },
      ));

  const drawPos = () => {
    posLabel.textContent = st.role === "push" ? "Ta place (tout le monde s'est couché avant toi)" : "Tu es grosse blinde. Le tapis vient de :";
    mount(posBox,
      posLabel,
      segmented<PushFoldPos>(
        PUSHFOLD_POSITIONS.map((p) => ({ value: p.key, label: p.short })),
        st.pos,
        (v) => {
          st.pos = v;
          update();
        },
      ),
      posHint);
  };

  const drawAnte = () =>
    mount(anteBox,
      h("div", { class: "pf-field-label" }, "Ante"),
      segmented<string>(
        [
          { value: "no", label: "Sans ante" },
          { value: "yes", label: "Ante de grosse blinde" },
        ],
        st.ante ? "yes" : "no",
        (v) => {
          st.ante = v === "yes";
          update();
        },
      ));

  /* --- Tapis effectif (curseur) --- */
  const stackValue = h("span", { class: "pf-stack-value" });
  const slider = h("input", {
    type: "range",
    class: "pf-slider",
    min: String(MIN_STACK),
    max: String(PUSHFOLD_MAX_STACK),
    step: String(STEP),
    value: String(st.stack),
    "aria-label": "Tapis effectif en grosses blindes",
    oninput: () => {
      st.stack = Number(slider.value);
      update(false);
    },
  }) as HTMLInputElement;
  const nudge = (d: number) => {
    st.stack = Math.max(MIN_STACK, Math.min(PUSHFOLD_MAX_STACK, st.stack + d));
    slider.value = String(st.stack);
    update(false);
  };
  const stackPanel = h("div", { class: "pf-stack" },
    h("div", { class: "pf-stack-head" },
      h("span", { class: "pf-field-label" }, "Tapis effectif"),
      stackValue),
    h("div", { class: "pf-stack-row" },
      h("button", { type: "button", class: "btn pf-nudge", "aria-label": "Moins 0,5 BB", onclick: () => nudge(-STEP) }, "−"),
      slider,
      h("button", { type: "button", class: "btn pf-nudge", "aria-label": "Plus 0,5 BB", onclick: () => nudge(STEP) }, "+")),
    h("div", { class: "pf-ticks small muted", "aria-hidden": "true" },
      [1, 5, 10, 15, 20].map((t) => h("span", null, `${t}`))),
    h("p", { class: "small muted pf-hint" },
      "Le tapis effectif, c'est le plus petit tapis entre le tien et celui des joueurs qui peuvent encore payer, compté en grosses blindes (BB)."));

  /* --- Résumé + grille --- */
  const summary = h("div", { class: "pf-summary", "aria-live": "polite" });
  const modeBox = h("div", { class: "pf-mode" });
  const legend = h("div", { class: "pf-legend small" });

  const grid = handGrid({
    ariaLabel: "Grille tapis ou passe",
    cell: (label) => {
      const c = chart();
      if (!c) return { className: "hg-dim" };
      const t = c.threshold[label] ?? 0;
      const limit = t <= 0 ? "jamais" : t >= c.maxStack ? `jusqu'à ${c.maxStack} BB et plus` : `jusqu'à ${bb(t)} BB`;
      const title = `${label} : ${actionWord()} ${limit}`;
      if (st.mode === "heat") {
        if (t <= 0) return { className: "hg-dim", title, text: "" };
        return {
          background: heatColor(t),
          text: thresholdShort(t, c.maxStack),
          title,
          className: heatIsLight(t) ? "hg-ink-dark pf-heat" : "pf-heat",
        };
      }
      if (isPlayedAt(c, label, st.stack)) return { background: actionColor(), title };
      return { className: "hg-dim", title };
    },
    onTap: (label) => {
      selected = label;
      tapped = true;
      const r1 = label[0]!;
      const r2 = label[1]!;
      myHand = { r1, r2, suited: label.endsWith("s") };
      drawChecker();
    },
  });

  const drawMode = () =>
    mount(modeBox,
      segmented<Mode>(
        [
          { value: "stack", label: "Pour ce tapis" },
          { value: "heat", label: "Jusqu'à quel tapis ?" },
        ],
        st.mode,
        (v) => {
          st.mode = v;
          update(false);
        },
      ));

  const drawLegend = () => {
    const c = chart();
    if (!c) return mount(legend);
    if (st.mode === "heat") {
      mount(legend,
        h("div", { class: "pf-heat-scale" },
          [1, 5, 10, 15, 20].map((t) =>
            h("span", { class: ["pf-heat-stop", heatIsLight(t) && "ink-dark"], style: { background: heatColor(t) } }, t === 20 ? "20+" : `${t}`))),
        h("p", { class: "small muted" },
          `Chaque case indique le tapis maximum (en BB) jusqu'auquel tu peux ${st.role === "push" ? "faire tapis" : "payer"} avec cette main. `,
          "Plus la case est claire, plus la main se joue avec un gros tapis. Case grise : jamais."));
    } else {
      mount(legend,
        h("span", { class: "pf-swatch", style: { background: actionColor() } }),
        h("span", null, st.role === "push" ? "Tapis" : "Payer"),
        h("span", { class: "pf-swatch pf-swatch-fold" }),
        h("span", null, "Passer"));
    }
  };

  const drawSummary = () => {
    const c = chart();
    if (!c) {
      mount(summary, h("p", { class: "muted" }, "Tableau indisponible."));
      return;
    }
    const share = playedShare(c, st.stack);
    const pos = PUSHFOLD_POSITIONS.find((p) => p.key === st.pos)!;
    const what = st.role === "push"
      ? h("span", null, "tu fais ", h("strong", null, "tapis"), " avec")
      : h("span", null, "tu ", h("strong", null, "paies"), " avec");
    mount(summary,
      h("div", { class: "pf-summary-top" },
        h("span", { class: "pf-summary-pct", style: { color: actionColor() } }, pct(share, 0)),
        h("span", { class: "pf-summary-text" },
          `À ${bb(st.stack)} BB, `, what, " ", h("strong", null, pct(share, 0)), " des mains.")),
      h("div", { class: "pf-share-bar" }, h("span", { style: { width: `${share * 100}%`, background: actionColor() } })),
      h("div", { class: "pf-tags" },
        h("span", { class: "badge" }, st.role === "push" ? `Ta place : ${pos.short}` : `Tapis de : ${pos.short}`),
        h("span", { class: "badge" }, st.ante ? "Avec ante" : "Sans ante"),
        c.approximate ? h("span", { class: "badge badge-bad" }, "Calcul approché") : h("span", { class: "badge badge-good" }, "Calcul exact (tête-à-tête)")),
      c.approximate && st.role === "push" && st.stack < 5
        ? h("div", { class: "callout callout-warning small pf-warn" },
          "Sous 5 BB, plusieurs joueurs paient souvent ton tapis en même temps : ce tableau approché y est beaucoup moins fiable. Garde surtout les mains du haut du tableau (paires, as, figures).")
        : null);
  };

  /* --- Ligne d'info sous la grille (case touchée) --- */
  const tapInfo = h("div", { class: "pf-tapinfo", "aria-live": "polite" });
  let tapped = false;
  const drawTapInfo = (label: string) => {
    const c = chart();
    if (!tapped || !c) {
      mount(tapInfo, h("span", { class: "small muted" }, "👆 Touche une case pour voir jusqu'à quel tapis jouer cette main."));
      return;
    }
    const t = c.threshold[label] ?? 0;
    const verb = st.role === "push" ? "tapis" : "payer";
    const limit = t <= 0 ? "jamais" : t >= c.maxStack ? `jusqu'à ${c.maxStack} BB et plus` : `jusqu'à ${bb(t)} BB`;
    const play = isPlayedAt(c, label, st.stack);
    mount(tapInfo,
      h("strong", { class: "pf-tapinfo-main" }, `${label} : ${verb} ${limit}`),
      h("span", { class: ["pf-tapinfo-now", play ? "is-play" : "is-fold"], style: play ? { color: actionColor() } : undefined },
        `À ${bb(st.stack)} BB : ${play ? (st.role === "push" ? "tapis ✓" : "payer ✓") : "passer ✗"}`));
  };

  /* --- Vérificateur « Ma main » --- */
  const checker = h("div", { class: "pf-checker" });
  const rankSelect = (value: string, onChange: (v: string) => void, aria: string) => {
    const sel = h("select", {
      class: "pf-select",
      "aria-label": aria,
      onchange: () => onChange(sel.value),
    }, GRID_RANKS.split("").map((r) => h("option", { value: r, selected: r === value }, RANK_NAMES[r]!))) as HTMLSelectElement;
    sel.value = value;
    return sel;
  };

  function drawChecker(): void {
    const c = chart();
    const label = classOf(myHand.r1, myHand.r2, myHand.suited);
    selected = label;
    grid.select(label);
    drawTapInfo(label);
    const isPair = myHand.r1 === myHand.r2;
    const pickers = h("div", { class: "pf-pickers" },
      rankSelect(myHand.r1, (v) => { myHand.r1 = v; tapped = true; drawChecker(); }, "Première carte"),
      rankSelect(myHand.r2, (v) => { myHand.r2 = v; tapped = true; drawChecker(); }, "Deuxième carte"));
    const suitBox = isPair
      ? h("p", { class: "small muted pf-pair-note" }, "Une paire : deux couleurs différentes forcément.")
      : segmented<string>(
        [
          { value: "s", label: "Même couleur (s)" },
          { value: "o", label: "Couleurs différentes (o)" },
        ],
        myHand.suited ? "s" : "o",
        (v) => {
          myHand.suited = v === "s";
          tapped = true;
          drawChecker();
        },
      );
    if (!c) {
      mount(checker, pickers, suitBox);
      return;
    }
    const t = c.threshold[label] ?? 0;
    const play = isPlayedAt(c, label, st.stack);
    const verb = st.role === "push" ? "Tapis" : "Payer";
    const verbLower = st.role === "push" ? "fais tapis" : "paie";
    let why: string;
    if (t <= 0) why = `Avec ${label}, ${st.role === "push" ? "on ne fait jamais tapis" : "on ne paie jamais"} dans cette situation, même à 1 BB.`;
    else if (t >= c.maxStack) why = `Avec ${label}, ${verbLower} à tous les tapis de 1 à ${c.maxStack} BB.`;
    else if (play) why = `Avec ${label}, ${verbLower} jusqu'à ${bb(t)} BB. Tu as ${bb(st.stack)} BB : c'est bon.`;
    else why = `Avec ${label}, ${verbLower} seulement jusqu'à ${bb(t)} BB. Tu as ${bb(st.stack)} BB : c'est trop, passe.`;
    const [c1, c2] = exampleCards(label);
    mount(checker,
      pickers,
      suitBox,
      h("div", { class: ["pf-verdict", play ? "is-play" : "is-fold"], style: play ? { borderColor: actionColor() } : undefined },
        h("div", { class: "pf-verdict-cards" }, cardEl(c1, "md"), cardEl(c2, "md")),
        h("div", { class: "pf-verdict-body" },
          h("div", { class: "pf-verdict-label" }, `${label} · ${bb(st.stack)} BB`),
          h("div", { class: "pf-verdict-action", style: play ? { color: actionColor() } : undefined }, play ? `${verb} ✓` : "Passer ✗"),
          h("div", { class: "small muted" }, handNameFr(label)))),
      h("p", { class: "pf-verdict-why" }, why));
  }

  /* --- Description du tableau --- */
  const desc = h("div", { class: "pf-desc" });
  const drawDesc = () => {
    const c = chart();
    const pos = PUSHFOLD_POSITIONS.find((p) => p.key === st.pos)!;
    posHint.textContent = st.role === "push" ? `${pos.short} : ${pos.where}.` : pos.key === "sb" ? "La petite blinde fait tapis : tête-à-tête contre toi." : `${pos.short} : ${pos.where}.`;
    if (!c) return mount(desc);
    mount(desc,
      h("h2", { class: "panel-title" }, c.title),
      h("p", { class: "small" }, richText(c.description)));
  };

  function update(full = true): void {
    persist();
    stackValue.textContent = `${bb(st.stack)} BB`;
    slider.style.setProperty("--pf-fill", `${((st.stack - MIN_STACK) / (PUSHFOLD_MAX_STACK - MIN_STACK)) * 100}%`);
    if (full) {
      drawRole();
      drawPos();
      drawAnte();
      drawDesc();
    }
    drawMode();
    drawLegend();
    drawSummary();
    grid.refresh();
    if (selected) grid.select(selected);
    drawChecker();
  }

  root.append(
    h("div", { class: "callout callout-info pf-intro" },
      "Avec ", h("strong", null, "moins de 15 BB"), " en tournoi, joue simplement : ", h("strong", null, "tapis ou passe"), ". ",
      "Choisis ta situation et ton tapis : la grille montre les mains à jouer. ",
      "Seulement quand ", h("strong", null, "tout le monde s'est couché avant toi"), "."),
    h("section", { class: "panel pf-settings" }, roleBox, posBox, anteBox, stackPanel),
    h("section", { class: "panel pf-grid-panel" },
      summary,
      modeBox,
      grid.el,
      h("div", { class: "pf-axis small muted" },
        h("span", null, "↗ assorties (s)"), h("span", null, "↘ paires"), h("span", null, "↙ dépareillées (o)")),
      legend,
      tapInfo),
    h("section", { class: "panel" },
      h("h2", { class: "panel-title" }, "Ma main"),
      h("p", { class: "small muted" }, "Choisis tes deux cartes : tu vois tout de suite quoi faire avec le tapis choisi plus haut."),
      checker),
    h("section", { class: "panel" }, desc),
    h("details", { class: "panel pf-howto" },
      h("summary", { class: "panel-title" }, "Quand utiliser ce tableau ?"),
      h("ul", { class: "pf-list" },
        h("li", null, h("strong", null, "Moins de 15 BB environ"), " : relancer petit puis passer te coûte trop cher. Au-delà de 15-20 BB, une relance normale est souvent meilleure."),
        h("li", null, h("strong", null, "Tout le monde s'est couché avant toi"), " (ou, pour payer : seul le joueur qui fait tapis est entré dans le coup). Si quelqu'un a déjà payé ou relancé, ce tableau ne s'applique pas."),
        h("li", null, h("strong", null, "Pas d'ICM"), " : le calcul compte les jetons, pas l'argent des places payées. Près de la bulle ou en table finale, sois plus prudent, surtout pour ", h("strong", null, "payer"), " un tapis."),
        h("li", null, "Ce sont les choix d'un adversaire « parfait ». Si ton adversaire paie trop rarement, tu peux faire tapis encore plus large ; s'il paie tout, resserre."),
        h("li", null, "Il faut une main ", h("strong", null, "plus forte pour payer"), " un tapis que pour le faire : celui qui fait tapis gagne aussi quand l'autre passe.")),
      h("div", { class: "stack pf-links" },
        h("a", { class: "btn btn-secondary btn-block", href: "#/lessons/tournois-petit-tapis" }, "📘 Leçon : jouer à petit tapis"),
        h("a", { class: "btn btn-ghost btn-block", href: "#/lessons/tournois-bulle-icm" }, "📘 Leçon : la bulle et l'ICM"))),
    h("details", { class: "panel pf-howto" },
      h("summary", { class: "panel-title" }, "Comment ces tableaux sont calculés"),
      h("p", { class: "small" },
        "1. On mesure la chance de gagner de chaque main contre chaque autre main (les 169 × 169 duels, sur des centaines de milliers de tableaux tirés au hasard). ",
        "2. On cherche l'", h("strong", null, "équilibre de Nash"), " : les mains de tapis et d'appel que ni l'un ni l'autre ne peut améliorer, en comptant les jetons gagnés en moyenne. ",
        "En petite blinde contre la grosse blinde, le calcul est exact. Depuis UTG, MP, CO et le bouton, il est ", h("strong", null, "approché"), " : on suppose qu'un seul joueur paie (pas de pot à trois)."),
      h("p", { class: "small muted" }, "Un seuil comme « 14 BB » veut dire : la main se joue à tous les tapis de 1 à 14 BB, et se passe au-delà. Pour quelques mains limites, l'équilibre exact hésite (tapis à 2 BB, passe à 4 BB, de nouveau tapis à 7 BB) : on a gardé le seuil qui perd le moins de jetons. L'écart est minime.")),
  );

  update();
}

export const screen: Screen = {
  id: "pushfold",
  title: "Tapis ou passe",
  render(root, ctx) {
    const stopSpacing = frenchSpacing(root);
    render(root, ctx.params[0]);
    return stopSpacing;
  },
};

