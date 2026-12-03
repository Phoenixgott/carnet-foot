/**
 * Écran « Lexique » — propriétaire : agent F (écrans d'apprentissage).
 *   #/glossary          → tous les termes, par ordre alphabétique, avec lettres repères
 *   #/glossary/<texte>  → recherche pré-remplie (lien depuis une leçon par exemple)
 * Recherche insensible aux accents et à la casse, dans le terme, ses synonymes et la définition.
 */
import { h, mount, richText } from "../ui/dom";
import type { Screen } from "../ui/screen";
import { GLOSSARY } from "../data/glossary";
import { frenchSpacing } from "./lessons";
import type { GlossaryEntry } from "../core/types";
import "./learn-screens.css";

/* ------------------------------------------------------------------ */
/* Normalisation (accents, casse, ligatures)                           */
/* ------------------------------------------------------------------ */

function foldChar(ch: string): string {
  const lower = ch.toLowerCase();
  if (lower === "œ") return "oe";
  if (lower === "æ") return "ae";
  return lower.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Texte « plié » + correspondance position pliée → position d'origine (pour surligner). */
function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = "";
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const f = foldChar(text[i]!);
    for (let k = 0; k < f.length; k++) map.push(i);
    folded += f;
  }
  map.push(text.length);
  return { folded, map };
}

function fold(text: string): string {
  return foldWithMap(text).folded;
}

