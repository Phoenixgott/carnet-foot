/** Écran « Calculs » — éléments partagés par les quatre outils (propriétaire : agent G). */
import { type Card, deckWithout, shuffle } from "../core/cards";
import { h, type Child } from "../ui/dom";
import { cardEl, cardSlot, type CardSize } from "../ui/card-view";
import { pickCards } from "../ui/card-picker";

/** Un outil de l'écran : son élément et une fonction de nettoyage (calculs en cours…). */
export interface CalcTool {
  el: HTMLElement;
  dispose?(): void;
}

export interface CardsFieldOptions {
  /** Titre de la feuille de choix (ex. « Ta main »). */
  title: string;
  /** Nombre d'emplacements affichés (le maximum). */
  slots: number;
  /** Nombres de cartes acceptés (défaut : exactement `slots`). */
  counts?: readonly number[];
  get(): Card[];
  set(cards: Card[]): void;
  /** Cartes déjà utilisées ailleurs (hors ce champ). */
  used(): Card[];
  size?: CardSize;
  /** Libellés des emplacements vides (ex. ["Flop", "", "", "Turn", "River"]). */
  slotLabels?: readonly string[];
  hint?: string;
  ariaLabel?: string;
}

/** Rangée d'emplacements de cartes : la toucher ouvre le sélecteur. `refresh()` redessine. */
export function cardsField(o: CardsFieldOptions): { el: HTMLButtonElement; refresh(): void } {
  const el = h("button", { type: "button", class: "calc-cards", "aria-label": o.ariaLabel ?? `${o.title} : toucher pour choisir les cartes` });
  const refresh = () => {
    const cards = o.get();
    el.replaceChildren(
      ...Array.from({ length: o.slots }, (_, i) => {
        const c = cards[i];
        if (c !== undefined) return cardEl(c, o.size ?? "md");
        return cardSlot(o.size ?? "md", o.slotLabels?.[i] ?? "?");
      }),
    );
    el.classList.toggle("calc-cards-empty", cards.length === 0);
  };
  el.addEventListener("click", async () => {
    const res = await pickCards({
      title: o.title,
      count: o.counts ?? o.slots,
      used: o.used(),
      initial: o.get(),
      hint: o.hint,
      autoClose: !o.counts || o.counts.length === 1,
    });
    if (res) {
      o.set(res);
      refresh();
    }
  });
  refresh();
  return { el, refresh };
}

/** Bloc « libellé + contenu » compact. */
export function labeled(label: string, ...children: Child[]): HTMLElement {
  return h("div", { class: "calc-labeled" }, h("div", { class: "calc-label" }, label), ...children);
}

/** Phrase d'explication sous un chiffre. */
export function explain(text: Child): HTMLElement {
  return h("p", { class: "calc-explain" }, text);
}

/** Grand chiffre + libellé + explication en une phrase. */
export function figure(value: string, label: string, explanation: Child, tone: "neutral" | "good" | "bad" | "gold" = "neutral"): HTMLElement {
  return h(
    "div",
    { class: ["calc-figure", `calc-tone-${tone}`] },
    h("div", { class: "calc-figure-top" }, h("span", { class: "calc-figure-value" }, value), h("span", { class: "calc-figure-label" }, label)),
    explain(explanation),
  );
}

/** Tire `n` cartes au hasard en évitant `dead`. */
export function randomCards(n: number, dead: Iterable<Card>): Card[] {
  return shuffle(deckWithout(dead)).slice(0, n);
}

/** Nombre entier français avec espaces : 20000 → « 20 000 ». */
export function intFr(n: number): string {
  return Math.round(n).toLocaleString("fr-FR");
}

/** Pourcentage arrondi à l'unité : 0.623 → « 62 % ». */
export function pct0(x: number): string {
  return `${Math.round(x * 100)} %`;
}
