/**
 * « Main par main » — propriétaire : le chef.
 * On choisit le nombre de joueurs (3 ou 2), ses 2 cartes, puis le flop, la turn et la river :
 * à chaque étape, les chances de gagner (en %) et un avis simple (jouer / se coucher).
 * Pensé pour une tablette : grande grille de cartes, résultat à côté en paysage.
 */
import "./hand.css";
import { type Card, type Combo, RANK_LABELS_FR, SUIT_SYMBOLS, makeCard } from "../core/cards";
import { equityVsRandom } from "../core/equity";
import { describeHand } from "../core/evaluator";
import { findOuts, outsSummary, potOddsEquity } from "../core/odds";
import { h, mount } from "../ui/dom";
import type { Screen } from "../ui/screen";
import { cardEl, cardSlot } from "../ui/card-view";
import { numberField, pct, progressBar, segmented } from "../ui/components";
import { load, save } from "../data/storage";

const STEPS = [
  { need: 2, label: "Tes 2 cartes" },
  { need: 5, label: "Le flop (3 cartes)" },
  { need: 6, label: "La turn (4ᵉ carte)" },
  { need: 7, label: "La river (5ᵉ carte)" },
];
/** Ordre d'affichage des rangs : As en premier. */
const RANK_ORDER = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

interface Verdict { tone: "strong" | "good" | "thin" | "weak"; title: string; text: string }

/** Avis selon la part du pot « méritée » : équité × nombre de joueurs (1 = part normale). */
export function verdictFor(equity: number, players: number, street: number): Verdict {
  const share = equity * players;
  const pre = street === 0;
  if (share >= 1.4) return { tone: "strong", title: pre ? "Main très forte : relance" : "Main forte : mise", text: "Tu es largement devant une main normale. Fais grossir le pot." };
  if (share >= 1.05) return { tone: "good", title: pre ? "Main jouable : joue" : "Bonne main : continue", text: "Tu as plus que ta part. Tu peux jouer, sans t'emballer si on relance fort." };
  if (share >= 0.8) return { tone: "thin", title: "Main moyenne : seulement si ce n'est pas cher", text: "Tu es un peu en dessous de ta part. Continue seulement si on ne te demande pas grand-chose (regarde le calcul des cotes ci-dessous)." };
  return { tone: "weak", title: "Main faible : couche-toi si on mise", text: "Tu as peu de chances. Si tu peux voir la suite gratuitement (check), d'accord ; sinon, couche-toi." };
}