/** Normalise la recherche : plie, et rapproche tirets/espaces (« 3 bet » trouve « 3-bet »). */
function normQuery(q: string): string {
  return fold(q).replace(/[\s\-‑–_'’.]+/g, " ").trim();
}
function normText(t: string): string {
  return fold(t).replace(/[\s\-‑–_'’.]+/g, " ");
}

/**
 * Surligne `query` (déjà normalisé) dans `text`, sans tenir compte des accents ni de la casse.
 * Garde le **gras** du contenu.
 */
function highlight(text: string, query: string): Node {
  if (!query) return richText(text);
  const frag = document.createDocumentFragment();
  // On découpe d'abord le **gras**, puis on surligne dans chaque morceau.
  text.split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
    if (!part) return;
    const bold = part.startsWith("**") && part.endsWith("**") && part.length > 4;
    const inner = bold ? part.slice(2, -2) : part;
    const target = bold ? frag.appendChild(h("strong")) : frag;
    target.appendChild(markMatches(inner, query));
  });
  return frag;
}

function markMatches(text: string, query: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const { folded, map } = foldWithMap(text);
  // Même normalisation que la recherche (séparateurs → espace), longueur conservée caractère par caractère.
  const comparable = folded.replace(/[\s\-‑–_'’.]/g, " ");
  const q = query;
  let from = 0;
  let last = 0;
  while (q && from <= comparable.length) {
    const at = findLoose(comparable, q, from);
    if (!at) break;
    const start = map[at.start]!;
    const end = map[at.end]!;
    if (start > last) frag.appendChild(document.createTextNode(text.slice(last, start)));
    frag.appendChild(h("mark", { class: "glo-mark" }, text.slice(start, end)));
    last = end;
    from = at.end;
  }
  if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
  return frag;
}

/** Cherche q dans s en acceptant plusieurs séparateurs consécutifs là où q a un espace. */
function findLoose(s: string, q: string, from: number): { start: number; end: number } | null {
  const pattern = q.split(" ").map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(" +");
  const re = new RegExp(pattern, "g");
  re.lastIndex = from;
  const m = re.exec(s);
  if (!m || m[0].length === 0) return null;
  return { start: m.index, end: m.index + m[0].length };
}

/* ------------------------------------------------------------------ */
/* Données                                                             */
/* ------------------------------------------------------------------ */

interface Item {
  entry: GlossaryEntry;
  letter: string;
  term: string; // plié
  aka: string; // plié
  def: string; // plié
}

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

let itemsCache: Item[] | null = null;
function items(): Item[] {
  if (!itemsCache) {
    itemsCache = [...GLOSSARY]
      .filter((e) => e && typeof e.term === "string" && e.term.trim())
      .sort((a, b) => collator.compare(a.term, b.term))
      .map((entry) => {
        const first = fold(entry.term.trim()).charAt(0).toUpperCase();
        return {
          entry,
          letter: /^[A-Z]$/.test(first) ? first : "#",
          term: normText(entry.term),
          aka: normText((entry.aka ?? []).join(" · ")),
          def: normText(entry.definition ?? ""),
        };
      });
  }
  return itemsCache;
}

/**
 * Résultats, du plus pertinent au moins pertinent (ordre alphabétique à égalité) :
 * terme qui commence par la recherche, terme qui la contient, synonyme, puis définition.
 */
function search(q: string): { list: Item[]; byTerm: number } {
  const all = items();
  if (!q) return { list: all, byTerm: all.length };
  const body = q.split(" ").map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(" +");
  const re = new RegExp(body);
  const starts = new RegExp("^" + body);
  const tiers: Item[][] = [[], [], [], []];
  for (const it of all) {
    if (starts.test(it.term)) tiers[0]!.push(it);
    else if (re.test(it.term)) tiers[1]!.push(it);
    else if (re.test(it.aka)) tiers[2]!.push(it);
    else if (re.test(it.def)) tiers[3]!.push(it);
  }
  const byTerm = tiers[0]!.length + tiers[1]!.length + tiers[2]!.length;
  return { list: tiers.flat(), byTerm };
}

/* ------------------------------------------------------------------ */
/* Écran                                                               */
/* ------------------------------------------------------------------ */

function entryEl(it: Item, q: string): HTMLElement {
  const e = it.entry;
  return h("article", { class: "glo-entry" },
    h("h3", { class: "glo-term" }, highlight(e.term, q)),
    e.aka?.length ? h("div", { class: "glo-aka small" }, "Aussi : ", highlight(e.aka.join(" · "), q)) : null,
    h("p", { class: "glo-def" }, highlight(e.definition ?? "", q)));
}

export const screen: Screen = {
  id: "glossary",
  title: "Lexique",
  render(root, ctx) {
    const counter = h("div", { class: "glo-count small muted", "aria-live": "polite" });
    const letters = h("nav", { class: "glo-letters", "aria-label": "Aller à la lettre" });
    const listEl = h("div", { class: "glo-list" });
    const clearBtn = h("button", {
      type: "button",
      class: "glo-clear hidden",
      "aria-label": "Effacer la recherche",
      onclick: () => {
        input.value = "";
        draw();
        input.focus();
      },
    }, "✕");
    const input = h("input", {
      type: "text",
      class: "glo-input",
      placeholder: "Chercher un mot (ex. tapis)",
      autocomplete: "off",
      spellcheck: false,
      enterkeyhint: "search",
      "aria-label": "Chercher dans le lexique",
      oninput: () => draw(),
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      },
    }) as HTMLInputElement;

    const draw = () => {
      const raw = input.value;
      const q = normQuery(raw);
      clearBtn.classList.toggle("hidden", raw.length === 0);
      const { list, byTerm } = search(q);
      const total = items().length;

      if (!q) counter.textContent = `${total} mot${total > 1 ? "s" : ""} du poker expliqué${total > 1 ? "s" : ""}`;
      else if (list.length === 0) counter.textContent = "";
      else counter.textContent = `${list.length} résultat${list.length > 1 ? "s" : ""} pour « ${raw.trim()} »`;

      if (list.length === 0) {
        mount(letters);
        mount(listEl,
          h("div", { class: "panel glo-empty" },
            h("p", null, q ? `Aucun mot ne correspond à « ${raw.trim()} ».` : "Le lexique est vide pour l'instant."),
            q ? h("p", { class: "small muted" }, "Essaie un mot plus court, ou sans faute de frappe.") : null));
        return;
      }

      const blocks: HTMLElement[] = [];
      const seen: string[] = [];
      if (!q) {
        // Liste complète : alphabétique, avec lettres repères (« 0-9 » d'abord).
        const groups = new Map<string, HTMLElement>();
        for (const it of list) {
          let group = groups.get(it.letter);
          if (!group) {
            group = h("section", { class: "glo-group", id: `glo-${it.letter === "#" ? "num" : it.letter}` },
              h("h2", { class: "glo-letter" }, it.letter === "#" ? "0-9" : it.letter));
            groups.set(it.letter, group);
          }
          group.appendChild(entryEl(it, q));
        }
        const keys = [...groups.keys()].sort((a, b) => (a === "#" ? -1 : b === "#" ? 1 : a.localeCompare(b)));
        for (const k of keys) {
          seen.push(k);
          blocks.push(groups.get(k)!);
        }
      } else {
        // Recherche : d'abord les mots trouvés dans le terme, puis dans les définitions.
        const termHits = list.slice(0, byTerm);
        const defHits = list.slice(byTerm);
        if (termHits.length) blocks.push(h("section", { class: "glo-group" }, termHits.map((it) => entryEl(it, q))));
        if (defHits.length) {
          blocks.push(h("section", { class: "glo-group" },
            h("h2", { class: "glo-letter glo-letter-wide" }, termHits.length ? "Cité dans la définition" : "Trouvé dans la définition"),
            defHits.map((it) => entryEl(it, q))));
        }
      }
      mount(letters, seen.length > 1
        ? seen.map((l) => h("button", {
            type: "button",
            class: "glo-letter-btn",
            "aria-label": `Lettre ${l === "#" ? "0 à 9" : l}`,
            onclick: () => document.getElementById(`glo-${l === "#" ? "num" : l}`)?.scrollIntoView({ block: "start" }),
          }, l === "#" ? "0-9" : l))
        : null);
      mount(listEl, blocks);
    };

    root.append(
      h("div", { class: "glo-searchbar" },
        h("label", { class: "glo-search" }, h("span", { class: "glo-search-icon", "aria-hidden": "true" }, "🔍"), input, clearBtn),
        counter),
      letters,
      listEl,
    );
    if (ctx.params[0]) input.value = ctx.params[0];
    draw();
    return frenchSpacing(root);
  },
};
