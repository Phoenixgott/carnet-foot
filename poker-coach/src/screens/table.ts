/**
 * Écran « Table d'entraînement » — propriétaire : agent L2.
 * Partie de Texas Hold'em No Limit contre l'ordinateur, avec des jetons fictifs, et un coach optionnel.
 * Écran de départ (réglages, reprise, statistiques) puis table (src/screens/table/play.ts).
 */
import "./table.css";
import { type BotStyle, type GameState, createTable, deserializeGame, heroSeat } from "../core/game";
import { BOT_PROFILES, BOT_STYLES, tableWithBots } from "../core/bots";
import { shuffle } from "../core/cards";
import { h, mount } from "../ui/dom";
import { button, panel, pct, segmented, stat } from "../ui/components";
import { load, remove } from "../data/storage";
import type { Screen } from "../ui/screen";
import { renderPlay, botsAllOut } from "./table/play";
import { BLIND_LEVELS, STACK_CHOICES, type TableSettings, loadSettings, loadStats, resetStats, saveSettings } from "./table/stats";
import { bbText, signedBB } from "./table/format";

function loadSavedGame(): GameState | null {
  const text = load<string | null>("table.game", null);
  if (!text || typeof text !== "string") return null;
  try {
    const s = deserializeGame(text);
    if (heroSeat(s) < 0 || botsAllOut(s)) return null;
    return s;
  } catch {
    remove("table.game");
    return null;
  }
}

function newGame(settings: TableSettings): GameState {
  const n = settings.opponents;
  const styles: BotStyle[] = settings.mix ? shuffle(BOT_STYLES.slice()).slice(0, n) : settings.styles.slice(0, n);
  const blinds = BLIND_LEVELS[settings.blinds]!;
  const stack = settings.stackBB * blinds.bb;
  settings.gameId = Date.now().toString(36);
  saveSettings(settings);
  return createTable({
    players: tableWithBots("Toi", styles, stack),
    smallBlind: blinds.sb,
    bigBlind: blinds.bb,
    startingStack: stack,
    rechargeHero: false,
    rechargeBots: false,
    firstButton: Math.floor(Math.random() * (n + 1)),
    seed: (Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0,
  });
}

export const screen: Screen = {
  id: "table",
  title: "Table d'entraînement",
  render(root) {
    let cleanupPlay: (() => void) | null = null;

    const showPlay = (state: GameState, settings: TableSettings) => {
      cleanupPlay?.();
      cleanupPlay = renderPlay(root, { state, settings, onQuit: showSetup });
      window.scrollTo(0, 0);
    };

    function showSetup(): void {
      cleanupPlay?.();
      cleanupPlay = null;
      renderSetup(root, showPlay);
      window.scrollTo(0, 0);
    }

    showSetup();
    return () => cleanupPlay?.();
  },
};

/* ------------------------------------------------------------------ */
/* Écran de départ                                                     */
/* ------------------------------------------------------------------ */

function renderSetup(root: HTMLElement, play: (s: GameState, settings: TableSettings) => void): void {
  const settings = loadSettings();
  const saved = loadSavedGame();

  const intro = h(
    "div",
    { class: "tbl-intro" },
    h("div", { class: "tbl-intro-icon", "aria-hidden": "true" }, "🃏"),
    h("div", null, h("b", null, "Joue contre l'ordinateur"), h("div", { class: "small muted" }, "Jetons fictifs, aucun argent : c'est un terrain d'entraînement. Le coach commente tes décisions après coup.")),
  );

  let resume: HTMLElement | null = null;
  if (saved) {
    const hp = saved.seats[heroSeat(saved)]!;
    const bots = saved.seats.filter((p) => !p.isHero && p.stack > 0).length;
    resume = panel(
      "Partie en cours",
      h(
        "p",
        { class: "small muted" },
        `Main n° ${saved.handNumber} · ton tapis : ${bbText(hp.stack + hp.committed, saved.config.bigBlind)} · ${bots} adversaire${bots > 1 ? "s" : ""} encore en jeu.`,
      ),
      h("button", { type: "button", class: "btn btn-primary btn-block tbl-big", id: "tbl-resume", onclick: () => play(saved, settings) }, "▶ Reprendre la partie"),
    );
  }

  // Adversaires
  const stylesBox = h("div", { class: "tbl-styles" });
  const drawStyles = () => {
    if (settings.mix) {
      mount(stylesBox, h("p", { class: "small muted" }, "Styles tirés au hasard parmi : ", BOT_STYLES.map((st) => `${BOT_PROFILES[st].avatar} ${BOT_PROFILES[st].nom}`).join(", "), "."));
      return;
    }
    const rows: HTMLElement[] = [];
    for (let i = 0; i < settings.opponents; i++) {
      const cur = settings.styles[i]!;
      const prof = BOT_PROFILES[cur];
      rows.push(
        h(
          "div",
          { class: "tbl-style-row" },
          h("div", { class: "tbl-style-label small" }, `Adversaire ${i + 1} : `, h("b", null, `${prof.avatar} ${prof.nom}`), h("span", { class: "muted" }, ` — ${prof.description}`)),
          h(
            "div",
            { class: "tbl-style-pick", role: "radiogroup" },
            BOT_STYLES.map((st) =>
              h(
                "button",
                {
                  type: "button",
                  role: "radio",
                  "aria-checked": String(st === cur),
                  "aria-label": BOT_PROFILES[st].nom,
                  title: BOT_PROFILES[st].nom,
                  class: ["seg", st === cur && "active"],
                  onclick: () => {
                    settings.styles[i] = st;
                    saveSettings(settings);
                    drawStyles();
                  },
                },
                h("span", { class: "tbl-emoji" }, BOT_PROFILES[st].avatar),
              ),
            ),
          ),
        ),
      );
    }
    mount(stylesBox, rows);
  };
  drawStyles();

  const blindsOpts = BLIND_LEVELS.map((b, i) => ({ value: i, label: `${b.sb}/${b.bb}` }));
  const config = panel(
    "Nouvelle partie",
    h("div", { class: "tbl-field-label" }, "Nombre d'adversaires"),
    segmented(
      [1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) })),
      settings.opponents,
      (v) => {
        settings.opponents = v;
        saveSettings(settings);
        drawStyles();
      },
    ),
    h("div", { class: "tbl-field-label" }, "Style des adversaires"),
    segmented(
      [
        { value: "mix", label: "🎲 Mélange" },
        { value: "pick", label: "✋ Je choisis" },
      ],
      settings.mix ? "mix" : "pick",
      (v) => {
        settings.mix = v === "mix";
        saveSettings(settings);
        drawStyles();
      },
    ),
    stylesBox,
    h("div", { class: "tbl-field-label" }, "Tapis de départ"),
    segmented(
      STACK_CHOICES.map((v) => ({ value: v, label: `${v} BB` })),
      settings.stackBB,
      (v) => {
        settings.stackBB = v;
        saveSettings(settings);
      },
    ),
    h("p", { class: "tbl-hint small muted" }, "100 BB = 100 grosses blindes, le tapis classique d'une partie « cash game »."),
    h("div", { class: "tbl-field-label" }, "Blindes (fictives)"),
    segmented(blindsOpts, settings.blinds, (v) => {
      settings.blinds = v;
      saveSettings(settings);
    }),
    h("p", { class: "tbl-hint small muted" }, "Petite blinde / grosse blinde, en jetons. Les montants sont affichés en BB à la table."),
    h("div", { class: "tbl-field-label" }, "Coach"),
    segmented(
      [
        { value: "on", label: "🎓 Activé" },
        { value: "off", label: "Désactivé" },
      ],
      settings.coach ? "on" : "off",
      (v) => {
        settings.coach = v === "on";
        saveSettings(settings);
      },
    ),
    h("p", { class: "tbl-hint small muted" }, "Activé : un petit avis après chacune de tes actions et un bilan à la fin de chaque main."),
    h(
      "button",
      {
        type: "button",
        class: "btn btn-primary btn-block tbl-big tbl-go",
        id: "tbl-play-btn",
        onclick: () => {
          remove("table.game");
          play(newGame(settings), settings);
        },
      },
      "🃏 Jouer",
    ),
    saved ? h("p", { class: "small muted center" }, "Une nouvelle partie remplace la partie en cours.") : null,
  );

  mount(root, h("div", { class: "tbl-setup" }, intro, resume, config, statsPanel(root, play)));
}

