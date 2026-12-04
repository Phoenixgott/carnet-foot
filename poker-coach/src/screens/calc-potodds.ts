/** Outil « Cotes du pot » de l'écran Calculs (propriétaire : agent G). */
import { bluffBreakEven, callEV, hitProbability, impliedOddsNeeded, mdf, potOddsEquity, potOddsRatio, ruleOf2And4 } from "../core/odds";
import { load, save } from "../data/storage";
import { h, mount } from "../ui/dom";
import { num, pct, segmented } from "../ui/components";
import { type CalcTool, explain, figure, pct0 } from "./calc-common";

type EqMode = "none" | "equity" | "outs";
type Street = "flop1" | "flop2" | "turn";
interface PotState {
  pot: number | null;
  toCall: number | null;
  eqMode: EqMode;
  equity: number | null; // en %
  outs: number | null;
  street: Street;
  bPot: number | null;
  bBet: number | null;
}

const STORE_KEY = "calc.pot";
const DEFAULTS: PotState = { pot: 100, toCall: 50, eqMode: "none", equity: 30, outs: 9, street: "flop1", bPot: 100, bBet: 50 };

const STREETS: Record<Street, { label: string; unseen: number; toCome: 1 | 2; text: string }> = {
  flop1: { label: "Flop → turn", unseen: 47, toCome: 1, text: "au flop, pour voir seulement la turn (1 carte)" },
  flop2: { label: "Flop → river", unseen: 47, toCome: 2, text: "au flop, jusqu'à la river (2 cartes, si tu es à tapis)" },
  turn: { label: "Turn → river", unseen: 46, toCome: 1, text: "à la turn, pour voir la river (1 carte)" },
};

/** Champ numérique dont on garde l'input (pour le changer par code). */
function amountField(label: string, value: number | null, onChange: (v: number | null) => void, opts: { suffix?: string; max?: number; step?: string } = {}): { el: HTMLElement; set(v: number): void } {
  const input = h("input", {
    type: "number",
    inputmode: "decimal",
    min: "0",
    max: opts.max !== undefined ? String(opts.max) : undefined,
    step: opts.step ?? "any",
    value: value === null ? "" : String(value),
    oninput: () => {
      const t = input.value.trim().replace(",", ".");
      const v = t === "" ? null : Number(t);
      onChange(v === null || !Number.isFinite(v) || v < 0 ? null : v);
    },
  }) as HTMLInputElement;
  const el = h("label", { class: "field" }, h("span", { class: "field-label" }, label), h("span", { class: "field-input" }, input, opts.suffix ? h("span", { class: "field-suffix" }, opts.suffix) : null));
  return { el, set: (v) => { input.value = String(v); } };
}

function amount(x: number): string {
  return num(x, 2);
}

