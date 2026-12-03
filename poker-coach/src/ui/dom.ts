/**
 * Mini-outil DOM — CONTRAT PARTAGÉ. Pas de framework : h() crée des éléments.
 *
 *   h("button", { class: "btn btn-primary", onclick: () => … }, "Valider")
 *   h("div", { class: ["card", actif && "actif"], style: { color: "red" }, dataset: { id: "x" } }, enfants…)
 */
export type Child = Node | string | number | null | undefined | false | Child[];

export interface Props {
  class?: string | (string | false | null | undefined)[];
  style?: string | Partial<Record<string, string | number>>;
  dataset?: Record<string, string>;
  [key: string]: unknown;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Props | null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "class") {
        el.className = Array.isArray(value) ? value.filter(Boolean).join(" ") : String(value);
      } else if (key === "style") {
        if (typeof value === "string") el.setAttribute("style", value);
        else for (const [p, v] of Object.entries(value as Record<string, unknown>)) {
          if (v !== undefined && v !== null) el.style.setProperty(p.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()), String(v));
        }
      } else if (key === "dataset") {
        Object.assign(el.dataset, value);
      } else if (key.startsWith("on") && typeof value === "function") {
        el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
      } else if (key in el && typeof value !== "string") {
        (el as unknown as Record<string, unknown>)[key] = value;
      } else if (value === true) {
        el.setAttribute(key, "");
      } else {
        el.setAttribute(key, String(value));
      }
    }
  }
  append(el, children);
  return el;
}

export function append(parent: Node, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(parent, c);
    else parent.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
}

/** Vide un élément et y place de nouveaux enfants. */
export function mount(parent: HTMLElement, ...children: Child[]): void {
  parent.replaceChildren();
  append(parent, children);
}

/** Texte avec **gras** → fragment DOM (seul formatage autorisé dans les contenus). */
export function richText(text: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  text.split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) frag.appendChild(h("strong", null, part.slice(2, -2)));
    else if (part) frag.appendChild(document.createTextNode(part));
  });
  return frag;
}