function statsPanel(root: HTMLElement, play: (s: GameState, settings: TableSettings) => void): HTMLElement {
  const st = loadStats();
  if (st.hands === 0) {
    return panel("Tes statistiques", h("p", { class: "small muted" }, "Joue quelques mains : tes statistiques de séance apparaîtront ici (mains jouées, gains en BB, VPIP, PFR, avis du coach)."));
  }
  const decisions = st.bien + st.discutable + st.erreur;
  const since = new Date(st.since);
  const sinceText = isNaN(since.getTime()) ? "" : ` depuis le ${since.toLocaleDateString("fr-FR")}`;
  return panel(
    "Tes statistiques",
    h("p", { class: "small muted" }, `Toutes tes parties à la table${sinceText}.`),
    h(
      "div",
      { class: "grid-2 tbl-stats" },
      stat("Mains jouées", String(st.hands)),
      stat("Gains / pertes", signedBB(st.netBB), st.netBB > 0.05 ? "good" : st.netBB < -0.05 ? "bad" : "neutral"),
      stat("VPIP (mains jouées)", pct(st.vpip / st.hands, 0)),
      stat("PFR (relances préflop)", pct(st.pfr / st.hands, 0)),
      stat("Décisions « bien »", decisions ? pct(st.bien / decisions, 0) : "—", decisions && st.bien / decisions >= 0.6 ? "good" : "neutral"),
      stat("Décisions analysées", String(decisions)),
    ),
    h(
      "ul",
      { class: "tbl-explain small muted" },
      h("li", null, h("b", null, "VPIP"), " : part des mains où tu mets des jetons volontairement avant le flop. Repère : 20 à 28 % à 6 joueurs."),
      h("li", null, h("b", null, "PFR"), " : part des mains où tu relances avant le flop. Un PFR proche du VPIP = jeu agressif, c'est bien."),
      h("li", null, h("b", null, "Gains en BB"), " : sur peu de mains, le hasard domine. Juge-toi sur la qualité des décisions."),
    ),
    button(
      "Remettre à zéro",
      () => {
        if (confirm("Effacer tes statistiques de la table d'entraînement ?")) {
          resetStats();
          renderSetup(root, play);
        }
      },
      "ghost",
      { class: "btn btn-ghost btn-block small" },
    ),
  );
}
