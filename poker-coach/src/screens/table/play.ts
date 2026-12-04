/**
 * Table d'entraînement — déroulement d'une partie (héros + bots), actions du héros, coach, résultat.
 */
import { makeRng } from "../../core/cards";
import {
  type Action,
  type GameState,
  type LegalActions,
  STREET_NAMES_FR,
  applyAction,
  currentPlayer,
  heroSeat,
  historyByStreet,
  isGameOver,
  isHandOver,
  legalActions,
  rebuy,
  serializeGame,
  startHand,
} from "../../core/game";
import { decideBot } from "../../core/bots";
import { type CoachReview, type HandReview, type Verdict, atStreet, reviewHand, reviewHeroAction } from "../../core/coach";
import { h, mount } from "../../ui/dom";
import { toast } from "../../ui/components";
import { remove, save } from "../../data/storage";
import { bbNum, bbSigned, bbText } from "./format";
import { drawTable, resultLines } from "./view";
import { type TableSettings, recordHand, saveSettings } from "./stats";

export interface PlayOptions {
  state: GameState;
  settings: TableSettings;
  /** Retour à l'écran de départ (la partie reste sauvegardée). */
  onQuit(): void;
}

const BOT_DELAY = 800;
const BOT_DELAY_FAST = 450; // quand le héros n'est plus dans le coup
const REVEAL_DELAY = 900;

const VERDICT_UI: Record<Verdict, { icon: string; label: string }> = {
  bien: { icon: "👍", label: "Bien joué" },
  discutable: { icon: "🤔", label: "Discutable" },
  erreur: { icon: "💡", label: "À revoir" },
};

