/**
 * Grille 13×13 des mains de départ — composant réutilisable (propriétaire : agent F).
 * CONTRAT : handGrid({ cell, onTap }) → { el, refresh }.
 *
 *   const grid = handGrid({
 *     cell: (label) => ({ background: maRange.has(label) ? "#d64545" : undefined }),
 *     onTap: (label) => { basculer(label); grid.refresh(); },
 *   });
 *   parent.append(grid.el);
 *
 * Lecture : A en haut à gauche. Au-dessus de la diagonale = assorties (« AKs »),
 * en dessous = dépareillées (« AKo »), sur la diagonale = paires (« AA »).
 *
 * - `cell(label)` est appelé pour les 169 cases au départ et à chaque `refresh()` :
 *     background : couleur ou dégradé CSS (absent = case grise « non jouée ») ;
 *     text       : texte affiché à la place du libellé (ex. « 12 » pour un seuil) ;
 *     title      : description (info-bulle et lecteur d'écran) ;
 *     className  : classes CSS en plus. Classes utiles fournies : « hg-ink-dark » (texte foncé,
 *                  pour un fond clair), « hg-dim » (case atténuée), « hg-mark » (petit point).
 * - La case touchée est mise en évidence (contour doré). `select(label | null)` la change par code.
 * - Option `drag: true` : glisser le doigt appelle onTap sur chaque nouvelle case (pour « peindre »
 *   une range). Sans cette option, un simple toucher suffit et la page défile normalement.
 * - Classes posées automatiquement : hg-pair, hg-suited, hg-offsuit, hg-filled (si background),
 *   hg-selected (case touchée), hg-tap (si onTap).
 */
import { ALL_CLASSES } from "../core/ranges";
import { h } from "./dom";
import "../screens/learn-screens.css";

export interface HandGridCell {
  background?: string;
  text?: string;
  title?: string;
  className?: string;
}

export interface HandGridOptions {
  cell: (label: string) => HandGridCell;
  onTap?: (label: string) => void;
  /** Glisser le doigt « peint » plusieurs cases (onTap appelé pour chaque nouvelle case). Défaut : faux. */
  drag?: boolean;
  /** Mettre en évidence la dernière case touchée. Défaut : vrai. */
  highlightTap?: boolean;
  /** Case mise en évidence au départ. */
  selected?: string | null;
  /** Version réduite (miniature, sans libellés). */
  mini?: boolean;
  /** Libellé pour les lecteurs d'écran. */
  ariaLabel?: string;
}

export interface HandGrid {
  el: HTMLElement;
  /** Redessine toutes les cases (rappelle `cell` pour chacune). */
  refresh(): void;
  /** Met en évidence une case (ou aucune avec null). */
  select(label: string | null): void;
  /** Case actuellement mise en évidence. */
  getSelected(): string | null;
}

function kindOf(label: string): "pair" | "suited" | "offsuit" {
  return label.length === 2 ? "pair" : label.endsWith("s") ? "suited" : "offsuit";
}

function labelOf(target: EventTarget | Element | null): string | null {
  if (!(target instanceof Element)) return null;
  const cell = target.closest<HTMLElement>(".hg-cell");
  return cell?.dataset.label ?? null;
}

export function handGrid(opts: HandGridOptions): HandGrid {
  const highlight = opts.highlightTap ?? true;
  let selected: string | null = opts.selected ?? null;
  const interactive = typeof opts.onTap === "function";

  const el = h("div", {
    class: ["hand-grid", "hg", opts.mini && "hg-mini", interactive && "hg-interactive", interactive && opts.drag && "hg-drag"],
    role: "grid",
    "aria-label": opts.ariaLabel ?? "Grille des 169 mains de départ",
  });
  const cells = new Map<string, HTMLElement>();
  for (const label of ALL_CLASSES) {
    const c = h("div", { class: "hg-cell", dataset: { label } });
    if (interactive) {
      c.setAttribute("role", "button");
      c.tabIndex = -1;
    } else {
      c.setAttribute("role", "gridcell");
    }
    cells.set(label, c);
    el.appendChild(c);
  }
  if (interactive) {
    // Une seule case atteignable au clavier à la fois (les flèches ne sont pas gérées : Entrée suffit).
    cells.get(selected ?? "AA")!.tabIndex = 0;
  }

  function drawCell(label: string): void {
    const c = cells.get(label)!;
    const spec = opts.cell(label) ?? {};
    const classes = ["hg-cell", `hg-${kindOf(label)}`];
    if (spec.background) classes.push("hg-filled");
    if (interactive) classes.push("hg-tap");
    if (label === selected) classes.push("hg-selected");
    if (spec.className) classes.push(spec.className);
    c.className = classes.join(" ");
    c.style.background = spec.background ?? "";
    c.setAttribute("aria-label", spec.title ?? label);
    if (spec.title) c.title = spec.title;
    else c.removeAttribute("title");
    if (opts.mini) {
      c.replaceChildren();
    } else if (spec.text !== undefined) {
      c.textContent = spec.text;
    } else if (label.length === 3) {
      c.replaceChildren(label.slice(0, 2), h("span", { class: "hg-sfx" }, label[2]!));
    } else {
      c.textContent = label;
    }
    if (interactive) c.setAttribute("aria-pressed", String(label === selected));
  }

  function refresh(): void {
    for (const label of ALL_CLASSES) drawCell(label);
  }

  function select(label: string | null): void {
    const prev = selected;
    selected = label && cells.has(label) ? label : null;
    if (prev && prev !== selected) {
      const p = cells.get(prev)!;
      p.classList.remove("hg-selected");
      if (interactive) {
        p.setAttribute("aria-pressed", "false");
        p.tabIndex = -1;
      }
    }
    if (selected) {
      const s = cells.get(selected)!;
      s.classList.add("hg-selected");
      if (interactive) {
        s.setAttribute("aria-pressed", "true");
        s.tabIndex = 0;
      }
    }
  }

  function tap(label: string): void {
    if (highlight) select(label);
    opts.onTap?.(label);
  }

  if (interactive) {
    if (opts.drag) {
      let painting = false;
      let last: string | null = null;
      el.addEventListener("pointerdown", (e) => {
        const label = labelOf(e.target);
        if (!label) return;
        painting = true;
        last = label;
        try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        e.preventDefault();
        tap(label);
      });
      el.addEventListener("pointermove", (e) => {
        if (!painting) return;
        const label = labelOf(document.elementFromPoint(e.clientX, e.clientY));
        if (label && label !== last) {
          last = label;
          tap(label);
        }
      });
      const stop = () => {
        painting = false;
        last = null;
      };
      el.addEventListener("pointerup", stop);
      el.addEventListener("pointercancel", stop);
    } else {
      el.addEventListener("click", (e) => {
        const label = labelOf(e.target);
        if (label) tap(label);
      });
    }
    el.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const label = labelOf(e.target);
      if (!label) return;
      e.preventDefault();
      tap(label);
    });
  }

  refresh();
  return { el, refresh, select, getSelected: () => selected };
}