export const screen: Screen = {
  id: "main",
  title: "Main par main",
  render(root) {
    let players = load<number>("hand.players", 3);
    let cards: Card[] = [];
    let pot: number | null = null;
    let toCall: number | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cache = new Map<string, number>();

    root.classList.add("hand-wide");

    const playersBox = h("div");
    const slots = h("div", { class: "hand-slots" });
    const stepTitle = h("h2", { class: "hand-step" });
    const grid = h("div", { class: "hand-grid-cards" });
    const result = h("div", { class: "hand-result" });
    const tools = h("div", { class: "row hand-tools" });

    const street = () => (cards.length < 5 ? 0 : cards.length - 4); // 0 préflop, 1 flop, 2 turn, 3 river

    function drawPlayers() {
      mount(playersBox,
        h("div", { class: "field-label" }, "Joueurs encore dans le coup (toi compris)"),
        segmented([{ value: 3, label: "3 joueurs" }, { value: 2, label: "2 joueurs" }], players, (v) => {
          players = v; save("hand.players", v); compute();
        }),
      );
    }

    function drawSlots() {
      const hero = [0, 1].map((i) => (cards[i] !== undefined ? cardEl(cards[i]!, "lg") : cardSlot("lg")));
      const board = [2, 3, 4, 5, 6].map((i) => (cards[i] !== undefined ? cardEl(cards[i]!, "lg") : cardSlot("lg", i < 5 ? "F" : i === 5 ? "T" : "R")));
      mount(slots,
        h("div", { class: "hand-slot-group" }, h("div", { class: "small muted" }, "Ta main"), h("div", { class: "pcard-row" }, hero)),
        h("div", { class: "hand-slot-group" }, h("div", { class: "small muted" }, "Tableau"), h("div", { class: "pcard-row" }, board)),
      );
      const step = STEPS.find((s) => cards.length < s.need);
      stepTitle.textContent = step ? `👉 Choisis : ${step.label}` : "✅ Main complète";
    }

    function drawGrid() {
      const used = new Set(cards);
      const full = cards.length >= 7;
      mount(grid, [0, 1, 2, 3].map((suit) =>
        h("div", { class: "hand-grid-row" }, RANK_ORDER.map((rank) => {
          const c = makeCard(rank, suit);
          return h("button", {
            type: "button",
            class: ["hand-card", `suit-${suit}`, (suit === 1) && "red"],
            disabled: used.has(c) || full,
            "aria-label": `${RANK_LABELS_FR[rank]} ${SUIT_SYMBOLS[suit]}`,
            onclick: () => { cards = [...cards, c]; refresh(); },
          }, h("span", null, RANK_LABELS_FR[rank]!), h("span", { class: "hand-card-suit" }, SUIT_SYMBOLS[suit]!));
        })),
      ));
    }

    function drawTools() {
      mount(tools,
        h("button", { type: "button", class: "btn btn-secondary", disabled: cards.length === 0, onclick: () => { cards = cards.slice(0, -1); refresh(); } }, "↩ Retirer la dernière carte"),
        players === 3 && cards.length >= 2
          ? h("button", { type: "button", class: "btn btn-secondary", onclick: () => { players = 2; save("hand.players", 2); refresh(); } }, "Un joueur est sorti → 2 joueurs")
          : null,
        h("button", { type: "button", class: "btn btn-primary", onclick: () => { cards = []; pot = null; toCall = null; refresh(); } }, "🔄 Nouvelle main"),
      );
    }

    function compute() {
      drawPlayers();
      drawTools();
      if (timer) clearTimeout(timer);
      if (cards.length < 2 || (cards.length > 2 && cards.length < 5)) {
        mount(result, h("div", { class: "panel" }, h("p", { class: "muted", style: "margin:0" },
          cards.length < 2 ? "Touche tes 2 cartes dans la grille. Le calcul s'affiche tout de suite." : "Ajoute les 3 cartes du flop pour le calcul suivant.")));
        return;
      }
      const key = `${players}|${cards.join(",")}`;
      const cached = cache.get(key);
      if (cached !== undefined) { drawResult(cached); return; }
      mount(result, h("div", { class: "panel" }, h("p", { style: "margin:0" }, "⏳ Calcul en cours…")));
      timer = setTimeout(() => {
        const hero: Combo = [cards[0]!, cards[1]!];
        const r = equityVsRandom(hero, cards.slice(2), players - 1, 40_000);
        cache.set(key, r.equity[0]!);
        drawResult(r.equity[0]!);
      }, 30);
    }

    function drawResult(eq: number) {
      const st = street();
      const v = verdictFor(eq, players, st);
      const hero: Combo = [cards[0]!, cards[1]!];
      const board = cards.slice(2);
      const streetName = ["Avant le flop", "Après le flop", "Après la turn", "Après la river"][st]!;

      let outs: HTMLElement | null = null;
      if (st === 1 || st === 2) {
        const o = findOuts(hero, board);
        const strong = o.groups.filter((g) => g.label !== "Paire");
        const n = strong.reduce((s, g) => s + g.cards.length, 0);
        outs = h("p", { class: "small" }, n > 0
          ? `🎯 ${n} carte${n > 1 ? "s" : ""} t'améliore${n > 1 ? "nt" : ""} fortement (${strong.map((g) => `${g.label} : ${g.cards.length}`).join(", ")}). ${outsSummary(o)}`
          : "🎯 Pas de tirage fort (quinte, couleur, brelan ou mieux).");
      }

      const potInfo = h("div");
      const titleEl = h("h3", { class: "hand-verdict-title" }, v.title);
      const textEl = h("p", { class: "small", style: "margin:0" }, v.text);
      const drawPot = () => {
        titleEl.textContent = v.title;
        textEl.textContent = v.text;
        if (pot === null || toCall === null || toCall <= 0 || pot <= 0) {
          mount(potInfo, h("p", { class: "small muted" }, "Si on te demande de payer : tape le pot (mise adverse comprise) et la somme à payer, je te dis si ça vaut le coup."));
          return;
        }
        const need = potOddsEquity(pot, toCall);
        const ok = eq >= need;
        titleEl.textContent = ok ? "Payer : oui, c'est rentable" : "Payer : non, couche-toi";
        textEl.textContent = ok
          ? `Pour ${toCall} à payer dans un pot de ${pot}, il te faut ${pct(need, 0)} de chances : tu en as ${pct(eq, 0)}.`
          : `Pour ${toCall} à payer dans un pot de ${pot}, il te faut ${pct(need, 0)} de chances : tu n'en as que ${pct(eq, 0)}.`;
        mount(potInfo, h("div", { class: ["callout", ok ? "callout-tip" : "callout-danger"] },
          h("strong", null, ok ? "✅ Payer est rentable" : "❌ Trop cher : couche-toi"),
          h("div", { class: "small" }, `Il te faut au moins ${pct(need)} de chances, tu en as environ ${pct(eq)}.`)));
      };
      drawPot();

      mount(result,
        h("div", { class: ["panel", "hand-verdict", `tone-${v.tone}`] },
          h("div", { class: "small muted" }, `${streetName} · ${players} joueurs`),
          h("div", { class: "hand-pct" }, pct(eq, 0)),
          h("div", { class: "small" }, "de chances de gagner le coup"),
          progressBar(eq, v.tone === "weak" ? "bad" : v.tone === "thin" ? "info" : "good"),
          titleEl,
          textEl,
        ),
        board.length >= 3 ? h("div", { class: "panel" }, h("strong", null, `Ta main : ${describeHand(cards)}`), outs) : null,
        h("div", { class: "panel" },
          h("div", { class: "grid-2" },
            numberField("Pot (mise adverse comprise)", pot, (x) => { pot = x; drawPot(); }, { min: 0 }),
            numberField("À payer", toCall, (x) => { toCall = x; drawPot(); }, { min: 0 })),
          potInfo),
        h("p", { class: "small muted" }, `Calcul contre ${players - 1} main${players > 2 ? "s" : ""} au hasard. Un joueur qui mise ou relance fort a souvent mieux que le hasard : sois plus prudent face à lui.`),
      );
    }

    function refresh() {
      drawSlots();
      drawGrid();
      compute();
    }

    root.append(
      h("div", { class: "hand-layout" },
        h("div", { class: "hand-left" },
          h("div", { class: "panel" }, playersBox, h("div", { class: "hand-slots-wrap" }, slots)),
          h("div", { class: "panel" }, stepTitle, grid, tools),
        ),
        h("div", { class: "hand-right" }, result),
      ),
      h("p", { class: "small muted center" }, "Outil d'étude : à utiliser pour t'entraîner ou revoir tes mains, pas pendant une partie en ligne."),
    );
    refresh();
    return () => { if (timer) clearTimeout(timer); root.classList.remove("hand-wide"); };
  },
};