export function renderPlay(root: HTMLElement, opts: PlayOptions): () => void {
  const settings = opts.settings;
  let s = opts.state;
  let boardShown = s.board.length;
  let coachReview: CoachReview | null = null;
  let handReview: HandReview | null = null;
  let handDone = false;
  let logOpen = false;
  let coachOpen = false;
  /** Vrai juste après une nouvelle analyse (pour n'animer le bandeau qu'une fois). */
  let coachFresh = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  let raiseTo = 0;
  const botRng = makeRng((Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0);
  const hero = heroSeat(s);
  const bb = s.config.bigBlind;

  const schedule = (fn: () => void, ms: number) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (!disposed) fn();
    }, ms);
  };

  const persist = () => save("table.game", serializeGame(s));

  /* ---------------- Boucle de jeu ---------------- */

  function advance(): void {
    if (disposed) return;
    persist();
    if (s.phase === "attente") {
      nextHand();
      return;
    }
    if (isHandOver(s)) {
      if (boardShown < s.board.length) {
        draw();
        schedule(() => {
          boardShown = boardShown < 3 ? 3 : boardShown + 1;
          advance();
        }, REVEAL_DELAY);
        return;
      }
      finishHand();
      draw();
      return;
    }
    const seat = currentPlayer(s);
    if (seat === hero) {
      const la = legalActions(s);
      if (la) raiseTo = defaultRaise(s, la);
      draw();
      return;
    }
    draw();
    const heroIn = s.seats[hero] && s.seats[hero]!.inHand && !s.seats[hero]!.folded;
    schedule(() => {
      try {
        s = applyAction(s, decideBot(s, seat, undefined, botRng));
      } catch (e) {
        console.error(e);
        toast("Erreur du bot : il se couche.");
        s = applyAction(s, { type: "fold" });
      }
      afterApply();
      advance();
    }, heroIn ? BOT_DELAY : BOT_DELAY_FAST);
  }

  function afterApply(): void {
    if (!s.runout) boardShown = s.board.length;
  }

  function finishHand(): void {
    if (handDone) return;
    handDone = true;
    try {
      handReview = s.seats[hero]?.inHand ? reviewHand(s, hero) : null;
    } catch (e) {
      console.error(e);
      handReview = null;
    }
    recordHand(s, handReview, `${settings.gameId ?? "x"}:${s.handNumber}`);
  }

  function nextHand(): void {
    if (timer) clearTimeout(timer);
    if (botsAllOut(s) || isGameOver(s)) {
      draw();
      return;
    }
    s = startHand(s);
    coachReview = null;
    handReview = null;
    handDone = false;
    boardShown = 0;
    advance();
  }

  function heroAct(action: Action): void {
    if (disposed || currentPlayer(s) !== hero) return;
    let review: CoachReview | null = null;
    try {
      if (settings.coach) review = reviewHeroAction(s, action, { rng: makeRng(1000 + s.history.length) });
      s = applyAction(s, action);
    } catch (e) {
      toast((e as Error).message);
      return;
    }
    coachReview = review;
    coachFresh = true;
    coachOpen = false;
    afterApply();
    advance();
  }

  /* ---------------- Affichage ---------------- */

  function draw(): void {
    if (disposed) return;
    const revealing = isHandOver(s) && boardShown < s.board.length;
    const shownStreet = !revealing ? s.street : boardShown >= 5 ? "river" : boardShown === 4 ? "turn" : boardShown === 3 ? "flop" : "preflop";
    const status = s.handNumber > 0 ? `Main ${s.handNumber} · ${STREET_NAMES_FR[shownStreet]}` : "Nouvelle partie";
    const top = h(
      "div",
      { class: "tbl-top" },
      h("div", { class: "tbl-top-info" }, h("b", null, status)),
      h(
        "button",
        {
          type: "button",
          class: ["tbl-chip-btn", settings.coach && "on"],
          "aria-pressed": String(settings.coach),
          onclick: () => {
            settings.coach = !settings.coach;
            saveSettings(settings);
            if (!settings.coach) coachReview = null;
            draw();
          },
        },
        settings.coach ? "🎓 Coach : oui" : "🎓 Coach : non",
      ),
      h("button", { type: "button", class: "tbl-chip-btn", onclick: () => opts.onQuit() }, "Quitter"),
    );

    const parts: HTMLElement[] = [top, drawTable(s, { boardShown, revealing })];

    if (coachReview && settings.coach && !(isHandOver(s) && !revealing)) parts.push(coachBanner(coachReview));

    if (s.phase === "enCours" && currentPlayer(s) === hero) {
      const la = legalActions(s);
      if (la) parts.push(actionPanel(la));
    } else if (s.phase === "enCours" || revealing) {
      const seat = currentPlayer(s);
      const who = seat >= 0 ? s.seats[seat]!.name : "";
      parts.push(
        h(
          "div",
          { class: "tbl-actions tbl-waiting" },
          revealing ? "Tapis ! On dévoile le tableau…" : `${s.seats[seat]?.avatar ?? ""} ${who} réfléchit…`,
          s.seats[hero]?.folded ? h("div", { class: "small muted" }, "Tu t'es couché : la main se termine sans toi.") : null,
        ),
      );
    } else {
      parts.push(endPanel());
    }

    parts.push(logPanel());
    parts.push(h("p", { class: "tbl-fictif small muted center" }, "🪙 Jetons fictifs, aucun argent réel : ici, on s'entraîne."));
    mount(root, h("div", { class: "tbl-play" }, parts));
    if (isHandOver(s) && !revealing) {
      // Fait apparaître le début du résultat sans cacher la table.
      const end = root.querySelector<HTMLElement>(".tbl-end");
      if (end) {
        const target = end.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.6;
        if (target > window.scrollY) window.scrollTo({ top: target, behavior: "smooth" });
      }
    }
  }

  function coachBanner(r: CoachReview): HTMLElement {
    const ui = VERDICT_UI[r.verdict];
    const head = [
      h("span", { class: "tbl-coach-icon" }, ui.icon),
      h("b", null, ui.label),
      h("span", { class: "tbl-coach-street" }, ` · ton action ${atStreet(r.street)}`),
      h("span", { class: "tbl-coach-msg" }, stripLabel(r.message, ui.label)),
    ];
    const fresh = coachFresh;
    coachFresh = false;
    if (!r.detail && !r.chartId) return h("div", { class: ["tbl-coach", `tbl-v-${r.verdict}`, fresh && "tbl-fresh"], role: "status" }, h("div", { class: "tbl-coach-head" }, head));
    const det = h(
      "details",
      { class: ["tbl-coach", `tbl-v-${r.verdict}`, fresh && "tbl-fresh"], role: "status", open: coachOpen },
      h("summary", { class: "tbl-coach-head" }, head, h("span", { class: "tbl-coach-why" }, "Pourquoi ?")),
      r.detail ? h("p", null, r.detail) : null,
      r.chartId ? h("a", { href: `#/charts/${r.chartId}` }, "Voir le tableau préflop") : null,
    ) as HTMLDetailsElement;
    det.addEventListener("toggle", () => {
      coachOpen = det.open;
    });
    return det;
  }

  function actionPanel(la: LegalActions): HTMLElement {
    const toCall = la.montantPourSuivre;
    const callLabel = la.peutChecker ? "Checker" : toCall >= la.tapis ? `Suivre (tapis) ${bbText(toCall, bb)}` : `Suivre ${bbText(toCall, bb)}`;
    const callAct: Action = la.peutChecker ? { type: "check" } : { type: "call" };

    const info = h(
      "div",
      { class: "tbl-turn" },
      h("b", null, "À toi !"),
      la.peutChecker
        ? h("span", null, ` Personne n'a misé : tu peux checker. Pot ${bbText(la.pot, bb)}.`)
        : h(
            "span",
            null,
            ` Pour suivre : ${bbText(toCall, bb)} (pot ${bbText(la.pot, bb)}).`,
            settings.coach ? h("span", { class: "muted" }, ` Il te faut ~${Math.round((toCall / (la.pot + toCall)) * 100)} % de chances de gagner pour suivre.`) : null,
          ),
    );

    const buttons = h(
      "div",
      { class: "tbl-btns" },
      h("button", { type: "button", class: "btn tbl-btn tbl-btn-fold", dataset: { act: "fold" }, onclick: () => heroAct({ type: "fold" }) }, "Se coucher"),
      h("button", { type: "button", class: "btn tbl-btn tbl-btn-call", dataset: { act: la.peutChecker ? "check" : "call" }, onclick: () => heroAct(callAct) }, callLabel),
    );

    if (!la.peutRelancer) return h("div", { class: "tbl-actions" }, info, buttons);

    const min = la.relanceMin;
    const max = la.relanceMax;
    raiseTo = clamp(raiseTo, min, max);
    const verb = la.typeRelance === "bet" ? "Miser" : "Relancer à";
    const raiseBtn = h("button", { type: "button", class: "btn btn-primary tbl-btn tbl-btn-raise", dataset: { act: "raise" } }) as HTMLButtonElement;
    const amountEl = h("output", { class: "tbl-amount" });
    const slider = h("input", { type: "range", class: "tbl-slider", min: String(min), max: String(max), step: "1", value: String(raiseTo), "aria-label": "Montant de la relance" }) as HTMLInputElement;
    const update = () => {
      const allin = raiseTo >= max;
      raiseBtn.textContent = allin ? `Tapis ${bbText(max, bb)}` : `${verb} ${bbText(raiseTo, bb)}`;
      amountEl.textContent = allin ? `Tapis : ${bbNum(max, bb)} BB` : `${bbNum(raiseTo, bb)} BB`;
      slider.value = String(raiseTo);
      for (const b of shortcuts.querySelectorAll<HTMLButtonElement>("button")) b.classList.toggle("on", Number(b.dataset.to) === raiseTo);
    };
    const setTo = (v: number) => {
      raiseTo = snap(v, min, max, bb);
      update();
    };
    slider.addEventListener("input", () => setTo(Number(slider.value)));
    raiseBtn.addEventListener("click", () => heroAct(raiseTo >= max ? { type: "allin" } : { type: la.typeRelance, amount: raiseTo }));

    const potAfterCall = la.pot + toCall;
    const frac = (f: number) => clamp(Math.round(la.miseAPayer + f * potAfterCall), min, max);
    const options: { label: string; to: number }[] = [
      { label: "Min", to: min },
      { label: "½ pot", to: frac(0.5) },
      { label: "⅔ pot", to: frac(2 / 3) },
      { label: "Pot", to: frac(1) },
      { label: "Tapis", to: max },
    ];
    const shortcuts = h(
      "div",
      { class: "tbl-shortcuts" },
      options.map((o) => h("button", { type: "button", class: "tbl-short", dataset: { to: String(o.to), size: o.label }, onclick: () => setTo(o.to) }, o.label)),
    );
    const stepBtn = (sign: number, label: string) =>
      h("button", { type: "button", class: "tbl-step", "aria-label": sign > 0 ? "Augmenter d'une BB" : "Diminuer d'une BB", onclick: () => setTo(raiseTo + sign * bb) }, label);
    const sliderRow = h("div", { class: "tbl-slider-row" }, stepBtn(-1, "−"), slider, stepBtn(1, "+"), amountEl);
    buttons.appendChild(raiseBtn);
    update();
    return h("div", { class: "tbl-actions" }, info, shortcuts, sliderRow, buttons);
  }

  function endPanel(): HTMLElement {
    const heroP = s.seats[hero]!;
    const items: (HTMLElement | null)[] = [];
    if (s.result) {
      const net = s.result.net[hero] ?? 0;
      items.push(
        h("div", { class: ["tbl-end-title", net > 0 ? "good" : net < 0 ? "bad" : ""] }, net > 0 ? `🎉 Main gagnée : ${bbSigned(net, bb)}` : net < 0 ? `Main perdue : ${bbSigned(net, bb)}` : "Main à zéro"),
        h("ul", { class: "tbl-end-lines" }, resultLines(s).slice(0, -1).map((l) => h("li", null, l))),
      );
    }
    if (settings.coach && handReview && handReview.decisions.length > 0) {
      const b = handReview.bilan;
      items.push(
        h(
          "div",
          { class: "tbl-review" },
          h("div", { class: "tbl-review-head" }, "🎓 ", h("b", null, "Le coach"), h("span", { class: "tbl-bilan" }, chip("bien", b.bien), chip("discutable", b.discutable), chip("erreur", b.erreur))),
          h("p", { class: "small" }, handReview.resume),
          h("ul", { class: "tbl-tips" }, handReview.conseils.map((c) => h("li", null, c))),
        ),
      );
    }

    const botsOut = botsAllOut(s);
    if (botsOut) {
      remove("table.game");
      items.push(
        h("div", { class: "callout callout-tip" }, h("b", null, "🏆 Bravo ! "), "Tu as éliminé tous les adversaires. Belle partie d'entraînement."),
        h("button", { type: "button", class: "btn btn-primary btn-block tbl-next", dataset: { act: "newgame" }, onclick: () => opts.onQuit() }, "Nouvelle partie"),
      );
    } else if (heroP.stack === 0) {
      items.push(
        h("div", { class: "callout callout-warning" }, "Tu n'as plus de jetons. Tu peux recharger ton tapis (jetons fictifs) pour continuer à t'entraîner."),
        h(
          "button",
          {
            type: "button",
            class: "btn btn-primary btn-block tbl-next",
            dataset: { act: "rebuy" },
            onclick: () => {
              s = rebuy(s, hero);
              toast(`Tapis rechargé : ${bbText(s.config.startingStack, bb)}`);
              nextHand();
            },
          },
          `Recharger ${bbText(s.config.startingStack, bb)} et continuer`,
        ),
        h("button", { type: "button", class: "btn btn-ghost btn-block", dataset: { act: "stop" }, onclick: () => { remove("table.game"); opts.onQuit(); } }, "Arrêter la partie"),
      );
    } else {
      items.push(h("button", { type: "button", class: "btn btn-primary btn-block tbl-next", dataset: { act: "next" }, onclick: () => nextHand() }, "Main suivante ▶"));
    }
    return h("section", { class: "tbl-end" }, items);
  }

  function chip(v: Verdict, count: number): HTMLElement | null {
    if (!count) return null;
    return h("span", { class: ["tbl-vchip", `tbl-v-${v}`], title: VERDICT_UI[v].label }, `${VERDICT_UI[v].icon} ${count}`);
  }

  function logPanel(): HTMLElement {
    const by = historyByStreet(s);
    const sections: HTMLElement[] = [];
    for (const st of ["preflop", "flop", "turn", "river"] as const) {
      const recs = by[st];
      if (!recs.length) continue;
      // Pendant la révélation, ne pas dévoiler les rues pas encore montrées.
      const lines = recs.filter((r) => r.kind !== "deal" || (r.cards && s.board.indexOf(r.cards[0]!) < boardShown));
      if (st !== "preflop" && !lines.some((r) => r.kind === "deal")) continue;
      sections.push(
        h(
          "div",
          { class: "tbl-log-street" },
          h("div", { class: "tbl-log-title" }, STREET_NAMES_FR[st]),
          h("ul", null, lines.map((r) => h("li", { class: [r.seat === hero && "tbl-log-hero", r.kind === "deal" && "tbl-log-deal"] }, r.text))),
        ),
      );
    }
    const det = h(
      "details",
      { class: "tbl-log", open: logOpen },
      h("summary", null, "📜 Journal de la main ", h("span", { class: "muted small" }, `(montants en jetons, 1 BB = ${bb})`)),
      sections.length ? sections : h("p", { class: "muted small" }, "Rien pour l'instant."),
      s.phase === "finie" && s.result && boardShown >= s.board.length ? h("div", { class: "tbl-log-street" }, h("div", { class: "tbl-log-title" }, "Résultat"), h("ul", null, s.result.summary.map((t) => h("li", null, t)))) : null,
    ) as HTMLDetailsElement;
    det.addEventListener("toggle", () => {
      logOpen = det.open;
    });
    return det;
  }

  advance();

  return () => {
    disposed = true;
    if (timer) clearTimeout(timer);
    timer = null;
  };
}

