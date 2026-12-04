/**
 * Table d'entraînement — dessin de la table (feutre ovale, sièges, tableau, pot).
 * Fonction pure d'affichage : reçoit l'état et renvoie un élément.
 */
import type { Card } from "../../core/cards";
import { type ActionRecord, type GameState, heroSeat, positionOf, potTotal, visibleCards } from "../../core/game";
import { BOT_PROFILES } from "../../core/bots";
import { cardBack, cardEl, cardSlot } from "../../ui/card-view";
import { h } from "../../ui/dom";
import { toast } from "../../ui/components";
import { bbSigned, bbText } from "./format";

interface Slot {
  /** Centre du siège (en % de la table). */
  x: number;
  y: number;
  /** Emplacement de la mise / de la dernière action. */
  bx: number;
  by: number;
  side: "bottom" | "left" | "top" | "right";
}

const BOTTOM: Slot = { x: 50, y: 85, bx: 50, by: 65, side: "bottom" };
const LB: Slot = { x: 13, y: 66, bx: 25, by: 52, side: "left" };
const LT: Slot = { x: 13, y: 29, bx: 25, by: 43, side: "left" };
const TOP: Slot = { x: 50, y: 11, bx: 50, by: 29, side: "top" };
const RT: Slot = { x: 87, y: 29, bx: 75, by: 43, side: "right" };
const RB: Slot = { x: 87, y: 66, bx: 75, by: 52, side: "right" };

/** Disposition selon le nombre de joueurs, en partant du héros (en bas) et dans le sens des aiguilles d'une montre. */
const LAYOUTS: Record<number, Slot[]> = {
  2: [BOTTOM, TOP],
  3: [BOTTOM, LT, RT],
  4: [BOTTOM, LT, TOP, RT],
  5: [BOTTOM, LB, LT, RT, RB],
  6: [BOTTOM, LB, LT, TOP, RT, RB],
};

export interface TableViewOptions {
  /** Nombre de cartes du tableau à montrer (révélation progressive après un tapis). */
  boardShown: number;
  /** Vrai pendant la révélation du tableau (résultat pas encore affiché). */
  revealing: boolean;
}

const KIND_SHORT: Partial<Record<ActionRecord["kind"], string>> = {
  ante: "Ante",
  sb: "PB",
  bb: "GB",
  check: "Check",
  call: "Suit",
  bet: "Mise",
  raise: "Relance",
};

export function drawTable(s: GameState, o: TableViewOptions): HTMLElement {
  const n = s.seats.length;
  const hero = Math.max(0, heroSeat(s));
  const layout = LAYOUTS[n] ?? LAYOUTS[6]!;
  const bb = s.config.bigBlind;
  const res = s.phase === "finie" && !o.revealing ? s.result : null;
  const winners = new Set(res?.winners ?? []);
  const best = new Set<Card>();
  if (res && res.showdown) {
    for (const sh of res.shown) if (winners.has(sh.seat)) sh.best5.forEach((c) => best.add(c));
  }

  const seats: HTMLElement[] = [];
  const spots: HTMLElement[] = [];
  for (let seat = 0; seat < n; seat++) {
    const p = s.seats[seat]!;
    const rel = (seat - hero + n) % n;
    const slot = layout[rel]!;
    const isHero = seat === hero;
    const active = s.phase === "enCours" && s.toAct === seat;
    const out = !p.inHand;
    const shown = res?.shown.find((x) => x.seat === seat);

    // Cartes
    let cards: HTMLElement | null = null;
    const vis = visibleCards(s, seat);
    if (p.inHand && !p.folded) {
      const size = isHero ? "md" : "sm";
      if (vis) {
        cards = h(
          "div",
          { class: ["tbl-cards", isHero && "tbl-cards-hero"] },
          vis.map((c) => {
            const el = cardEl(c, size);
            if (res?.showdown && best.size) el.classList.add(best.has(c) && winners.has(seat) ? "tbl-best" : "tbl-dim");
            return el;
          }),
        );
      } else {
        cards = h("div", { class: "tbl-cards tbl-cards-back" }, cardBack(size), cardBack(size));
      }
    } else if (isHero && p.folded) {
      // Le héros garde un œil sur ses cartes jetées (grisées).
      cards = h("div", { class: "tbl-cards tbl-cards-hero tbl-folded-cards" }, p.hole.map((c) => cardEl(c, "md")));
    } else {
      cards = h("div", { class: ["tbl-cards", isHero ? "tbl-cards-hero tbl-cards-empty" : "tbl-cards-empty"] });
    }

    const pos = p.inHand ? positionOf(s, seat) : null;
    const plate = h(
      "div",
      { class: ["tbl-plate", active && "tbl-active", winners.has(seat) && "tbl-winner"] },
      h("span", { class: "tbl-avatar", "aria-hidden": "true" }, p.avatar || (isHero ? "🙂" : "🤖")),
      h(
        "span",
        { class: "tbl-id" },
        h("span", { class: "tbl-name" }, isHero ? "Toi" : p.name),
        h("span", { class: "tbl-stack" }, out && p.stack === 0 ? "Éliminé" : bbText(p.stack, bb)),
      ),
      s.button === seat && p.inHand ? h("span", { class: "tbl-dealer", title: "Bouton (donneur)" }, "D") : null,
      pos ? h("span", { class: "tbl-pos" }, pos) : null,
    );

    const style = p.style ? BOT_PROFILES[p.style] : null;
    seats.push(
      h(
        "div",
        {
          class: ["tbl-seat", `tbl-side-${slot.side}`, isHero && "tbl-hero", (p.folded || out) && "tbl-out"],
          style: { left: `${slot.x}%`, top: `${slot.y}%` },
          dataset: { seat: String(seat) },
          onclick: style ? () => toast(`${style.avatar} ${style.nom} — ${style.description} ${style.conseil}`, 5000) : undefined,
        },
        cards,
        plate,
      ),
    );

    // Mise / dernière action / résultat
    const spot = spotContent(s, seat, o, active, shown?.label ?? null);
    if (spot) spots.push(h("div", { class: ["tbl-spot", spot.tone && `tbl-spot-${spot.tone}`], style: { left: `${slot.bx}%`, top: `${slot.by}%` } }, spot.content));
  }

  // Centre : tableau et pot
  const board: HTMLElement[] = [];
  for (let i = 0; i < 5; i++) {
    const c = i < o.boardShown ? s.board[i] : undefined;
    if (c === undefined) board.push(cardSlot("md", ""));
    else {
      const el = cardEl(c, "md");
      if (res?.showdown && best.size) el.classList.add(best.has(c) ? "tbl-best" : "tbl-dim");
      board.push(el);
    }
  }
  let pot: number;
  if (s.phase === "finie" && s.result) pot = s.result.pots.reduce((a, p) => a + p.amount, 0);
  else pot = potTotal(s) - s.seats.reduce((a, p) => a + p.streetBet, 0);
  const totalLine = s.phase === "enCours" && potTotal(s) !== pot ? ` · total ${bbText(potTotal(s), bb)}` : "";

  return h(
    "div",
    { class: ["tbl-table", `tbl-n${n}`] },
    h("div", { class: "tbl-felt" }),
    h(
      "div",
      { class: "tbl-center" },
      h("div", { class: "tbl-board" }, board),
      h("div", { class: "tbl-pot" }, h("span", null, `Pot ${bbText(pot, bb)}`), totalLine ? h("span", { class: "tbl-pot-total" }, totalLine) : null),
    ),
    spots,
    seats,
  );
}

