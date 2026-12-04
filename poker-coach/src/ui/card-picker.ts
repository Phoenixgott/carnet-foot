/**
 * Sélecteur de cartes réutilisable (feuille qui monte du bas de l'écran) — propriétaire : agent G.
 *
 *   import { pickCards } from "../ui/card-picker";
 *   const cartes = await pickCards({ title: "Ta main", count: 2, used: [12, 40], initial: [51, 47] });
 *   if (cartes) { … }   // null = fenêtre fermée sans valider (bouton ×, touche Échap, fond, changement d'écran)
 *
 * Options :
 *   title    : titre affiché en haut de la feuille ;
 *   count    : nombre de cartes à choisir, OU liste des nombres acceptés (ex. [0, 3, 4, 5] pour un
 *              tableau : rien, flop, turn ou river). Le plus grand nombre est le maximum ;
 *   used     : cartes déjà prises ailleurs (grisées, impossibles à choisir) ;
 *   initial  : cartes déjà choisies (pré-sélectionnées, dans l'ordre) ;
 *   hint     : phrase d'aide sous le titre (sinon une phrase par défaut) ;
 *   autoClose: valide tout seul dès que le nombre maximum est atteint (défaut : faux).
 *
 * Présentation : 4 lignes (pique, cœur, carreau, trèfle) × 13 rangs (A, R, D, V, 10 … 2), jeu
 * « 4 couleurs » comme les cartes de l'app (carreau bleu, trèfle vert). Toucher une carte la choisit,
 * la toucher à nouveau la retire. Si le maximum est atteint, la dernière carte choisie est remplacée.
 * Boutons « Effacer » (tout retirer) et « Valider » (actif quand le nombre de cartes est accepté).
 * Les cartes choisies s'affichent en haut, dans l'ordre ; les toucher les retire aussi.
 */
import { type Card, RANK_LABELS_FR, RANK_NAMES_FR, SUIT_NAMES_FR, SUIT_SYMBOLS, makeCard } from "../core/cards";
import { h } from "./dom";
import { cardEl, cardSlot } from "./card-view";
import "../screens/calculator.css";

export interface PickCardsOptions {
  title: string;
  count: number | readonly number[];
  used?: Iterable<Card>;
  initial?: readonly Card[];
  hint?: string;
  autoClose?: boolean;
}

/** Ordre d'affichage des rangs : as à gauche, deux à droite. */
const RANK_ORDER = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

function countsText(allowed: readonly number[]): string {
  const list = allowed.filter((n) => n > 0);
  if (allowed.length === 1) return `Choisis ${allowed[0]} carte${allowed[0]! > 1 ? "s" : ""}.`;
  const zero = allowed.includes(0);
  const joined = list.length > 1 ? `${list.slice(0, -1).join(", ")} ou ${list[list.length - 1]}` : String(list[0] ?? 0);
  return `Choisis ${joined} cartes${zero ? " (ou aucune)" : ""}.`;
}

export function pickCards(opts: PickCardsOptions): Promise<Card[] | null> {
  const allowed = (Array.isArray(opts.count) ? [...opts.count] : [opts.count as number]).sort((a, b) => a - b);
  const max = allowed[allowed.length - 1] ?? 0;
  const used = new Set(opts.used ?? []);
  const selected: Card[] = (opts.initial ?? []).filter((c) => !used.has(c)).slice(0, max);
  const previousFocus = document.activeElement as HTMLElement | null;

  return new Promise((resolve) => {
    let closed = false;

    const tray = h("div", { class: "cpk-tray", "aria-live": "polite" });
    const counter = h("span", { class: "cpk-counter" });
    const validate = h("button", { type: "button", class: "btn btn-primary cpk-ok", onclick: () => close(selected.slice()) }, "Valider");
    const clear = h("button", { type: "button", class: "btn btn-ghost cpk-clear", onclick: () => { selected.length = 0; draw(); } }, "Effacer");
    const cells = new Map<Card, HTMLButtonElement>();

    const grid = h("div", { class: "cpk-grid", role: "group", "aria-label": "Paquet de 52 cartes" });
    for (let suit = 0; suit < 4; suit++) {
      for (const rank of RANK_ORDER) {
        const c = makeCard(rank, suit);
        const isUsed = used.has(c);
        const b = h(
          "button",
          {
            type: "button",
            class: ["cpk-card", `suit-${suit}`, isUsed && "cpk-used"],
            disabled: isUsed,
            "aria-label": `${RANK_NAMES_FR[rank]} de ${SUIT_NAMES_FR[suit]}${isUsed ? " (déjà utilisée)" : ""}`,
            onclick: () => toggle(c),
          },
          h("span", { class: "cpk-rank" }, RANK_LABELS_FR[rank]!),
          h("span", { class: "cpk-suit" }, SUIT_SYMBOLS[suit]!),
        );
        cells.set(c, b);
        grid.appendChild(b);
      }
    }

    function toggle(c: Card): void {
      const i = selected.indexOf(c);
      if (i >= 0) selected.splice(i, 1);
      else if (max > 0) {
        if (selected.length >= max) selected.pop();
        selected.push(c);
      }
      draw();
      if (opts.autoClose && selected.length === max && max > 0) setTimeout(() => close(selected.slice()), 160);
    }

    function draw(): void {
      tray.replaceChildren(
        ...Array.from({ length: max }, (_, i) => {
          const c = selected[i];
          if (c === undefined) return cardSlot("md", String(i + 1));
          return h("button", { type: "button", class: "cpk-chosen", "aria-label": "Retirer cette carte", onclick: () => toggle(c) }, cardEl(c, "md"));
        }),
      );
      for (const [c, b] of cells) {
        const on = selected.includes(c);
        b.classList.toggle("cpk-on", on);
        b.setAttribute("aria-pressed", String(on));
      }
      const ok = allowed.includes(selected.length);
      validate.disabled = !ok;
      validate.textContent = `Valider (${selected.length}/${max})`;
      clear.disabled = selected.length === 0;
      counter.textContent = ok || allowed.length === 1 ? "" : `${allowed.filter((n) => n > 0).join(", ").replace(/, (\d+)$/, " ou $1")} cartes`;
    }

    const sheet = h(
      "div",
      { class: "cpk-sheet", role: "dialog", "aria-modal": "true", "aria-label": opts.title },
      h(
        "div",
        { class: "cpk-head" },
        h("h2", { class: "cpk-title" }, opts.title),
        h("button", { type: "button", class: "cpk-close", "aria-label": "Fermer sans valider", onclick: () => close(null) }, "×"),
      ),
      h("p", { class: "cpk-hint muted small" }, opts.hint ?? `${countsText(allowed)} Les cartes grisées sont déjà utilisées.`),
      tray,
      grid,
      h("div", { class: "cpk-foot" }, clear, h("div", { class: "cpk-foot-right" }, counter, validate)),
    );
    const backdrop = h("div", { class: "cpk-backdrop", onclick: (e: Event) => { if (e.target === backdrop) close(null); } }, sheet);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(null);
      }
    };
    const onRoute = () => close(null);

    function close(result: Card[] | null): void {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("hashchange", onRoute);
      backdrop.classList.remove("cpk-open");
      setTimeout(() => backdrop.remove(), 180);
      try { previousFocus?.focus?.({ preventScroll: true }); } catch { /* ignore */ }
      resolve(result);
    }

    document.addEventListener("keydown", onKey, true);
    window.addEventListener("hashchange", onRoute);
    draw();
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add("cpk-open"));
    (sheet.querySelector(".cpk-card:not([disabled])") as HTMLElement | null)?.focus({ preventScroll: true });
  });
}
