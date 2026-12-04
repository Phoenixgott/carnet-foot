/**
 * Coach de la table d'entraînement — propriétaire : agent L.
 *
 * Retour pédagogique sur les décisions du héros, APRÈS coup, à la table d'entraînement contre l'ordinateur
 * (jamais pendant une vraie partie en ligne).
 *   - Préflop : comparaison avec le tableau PREFLOP_CHARTS de la situation (ouverture, défense de la BB,
 *     face à une relance, face à un 3-bet) ; sinon « pas de tableau pour cette situation » + repère simple.
 *   - Après le flop : équité estimée (contre des mains au hasard, corrigée face à une mise) comparée
 *     aux cotes du pot ; alerte si on jette une main très forte ou si on suit sans les cotes ;
 *     conseil de miser pour la valeur avec une main forte.
 * Ton bienveillant, phrases courtes, tutoiement.
 */
import { type Card, type Combo, cardLabel, makeRng } from "./cards";
import { categoryOf, describeHand, evaluate, evaluatePartial } from "./evaluator";
import { findOuts } from "./odds";
import { handClass } from "./ranges";
import type { ChartCell, PreflopChart } from "./types";
import {
  type Action,
  type ActionRecord,
  type GameState,
  type Street,
  STREET_NAMES_FR,
  formatChips,
  heroSeat as findHeroSeat,
  legalActions,
  positionOf,
  potTotal,
  replayHand,
  validateAction,
} from "./game";
import { HAND_PERCENTILE, chartById, chartFrequencies, estimateEquity, preflopSituation, type PreflopSituation } from "./bots";

export type Verdict = "bien" | "discutable" | "erreur";

export interface CoachReview {
  verdict: Verdict;
  /** Phrase courte : « Bien joué : le tableau conseille aussi de relancer. » */
  message: string;
  /** Une à trois phrases d'explication. */
  detail: string;
  street: Street;
  action: Action;
  /** Tableau utilisé (préflop), null s'il n'y en a pas. */
  chartId: string | null;
  /** Équité estimée (après le flop), 0..1. */
  equity?: number;
  /** Équité nécessaire pour suivre (cotes du pot), 0..1. */
  needed?: number;
}

export interface ReviewOptions {
  /** Tirages Monte-Carlo pour l'équité (défaut 3000). */
  iterations?: number;
  rng?: () => number;
}

const pctFr = (x: number) => `${Math.round(x * 100)} %`;
/** « environ 34 % » ou « moins de 1 % ». */
const approx = (x: number): string => (x < 0.01 ? "moins de 1 %" : `environ ${pctFr(x)}`);

/** « au flop », « au turn », « à la river ». */
export function atStreet(street: Street): string {
  return street === "river" ? "à la river" : street === "preflop" ? "avant le flop" : `au ${street}`;
}

type Kind = "fold" | "passive" | "aggressive";

function actionKind(s: GameState, action: Action): Kind {
  if (action.type === "fold") return "fold";
  if (action.type === "check" || action.type === "call") return "passive";
  if (action.type === "allin") {
    const p = s.seats[s.toAct]!;
    return p.streetBet + p.stack > s.betToMatch ? "aggressive" : "passive";
  }
  return "aggressive";
}

/**
 * Analyse une décision du joueur qui doit parler dans `before` (normalement le héros).
 * Lève l'erreur de validation (en français) si l'action est illégale.
 */
export function reviewHeroAction(before: GameState, action: Action, opts: ReviewOptions = {}): CoachReview {
  const err = validateAction(before, action);
  if (err) throw new Error(err);
  return before.street === "preflop" ? reviewPreflop(before, action) : reviewPostflop(before, action, opts);
}

/* ------------------------------------------------------------------ */
/* Préflop                                                             */
/* ------------------------------------------------------------------ */

function cellText(chart: PreflopChart, cell: ChartCell | undefined): string {
  if (!cell) return "Passer (se coucher)";
  const freqs: Record<string, number> = typeof cell === "string" ? { [cell]: 1 } : cell;
  const parts: string[] = [];
  let total = 0;
  for (const [k, f] of Object.entries(freqs)) {
    const label = chart.actions.find((a) => a.key === k)?.label ?? k;
    parts.push(f >= 1 ? label : `${label} (${pctFr(f)})`);
    total += f;
  }
  if (total < 1 - 1e-9) parts.push(`Passer (${pctFr(1 - total)})`);
  return parts.join(", ");
}

