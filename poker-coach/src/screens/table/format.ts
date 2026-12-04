/** Table d'entraînement — petits outils de formatage (montants en grosses blindes). */

/** 7 jetons avec BB = 2 → « 3,5 BB ». */
export function bbNum(chips: number, bb: number): string {
  const v = Math.round((chips / bb) * 10) / 10;
  return v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}

export function bbText(chips: number, bb: number): string {
  return `${bbNum(chips, bb)} BB`;
}

/** Gain signé : « +12 BB », « −3,5 BB ». */
export function bbSigned(chips: number, bb: number): string {
  if (chips === 0) return "0 BB";
  const v = bbNum(Math.abs(chips), bb);
  return `${chips > 0 ? "+" : "−"}${v} BB`;
}

/** Valeur déjà en BB : « +12,5 BB ». */
export function signedBB(v: number): string {
  const r = Math.round(v * 10) / 10;
  if (r === 0) return "0 BB";
  return `${r > 0 ? "+" : "−"}${Math.abs(r).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} BB`;
}

export function lowerFirst(t: string): string {
  return t.charAt(0).toLowerCase() + t.slice(1);
}
