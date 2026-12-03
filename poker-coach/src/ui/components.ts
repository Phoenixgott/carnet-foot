/**
 * Composants d'interface communs — CONTRAT PARTAGÉ. Les classes CSS sont dans src/styles/base.css.
 */
import { h, type Child } from "./dom";

/** Bloc encadré avec titre optionnel. */
export function panel(title: string | null, ...children: Child[]): HTMLElement {
  return h("section", { class: "panel" }, title ? h("h2", { class: "panel-title" }, title) : null, ...children);
}

export function button(
  label: Child,
  onClick: () => void,
  variant: "primary" | "secondary" | "ghost" | "danger" = "secondary",
  extra: Record<string, unknown> = {},
): HTMLButtonElement {
  return h("button", { type: "button", class: `btn btn-${variant}`, onclick: onClick, ...extra }, label);
}

/** Choix exclusif (boutons côte à côte). */
export function segmented<T extends string | number>(
  options: { value: T; label: string }[],
  value: T,
  onChange: (v: T) => void,
): HTMLElement {
  const root = h("div", { class: "segmented", role: "radiogroup" });
  const draw = (current: T) => {
    root.replaceChildren(
      ...options.map((o) =>
        h(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": String(o.value === current),
            class: ["seg", o.value === current && "active"],
            onclick: () => {
              draw(o.value);
              onChange(o.value);
            },
          },
          o.label,
        ),
      ),
    );
  };
  draw(value);
  return root;
}

/** Champ numérique avec libellé. */
export function numberField(
  label: string,
  value: number | null,
  onChange: (v: number | null) => void,
  opts: { min?: number; max?: number; step?: number; suffix?: string; placeholder?: string } = {},
): HTMLElement {
  const input = h("input", {
    type: "number",
    inputmode: "decimal",
    value: value === null ? "" : String(value),
    min: opts.min,
    max: opts.max,
    step: opts.step ?? "any",
    placeholder: opts.placeholder ?? "",
    oninput: () => {
      const v = input.value.trim() === "" ? null : Number(input.value.replace(",", "."));
      onChange(v === null || Number.isNaN(v) ? null : v);
    },
  }) as HTMLInputElement;
  return h("label", { class: "field" }, h("span", { class: "field-label" }, label), h("span", { class: "field-input" }, input, opts.suffix ? h("span", { class: "field-suffix" }, opts.suffix) : null));
}

/** Petite statistique (valeur + libellé). */
export function stat(label: string, value: Child, tone: "neutral" | "good" | "bad" = "neutral"): HTMLElement {
  return h("div", { class: ["stat", `stat-${tone}`] }, h("div", { class: "stat-value" }, value), h("div", { class: "stat-label" }, label));
}

export function badge(text: string, tone: "neutral" | "good" | "bad" | "info" = "neutral"): HTMLElement {
  return h("span", { class: ["badge", `badge-${tone}`] }, text);
}

/** Message temporaire en bas de l'écran. */
export function toast(message: string, ms = 2500): void {
  const el = h("div", { class: "toast", role: "status" }, message);
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 300);
  }, ms);
}

/** Barre de progression 0..1 (ex. équité). */
export function progressBar(value: number, tone: "good" | "bad" | "info" = "info"): HTMLElement {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return h("div", { class: "progress" }, h("div", { class: ["progress-fill", `tone-${tone}`], style: { width: `${pct}%` } }));
}

/** Pourcentage français : 0.4567 → "45,7 %" */
export function pct(x: number, digits = 1): string {
  return `${(x * 100).toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })} %`;
}

/** Nombre français : 1234.5 → "1 234,5" */
export function num(x: number, digits = 2): string {
  return x.toLocaleString("fr-FR", { maximumFractionDigits: digits });
}

/** Montant en euros. */
export function euros(x: number): string {
  return x.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}
