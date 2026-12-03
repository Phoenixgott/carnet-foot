/** Tableaux préflop — propriétaire : agent B (ranges). Version provisoire avec un exemple. */
import type { PreflopChart } from "../core/types";

export const PREFLOP_CHARTS: PreflopChart[] = [
  {
    id: "exemple-btn",
    group: "Exemple",
    title: "BTN — première relance (exemple)",
    hero: "BTN",
    description: "Exemple provisoire.",
    sizing: "Relance à 2,5 BB",
    actions: [{ key: "raise", label: "Relancer", color: "#d64545" }],
    hands: { AA: "raise", KK: "raise", AKs: "raise", AKo: "raise", A5s: { raise: 0.5 } },
  },
];