function spotContent(
  s: GameState,
  seat: number,
  o: TableViewOptions,
  active: boolean,
  handLabel: string | null,
): { content: (HTMLElement | string)[]; tone?: string } | null {
  const p = s.seats[seat]!;
  const bb = s.config.bigBlind;
  if (!p.inHand) return null;
  if (s.phase === "finie") {
    if (o.revealing) return p.allIn ? { content: [h("b", null, "Tapis")], tone: "allin" } : null;
    const res = s.result;
    if (!res) return null;
    const won = res.won[seat] ?? 0;
    const parts: (HTMLElement | string)[] = [];
    if (handLabel) parts.push(h("span", { class: "tbl-spot-label" }, handLabel));
    if (won > 0) parts.push(h("b", null, `+${bbText(won, bb)}`));
    if (parts.length === 0) {
      if (p.folded) return { content: ["Couché"], tone: "fold" };
      return null;
    }
    return { content: parts, tone: won > 0 ? "win" : undefined };
  }
  if (p.folded) return { content: ["Couché"], tone: "fold" };
  if (active && !p.isHero) return { content: [h("span", { class: "tbl-dots" }, "•••")], tone: "think" };
  let last: ActionRecord | undefined;
  for (let i = s.history.length - 1; i >= 0; i--) {
    const r = s.history[i]!;
    if (r.street !== s.street) break;
    if (r.seat === seat && r.kind !== "uncalled") {
      last = r;
      break;
    }
  }
  if (p.allIn) return { content: [h("span", { class: "tbl-spot-label" }, "Tapis"), p.streetBet > 0 ? h("b", null, bbText(p.streetBet, bb)) : ""], tone: "allin" };
  if (!last) return p.streetBet > 0 ? { content: [h("b", null, bbText(p.streetBet, bb))] } : null;
  const label = KIND_SHORT[last.kind] ?? "";
  const content: (HTMLElement | string)[] = [h("span", { class: "tbl-spot-label" }, label)];
  if (p.streetBet > 0) content.push(h("b", null, bbText(p.streetBet, bb)));
  return { content, tone: last.kind === "bet" || last.kind === "raise" ? "raise" : last.kind === "check" ? "check" : undefined };
}

/** Résultat en BB : une ligne par pot. */
export function resultLines(s: GameState): string[] {
  const res = s.result;
  if (!res) return [];
  const bb = s.config.bigBlind;
  const name = (seat: number) => (s.seats[seat]!.isHero ? "Toi" : s.seats[seat]!.name);
  const lines: string[] = [];
  for (const pot of res.pots) {
    const prefix = res.pots.length > 1 ? `${pot.label} (${bbText(pot.amount, bb)}) : ` : "";
    const avec = pot.handLabel ? ` avec ${pot.handLabel.charAt(0).toLowerCase()}${pot.handLabel.slice(1)}` : "";
    if (pot.winners.length === 1) {
      const w = pot.winners[0]!;
      const verb = s.seats[w]!.isHero ? "Tu gagnes" : `${name(w)} gagne`;
      lines.push(`${prefix}${verb} ${bbText(pot.shares[0]!, bb)}${avec}.`);
    } else {
      lines.push(`${prefix}Partage entre ${pot.winners.map(name).join(" et ")} (${bbText(pot.amount, bb)})${avec}.`);
    }
  }
  if (!res.showdown) lines.push("Tout le monde s'est couché : pas d'abattage.");
  const heroIdx = heroSeat(s);
  const net = res.net[heroIdx] ?? 0;
  lines.push(`Ton bilan sur la main : ${bbSigned(net, bb)}.`);
  return lines;
}