const KIND_FR: Record<Kind, string> = { fold: "te coucher", passive: "suivre", aggressive: "relancer" };

function reviewPreflop(s: GameState, action: Action): CoachReview {
  const seat = s.toAct;
  const p = s.seats[seat]!;
  const hole: Combo = [p.hole[0]!, p.hole[1]!];
  const cls = handClass(hole);
  const la = legalActions(s)!;
  const kind = actionKind(s, action);
  const sit = preflopSituation(s, seat);
  const pos = positionOf(s, seat);
  const bb = s.config.bigBlind;
  const handText = `${cardLabel(hole[0])} ${cardLabel(hole[1])} (${cls})`;
  const base = { street: "preflop" as Street, action, chartId: sit.chartId };

  if (kind === "fold" && la.peutChecker) {
    return {
      ...base,
      verdict: "erreur",
      message: "Ne te couche pas quand tu peux checker gratuitement.",
      detail: "Checker ne coûte rien : tu vois le flop sans payer. Se coucher ici, c'est jeter une chance de gagner le pot.",
    };
  }

  const chart = chartById(sit.chartId);
  const effBB = Math.min(p.stack + p.streetBet, maxOpponentStack(s, seat)) / bb;
  const depthNote = effBB < 40 ? ` Attention : ce tableau est prévu pour 100 BB, tu en as environ ${Math.round(effBB)}.` : "";
  const sizeNote = kind === "aggressive" ? sizingNote(s, action, sit, chart) : "";

  if (chart) {
    const cell = chart.hands[cls];
    const { aggressive, passive } = chartFrequencies(cell);
    const foldF = Math.max(0, 1 - aggressive - passive);
    const f = kind === "aggressive" ? aggressive : kind === "passive" ? passive : foldF;
    const reco = cellText(chart, cell);
    const detail = `${sit.label} (tu es ${pos}). Tableau « ${chart.title} » pour ${handText} : ${reco}.${sizeNote}${depthNote}`;
    const best: Kind = aggressive >= passive && aggressive >= foldF ? "aggressive" : passive >= foldF ? "passive" : "fold";
    if (f >= 0.5) return { ...base, verdict: "bien", message: `Bien joué : le tableau conseille aussi de ${KIND_FR[kind]}.`, detail };
    if (f >= 0.15) return { ...base, verdict: "bien", message: "Correct : le tableau mélange plusieurs actions avec cette main.", detail };
    if (f > 0) return { ...base, verdict: "discutable", message: `Discutable : le tableau conseille plutôt de ${KIND_FR[best]}.`, detail };
    // Action absente du tableau.
    const pct = HAND_PERCENTILE.get(cls) ?? 1;
    if (kind === "fold") {
      const strong = aggressive >= 0.5 && pct <= 0.1;
      return {
        ...base,
        verdict: strong ? "erreur" : "discutable",
        message: strong ? "Dommage : cette main est trop forte pour se coucher." : `Un peu trop prudent : le tableau conseille de ${KIND_FR[best]}.`,
        detail,
      };
    }
    if (foldF >= 0.999) {
      const far = pct > 0.45;
      return {
        ...base,
        verdict: far ? "erreur" : "discutable",
        message: far ? "À éviter : cette main se couche ici." : "Un peu trop large : le tableau couche cette main ici.",
        detail: detail + (kind === "passive" && sit.type === "ouverture" ? " Pas de limp : relance ou passe." : ""),
      };
    }
    const limpNote = kind === "passive" && sit.type === "ouverture" ? " Ouvrir en suivant la grosse blinde (limp) laisse entrer tout le monde à bas prix." : "";
    return { ...base, verdict: "discutable", message: `Discutable : le tableau conseille plutôt de ${KIND_FR[best]}.`, detail: detail + limpNote };
  }

  // Pas de tableau : repères simples.
  const g = guideline(sit, pos === "BB");
  const pct = HAND_PERCENTILE.get(cls) ?? 1;
  const reco: Kind = pct <= g.raise ? "aggressive" : pct <= g.call ? "passive" : "fold";
  const recoText = reco === "aggressive" ? "relancer" : reco === "passive" ? (la.peutChecker ? "checker" : "suivre") : "te coucher";
  const detail = `${sit.label} (tu es ${pos ?? "?"}). Repère simple pour ${handText} : ${recoText}. ${g.hint}${sizeNote}`;
  const rank = { fold: 0, passive: 1, aggressive: 2 } as const;
  const gap = Math.abs(rank[kind] - rank[reco]);
  let verdict: Verdict = gap === 0 ? "bien" : gap === 1 ? "discutable" : "erreur";
  if (kind === "passive" && la.peutChecker) verdict = "bien"; // checker en grosse blinde est toujours acceptable
  const message =
    verdict === "bien"
      ? "Pas de tableau pour cette situation, mais ton choix est raisonnable."
      : `Pas de tableau pour cette situation : ici, on conseille plutôt de ${recoText}.`;
  return { ...base, verdict, message, detail };
}