/* ---------------- Outils ---------------- */

/** « Discutable : le tableau… » → « Le tableau… » quand le libellé est déjà affiché. */
function stripLabel(message: string, label: string): string {
  const m = /^([^:]{2,20}) : (.+)$/s.exec(message);
  if (!m) return message;
  const head = m[1]!.toLowerCase();
  if (head !== label.toLowerCase() && head !== "discutable" && head !== "bien joué") return message;
  return m[2]!.charAt(0).toUpperCase() + m[2]!.slice(1);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Arrondit à la demi-BB (sauf aux bornes). */
function snap(v: number, min: number, max: number, bb: number): number {
  const unit = Math.max(1, Math.round(bb / 2));
  let r = Math.round(v / unit) * unit;
  if (v >= max || r >= max) return max;
  if (r < min) r = min;
  return r;
}

/** Relance proposée par défaut : 3× la mise (préflop) ou ⅔ du pot (après le flop). */
function defaultRaise(s: GameState, la: LegalActions): number {
  if (!la.peutRelancer) return 0;
  let to: number;
  if (s.street === "preflop") {
    const limpers = s.history.filter((r) => r.street === "preflop" && r.kind === "call").length;
    to = la.miseAPayer <= s.config.bigBlind ? s.config.bigBlind * (3 + limpers) : la.miseAPayer * 3;
  } else {
    to = la.miseAPayer + (2 / 3) * (la.pot + la.montantPourSuivre);
  }
  return snap(clamp(Math.round(to), la.relanceMin, la.relanceMax), la.relanceMin, la.relanceMax, s.config.bigBlind);
}

/** Vrai si tous les bots n'ont plus de jetons (hors main en cours). */
export function botsAllOut(s: GameState): boolean {
  if (s.phase === "enCours") return false;
  return s.seats.every((p) => p.isHero || p.stack === 0);
}
