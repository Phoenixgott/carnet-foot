/** Tableaux tapis ou passe — propriétaire : agent I (push/fold). Version provisoire. */
import type { PushFoldChart } from "../core/types";

export const PUSHFOLD_CHARTS: PushFoldChart[] = [
  { id: "exemple", title: "Exemple", description: "Provisoire.", role: "push", threshold: { AA: 20, KK: 20, AKs: 20 }, maxStack: 20, approximate: true },
];