export function potOddsTool(): CalcTool {
  const st: PotState = { ...DEFAULTS, ...load<Partial<PotState>>(STORE_KEY, {}) };
  const root = h("div", { class: "calc-tool calc-pot" });
  const persist = () => save(STORE_KEY, st);

  // ----- Suivre ou pas -----
  const callOut = h("div", { class: "stack" });
  const eqHost = h("div", { class: "stack" });
  const verdictHost = h("div");

  const potF = amountField("Pot, mise adverse comprise", st.pot, (v) => { st.pot = v; updateCall(); });
  const callF = amountField("Montant à payer pour suivre", st.toCall, (v) => { st.toCall = v; updateCall(); });

  function heroEquity(): { eq: number; how: string } | null {
    if (st.eqMode === "equity" && st.equity !== null && st.equity >= 0 && st.equity <= 100) {
      return { eq: st.equity / 100, how: "ton équité" };
    }
    if (st.eqMode === "outs" && st.outs !== null) {
      const s = STREETS[st.street];
      const outs = Math.round(st.outs);
      if (outs < 0 || outs > s.unseen) return null;
      return { eq: hitProbability(outs, s.unseen, s.toCome), how: `tes ${outs} outs` };
    }
    return null;
  }

  function drawEqInputs(): void {
    if (st.eqMode === "none") {
      mount(eqHost, h("p", { class: "muted small" }, "Indique ton équité (outil « Équité ») ou tes outs (outil « Outs ») pour savoir s'il faut suivre."));
    } else if (st.eqMode === "equity") {
      mount(eqHost, amountField("Ton équité (chance de gagner)", st.equity, (v) => { st.equity = v; updateCall(); }, { suffix: "%", max: 100 }).el);
    } else {
      const outsF = amountField("Nombre d'outs (cartes qui te font gagner)", st.outs, (v) => { st.outs = v; updateCall(); }, { step: "1" });
      const probe = h("div", { class: "calc-outs-probe" });
      mount(
        eqHost,
        outsF.el,
        segmented<Street>(
          (Object.keys(STREETS) as Street[]).map((k) => ({ value: k, label: STREETS[k].label })),
          st.street,
          (v) => { st.street = v; updateCall(); },
        ),
        probe,
      );
    }
  }

  function updateCall(): void {
    persist();
    const { pot, toCall } = st;
    const probe = eqHost.querySelector(".calc-outs-probe");
    if (probe) {
      const s = STREETS[st.street];
      const outs = st.outs === null ? null : Math.round(st.outs);
      if (outs === null) probe.replaceChildren();
      else if (outs > s.unseen) mount(probe as HTMLElement, h("p", { class: "calc-error" }, `Au plus ${s.unseen} outs.`));
      else {
        const p = hitProbability(outs, s.unseen, s.toCome);
        mount(
          probe as HTMLElement,
          explain([
            h("strong", null, `${pct(p)} de toucher`),
            ` ${s.text}. Règle des ${s.toCome === 1 ? "2" : "4"} : ${outs} × ${s.toCome === 1 ? 2 : 4} ≈ ${pct0(ruleOf2And4(outs, s.toCome))}.`,
          ]),
        );
      }
    }
    if (pot === null || toCall === null) {
      mount(callOut, h("p", { class: "muted small" }, "Entre le pot et le montant à payer."));
      verdictHost.replaceChildren();
      return;
    }
    if (toCall === 0) {
      mount(callOut, h("div", { class: "callout callout-info" }, "Rien à payer : tu peux checker gratuitement, pas besoin de cote."));
      verdictHost.replaceChildren();
      return;
    }
    const need = potOddsEquity(pot, toCall);
    const ratio = potOddsRatio(pot, toCall);
    mount(
      callOut,
      h(
        "div",
        { class: "grid-2 calc-figs" },
        figure(pct(need), "équité minimale", `Pour que suivre soit rentable à long terme, ta main doit gagner au moins ${pct(need)} du temps.`, "gold"),
        figure(ratio, "cote du pot", `Tu paies ${amount(toCall)} pour un pot de ${amount(pot)} : tu risques 1 pour en gagner ${ratio.replace(" contre 1", "")}.`),
      ),
      explain(`Calcul : ${amount(toCall)} ÷ (${amount(pot)} + ${amount(toCall)}) = ${pct(need)}. Le pot final serait de ${amount(pot + toCall)}.`),
    );
    const he = heroEquity();
    if (!he) {
      verdictHost.replaceChildren();
      return;
    }
    const ev = callEV(pot, toCall, he.eq);
    const good = he.eq >= need;
    const implied = impliedOddsNeeded(pot, toCall, he.eq);
    mount(
      verdictHost,
      h(
        "div",
        { class: ["calc-verdict", good ? "calc-verdict-good" : "calc-verdict-bad"] },
        h("div", { class: "calc-verdict-title" }, good ? "Suivre" : "Se coucher"),
        h(
          "p",
          null,
          good
            ? `Avec ${he.how} (${pct(he.eq)}), tu as plus que les ${pct(need)} nécessaires : suivre est rentable à long terme.`
            : `Avec ${he.how} (${pct(he.eq)}), tu as moins que les ${pct(need)} nécessaires : suivre perd de l'argent à long terme.`,
        ),
        h(
          "p",
          null,
          h("strong", null, `EV de suivre : ${ev >= 0 ? "+" : "−"}${amount(Math.abs(ev))}`),
          ` — en moyenne, chaque fois que tu suis dans cette situation, tu ${ev >= 0 ? "gagnes" : "perds"} ${amount(Math.abs(ev))} par rapport à te coucher (sans compter les mises suivantes).`,
        ),
        !good && Number.isFinite(implied)
          ? h("p", { class: "small" }, `Cotes implicites : il faudrait gagner en plus environ ${amount(implied)} quand tu touches pour que suivre devienne rentable. Réaliste seulement si l'adversaire a beaucoup de jetons et paiera.`)
          : null,
        h("p", { class: "small muted" }, "Rappel : c'est une moyenne sur beaucoup de fois. Sur un seul coup, le hasard décide."),
      ),
    );
  }

  // ----- Bluff et défense -----
  const bluffOut = h("div", { class: "stack" });
  const bPotF = amountField("Pot avant la mise", st.bPot, (v) => { st.bPot = v; updateBluff(); });
  const bBetF = amountField("Taille de la mise", st.bBet, (v) => { st.bBet = v; updateBluff(); });
  const sizes: [string, number][] = [["⅓ pot", 1 / 3], ["½ pot", 0.5], ["⅔ pot", 2 / 3], ["Pot", 1], ["2× pot", 2]];
  const sizeChips = h(
    "div",
    { class: "calc-chips" },
    sizes.map(([label, f]) =>
      h("button", { type: "button", class: "calc-chip", onclick: () => { if (st.bPot === null) return; const v = Math.round(st.bPot * f * 100) / 100; st.bBet = v; bBetF.set(v); updateBluff(); } }, label),
    ),
  );

  function updateBluff(): void {
    persist();
    const { bPot, bBet } = st;
    if (bPot === null || bBet === null || bBet === 0) {
      mount(bluffOut, h("p", { class: "muted small" }, "Entre le pot et une mise."));
      return;
    }
    const be = bluffBreakEven(bPot, bBet);
    const d = mdf(bPot, bBet);
    mount(
      bluffOut,
      h(
        "div",
        { class: "grid-2 calc-figs" },
        figure(pct(be), "couchés nécessaires", `Si tu bluffes avec cette mise, il suffit que l'adversaire se couche plus de ${pct0(be)} du temps pour gagner de l'argent.`, "gold"),
        figure(pct(d), "défense minimale (MDF)", `Face à cette mise, il faut continuer (suivre ou relancer) avec au moins ${pct0(d)} de tes mains, sinon un bluff avec n'importe quoi rapporte.`),
      ),
      explain(`Calcul : ${amount(bBet)} ÷ (${amount(bPot)} + ${amount(bBet)}) = ${pct(be)} ; MDF = ${amount(bPot)} ÷ (${amount(bPot)} + ${amount(bBet)}) = ${pct(d)}. Plus la mise est grosse, plus le bluff doit réussir souvent.`),
    );
  }

  mount(
    root,
    h(
      "section",
      { class: "panel" },
      h("h2", { class: "panel-title" }, "Faut-il suivre ?"),
      h("p", { class: "muted small" }, "Exemple : le pot fait 70, l'adversaire mise 30 → pot de 100 avec sa mise, 30 à payer. Tu peux compter en jetons, en euros ou en BB."),
      h("div", { class: "grid-2" }, potF.el, callF.el),
      callOut,
      h("div", { class: "calc-label" }, "Ton équité (facultatif)"),
      segmented<EqMode>(
        [
          { value: "none", label: "Je ne sais pas" },
          { value: "equity", label: "En %" },
          { value: "outs", label: "Mes outs" },
        ],
        st.eqMode,
        (m) => { st.eqMode = m; drawEqInputs(); updateCall(); },
      ),
      eqHost,
      verdictHost,
    ),
    h(
      "section",
      { class: "panel" },
      h("h2", { class: "panel-title" }, "Bluff et défense"),
      h("p", { class: "muted small" }, "Quand c'est toi qui mises : combien de fois l'adversaire doit-il se coucher ? Et quand on te mise dessus : combien de mains garder ?"),
      h("div", { class: "grid-2" }, bPotF.el, bBetF.el),
      sizeChips,
      bluffOut,
    ),
  );
  drawEqInputs();
  updateCall();
  updateBluff();
  return { el: root };
}