function guideline(sit: PreflopSituation, isBB: boolean): { raise: number; call: number; hint: string } {
  switch (sit.type) {
    case "ouverture":
      return { raise: 0.25, call: 0.25, hint: "Ouvre en relançant tes bonnes mains, passe les autres." };
    case "limpers":
      return { raise: 0.12, call: isBB ? 1 : 0.3, hint: "Contre des joueurs qui ont seulement suivi, relance tes bonnes mains un peu plus gros (+1 BB par joueur)." };
    case "relance":
      return { raise: 0.04, call: isBB ? 0.3 : 0.12, hint: "Face à une relance, joue nettement plus serré que pour ouvrir." };
    case "3bet":
      return { raise: 0.025, call: 0.08, hint: "Face à un 3-bet, continue surtout avec les paires moyennes et hautes et les grosses figures." };
    case "3betFroid":
      return { raise: 0.02, call: 0.05, hint: "Relance puis sur-relance devant toi : il faut une très grosse main pour continuer." };
    case "4bet":
      return { raise: 0.015, call: 0.03, hint: "Après un 4-bet, on continue presque seulement avec AA, KK, QQ et AK." };
  }
}

function maxOpponentStack(s: GameState, seat: number): number {
  let m = 0;
  for (const q of s.seats) if (q.seat !== seat && q.inHand && !q.folded) m = Math.max(m, q.stack + q.streetBet);
  return m;
}

function sizingNote(s: GameState, action: Action, sit: PreflopSituation, chart: PreflopChart | null): string {
  const p = s.seats[s.toAct]!;
  const to = action.type === "allin" ? p.streetBet + p.stack : (action.amount ?? 0);
  const bb = s.config.bigBlind;
  const toBB = to / bb;
  let note = "";
  if (sit.type === "ouverture" || sit.type === "limpers") {
    const max = 4 + sit.limpers;
    if (action.type === "allin" && toBB > 25) note = ` Faire tapis (${Math.round(toBB)} BB) pour ouvrir risque beaucoup pour gagner seulement les blindes.`;
    else if (toBB > max + 0.01) note = ` Ta relance (${fmtBB(toBB)} BB) est grosse : 2,5 à 3 BB suffisent (+1 BB par limper).`;
  } else if (sit.type === "relance") {
    const ratio = to / Math.max(1, s.betToMatch);
    if (ratio < 2.5) note = " Ta sur-relance est petite : vise environ 3 fois la relance (4 fois hors de position).";
  }
  if (chart?.sizing) note += ` Taille conseillée : ${chart.sizing.charAt(0).toLowerCase()}${chart.sizing.slice(1)}.`;
  return note;
}

function fmtBB(x: number): string {
  return (Math.round(x * 10) / 10).toString().replace(".", ",");
}

/* ------------------------------------------------------------------ */
/* Après le flop                                                       */
/* ------------------------------------------------------------------ */

function reviewPostflop(s: GameState, action: Action, opts: ReviewOptions): CoachReview {
  const seat = s.toAct;
  const p = s.seats[seat]!;
  const hole: Combo = [p.hole[0]!, p.hole[1]!];
  const board: Card[] = s.board.slice();
  const la = legalActions(s)!;
  const kind = actionKind(s, action);
  const opp = s.seats.filter((q) => q.seat !== seat && q.inHand && !q.folded).length;
  const rng = opts.rng ?? makeRng(0x5eed + s.history.length);
  const eq = estimateEquity(hole, board, Math.min(opp, 5), opts.iterations ?? 3000, rng);
  const fair = 1 / (Math.min(opp, 5) + 1);
  const strength = (eq - fair) / (1 - fair);
  const all = [...hole, ...board];
  const handLabel = describeHand(all);
  const cat = categoryOf(evaluate(all));
  const boardCat = categoryOf(evaluatePartial(board));
  let drawOuts = 0;
  if (board.length < 5) {
    for (const g of findOuts(hole, board).groups) if (g.category >= 4) drawOuts += g.cards.length;
  }
  const draw = drawOuts >= 8;
  const pot = potTotal(s);
  const base = { street: s.street, action, chartId: null, equity: eq };
  const fromBoard = cat >= 1 && cat === boardCat ? " (elle vient du tableau : tout le monde l'a)" : "";
  const youHave = `Tu as ${lowerFirst(handLabel)}${fromBoard}${draw ? ` et un tirage (${drawOuts} outs)` : ""}.`;

  if (la.peutChecker) {
    if (kind === "fold") {
      return { ...base, verdict: "erreur", message: "Ne te couche jamais quand tu peux checker.", detail: `Checker est gratuit : tu verrais la carte suivante sans payer. ${youHave}` };
    }
    if (kind === "passive") {
      if (strength >= 0.6 && opp <= 2) {
        return {
          ...base,
          verdict: "discutable",
          message: "Main forte : pense à miser pour la valeur.",
          detail: `${youHave} Ton équité estimée : ${approx(eq)} contre ${opp} adversaire${opp > 1 ? "s" : ""}. En checkant, tu laisses l'adversaire voir une carte gratuite et tu gagnes un petit pot.`,
        };
      }
      return { ...base, verdict: "bien", message: "Check raisonnable.", detail: `${youHave} Équité estimée : ${approx(eq)}. Avec une main moyenne ou faible, checker garde le pot petit.` };
    }
    // Mise.
    const p0 = s.seats[seat]!;
    const to = action.type === "allin" ? p0.streetBet + p0.stack : action.amount!;
    const frac = (to - p0.streetBet) / Math.max(1, pot);
    const sizeNote =
      frac < 0.25 ? " Ta mise est très petite : entre 1/3 et 2/3 du pot, elle rapporte plus." : frac > 1.5 ? ` Ta mise est très grosse (${fmtBB(frac)} fois le pot) : seules les meilleures mains te paieront.` : "";
    if (strength >= 0.45) {
      return { ...base, verdict: "bien", message: "Bonne mise pour la valeur.", detail: `${youHave} Équité estimée : ${approx(eq)}. Les mains moins fortes peuvent te payer.${sizeNote}` };
    }
    if (draw && s.street !== "river") {
      return { ...base, verdict: "bien", message: "Bon semi-bluff avec ton tirage.", detail: `${youHave} Tu peux gagner tout de suite si l'adversaire se couche, ou toucher ton tirage.${sizeNote}` };
    }
    const cbet = isPreflopAggressor(s, seat) && s.street === "flop" && opp === 1;
    if (cbet) {
      return { ...base, verdict: "bien", message: "Mise de continuation : correct en tête-à-tête.", detail: `Tu as relancé avant le flop : une petite mise au flop gagne souvent le pot. ${youHave}${sizeNote}` };
    }
    return {
      ...base,
      verdict: "discutable",
      message: opp >= 2 ? "Bluff risqué contre plusieurs adversaires." : "Bluff risqué : ta main a peu de chances.",
      detail: `${youHave} Équité estimée : ${approx(eq)}. Un bluff marche mieux en tête-à-tête, avec un tirage ou sur un tableau qui t'avantage.${sizeNote}`,
    };
  }

  // Face à une mise.
  const toCall = la.montantPourSuivre;
  const needed = toCall / (pot + toCall);
  const potBefore = Math.max(s.config.bigBlind, pot - la.miseAPayer - la.miseActuelle);
  const betRatio = Math.min(2, (la.miseAPayer - la.miseActuelle) / potBefore);
  const eqAdj = Math.pow(eq, 1 + Math.min(betRatio, 1.5) * 0.8);
  const implied = draw && s.street !== "river" ? 0.05 : 0;
  const veryStrong = (cat >= 2 && cat > boardCat && eq >= 0.7) || eqAdj >= 0.7;
  const odds = `Il te fallait ${pctFr(needed)} d'équité pour suivre ${formatChips(toCall)} (pot de ${formatChips(pot)}) ; tu avais ${approx(eqAdj)}.`;
  const estim = " (Estimation : contre des mains au hasard, corrigée car une mise montre souvent une main correcte.)";
  const withNeeded = { ...base, equity: eqAdj, needed };

  if (kind === "fold") {
    if (veryStrong) {
      return { ...withNeeded, verdict: "erreur", message: "Attention : tu jettes une main très forte !", detail: `${youHave} ${odds} Avec une main pareille, suis ou relance.` };
    }
    if (eqAdj + implied >= needed + 0.08) {
      return { ...withNeeded, verdict: "discutable", message: "Tu avais les cotes pour suivre.", detail: `${youHave} ${odds}${estim}` };
    }
    return { ...withNeeded, verdict: "bien", message: "Bon couché : tu n'avais pas les cotes.", detail: `${youHave} ${odds}${estim}` };
  }
  if (kind === "passive") {
    if (eqAdj >= 0.85 && la.peutRelancer) {
      return { ...withNeeded, verdict: "discutable", message: "Main très forte : relance pour la valeur.", detail: `${youHave} En suivant seulement, tu laisses de l'argent sur la table. ${odds}` };
    }
    if (eqAdj + implied < needed - 0.1) {
      return { ...withNeeded, verdict: "erreur", message: "Tu suis sans les cotes.", detail: `${youHave} ${odds}${estim}` };
    }
    if (eqAdj + implied < needed) {
      const imp = draw ? " Avec ton tirage, les gains futurs (cotes implicites) peuvent compenser un peu." : "";
      return { ...withNeeded, verdict: "discutable", message: "Suivi limite : les cotes sont justes.", detail: `${youHave} ${odds}${imp}` };
    }
    return { ...withNeeded, verdict: "bien", message: "Bon suivi : tu as les cotes.", detail: `${youHave} ${odds}${implied ? " Ton tirage ajoute des cotes implicites." : ""}` };
  }
  // Relance face à une mise.
  if (eqAdj >= 0.65) {
    return { ...withNeeded, verdict: "bien", message: "Bonne relance pour la valeur.", detail: `${youHave} Équité estimée face à la mise : ${approx(eqAdj)}.` };
  }
  if (draw && s.street !== "river") {
    return { ...withNeeded, verdict: "bien", message: "Semi-bluff avec ton tirage : bonne idée.", detail: `${youHave} Si on te paie, tu peux encore toucher ton tirage ${s.street === "flop" ? "au turn ou à la river" : "à la river"}.` };
  }
  if (eqAdj >= needed) {
    return {
      ...withNeeded,
      verdict: "discutable",
      message: "Suivre suffisait peut-être.",
      detail: `${youHave} Ta main est correcte, mais en relançant ${atStreet(s.street)}, tu fais fuir les mains plus faibles et seules les meilleures te paient.`,
    };
  }
  return { ...withNeeded, verdict: "discutable", message: "Relance en bluff : risqué.", detail: `${youHave} ${odds} Un bluff peut marcher, mais garde-le pour les bons moments (tête-à-tête, adversaire prudent).` };
}

function isPreflopAggressor(s: GameState, seat: number): boolean {
  let last = -1;
  for (const r of s.history) if (r.street === "preflop" && (r.kind === "raise" || r.kind === "bet")) last = r.seat;
  return last === seat;
}

function lowerFirst(t: string): string {
  return t.charAt(0).toLowerCase() + t.slice(1);
}

/* ------------------------------------------------------------------ */
/* Récapitulatif d'une main                                            */
/* ------------------------------------------------------------------ */

export interface HandReview {
  /** « Main gagnée : +340 », « Main perdue : −120 », « Main à zéro ». */
  titre: string;
  /** Deux ou trois phrases sur le déroulement de la main. */
  resume: string;
  /** 1 à 3 conseils, les plus importants d'abord. */
  conseils: string[];
  /** Gain net du héros sur la main. */
  net: number;
  /** Chaque décision du héros avec son analyse. */
  decisions: { record: ActionRecord; review: CoachReview }[];
  bilan: Record<Verdict, number>;
}

/**
 * Résumé d'une main TERMINÉE (état final contenant l'historique et `handStart`), avec 1 à 3 conseils.
 * Rejoue la main pour analyser chaque décision du héros (ou de `seat`).
 */
export function reviewHand(final: GameState, seat: number = findHeroSeat(final)): HandReview {
  if (final.phase !== "finie" || !final.result) throw new Error("La main n'est pas terminée.");
  const p = final.seats[seat];
  if (!p) throw new Error("Aucun héros à cette table.");
  const net = final.result.net[seat] ?? 0;
  const titre = net > 0 ? `Main gagnée : +${formatChips(net)}` : net < 0 ? `Main perdue : ${formatChips(net)}` : "Main à zéro";
  if (!p.inHand) return { titre: "Pas de cartes à cette main", resume: "Tu n'as pas joué cette main.", conseils: [], net: 0, decisions: [], bilan: { bien: 0, discutable: 0, erreur: 0 } };

  const decisions = replayHand(final)
    .filter((st) => st.record.seat === seat)
    .map((st) => ({ record: st.record, review: reviewHeroAction(st.before, st.record.action!, { rng: makeRng(1000 + st.record.seq) }) }));
  const bilan: Record<Verdict, number> = { bien: 0, discutable: 0, erreur: 0 };
  for (const d of decisions) bilan[d.review.verdict]++;

  // Résumé.
  const start = final.handStart ?? final;
  const pos = positionOf(start, seat);
  const parts: string[] = [`Tu avais ${p.hole.map(cardLabel).join(" ")}${pos ? ` en ${pos}` : ""}.`];
  const foldRec = final.history.find((r) => r.seat === seat && r.kind === "fold");
  const res = final.result;
  if (foldRec) {
    parts.push(`Tu te couches ${atStreet(foldRec.street)}.`);
  } else if (res.showdown) {
    const mine = res.shown.find((h) => h.seat === seat);
    if (mine) parts.push(`À l'abattage, tu montres ${lowerFirst(mine.label)}.`);
    if (res.winners.includes(seat)) parts.push(`Tu remportes ${formatChips(res.won[seat]!)} jetons.`);
    else {
      const w = res.pots[0]?.winners[0];
      if (w !== undefined) parts.push(`${final.seats[w]!.name} gagne avec ${lowerFirst(res.pots[0]!.handLabel)}.`);
    }
  } else if (res.winners.includes(seat)) {
    parts.push("Tout le monde se couche : tu remportes le pot sans abattage.");
  }
  const resume = parts.join(" ");

  // Conseils : erreurs d'abord, puis points discutables, sans doublon.
  const conseils: string[] = [];
  const push = (t: string) => {
    if (conseils.length < 3 && !conseils.includes(t)) conseils.push(t);
  };
  const where = (d: { record: ActionRecord }) => STREET_NAMES_FR[d.record.street];
  for (const v of ["erreur", "discutable"] as const) {
    for (const d of decisions) if (d.review.verdict === v) push(`${where(d)} : ${d.review.message}`);
  }
  if (conseils.length === 0) {
    const good = decisions.find((d) => d.review.verdict === "bien");
    if (good) push(`${where(good)} : ${good.review.message}`);
    push(
      net < 0
        ? "Tes décisions étaient correctes : perdre une main fait partie du jeu. Ce qui compte, c'est la qualité des décisions."
        : "Main bien jouée : tes décisions suivent les repères du coach.",
    );
  }
  return { titre, resume, conseils, net, decisions, bilan };
}
