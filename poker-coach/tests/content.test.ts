/**
 * Contrôle qualité de TOUS les contenus texte : leçons, catégories, astuces, lexique.
 * Propriétaire : agent C3. Les leçons sont écrites par d'autres agents : ce test ne suppose rien
 * sur leur nombre ni leur contenu précis, il vérifie seulement leur cohérence.
 *
 * Chaque test rassemble toutes les erreurs trouvées avant d'échouer, pour tout voir d'un coup.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCards } from "../src/core/cards";
import type { Lesson, LessonBlock, LessonCategory } from "../src/core/types";
import { LESSONS, LESSON_CATEGORIES } from "../src/data/lessons";
import { TIPS } from "../src/data/tips";
import { GLOSSARY } from "../src/data/glossary";

const EXPECTED_CATEGORIES: LessonCategory[] = [
  "bases", "preflop", "postflop", "maths", "tournois", "lecture", "mental", "bankroll", "unibet",
];
const CATEGORY_IDS = new Set<string>(LESSON_CATEGORIES.map((c) => c.id));

/** Phrases interdites : aucune promesse de gain dans l'app. */
const FORBIDDEN: RegExp[] = [
  /gagner\s+à\s+coup\s+sûr/i,
  /gains?\s+garantis?/i,
  /100\s*%\s*gagnants?/i,
  /sans\s+risques?/i,
];

/** Un texte à contrôler, avec l'endroit où il se trouve (pour des messages d'erreur lisibles). */
interface Text {
  where: string;
  text: string;
}

/** Parcourt récursivement une valeur et renvoie toutes ses chaînes, avec leur chemin. */
function collectStrings(value: unknown, where: string, out: Text[] = []): Text[] {
  if (typeof value === "string") out.push({ where, text: value });
  else if (Array.isArray(value)) value.forEach((v, i) => collectStrings(v, `${where}[${i}]`, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) collectStrings(v, `${where}.${k}`, out);
  }
  return out;
}

const ALL_TEXTS: Text[] = [
  ...LESSONS.flatMap((l, i) => collectStrings(l, `leçon « ${l?.id ?? i} »`)),
  ...LESSON_CATEGORIES.flatMap((c) => collectStrings(c, `catégorie « ${c.id} »`)),
  ...TIPS.flatMap((t, i) => collectStrings(t, `astuce « ${t?.id ?? i} »`)),
  ...GLOSSARY.flatMap((g, i) => collectStrings(g, `lexique « ${g?.term ?? i} »`)),
];

/** Liste les doublons d'une liste de clés. */
function duplicates(keys: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const k of keys) (seen.has(k) ? dup : seen).add(k);
  return [...dup];
}

function lessonBlocks(lesson: Lesson): LessonBlock[] {
  return Array.isArray(lesson.blocks) ? lesson.blocks : [];
}

/* ------------------------------------------------------------------ */
/* Catégories                                                          */
/* ------------------------------------------------------------------ */

test("les 9 catégories attendues existent, sans doublon", () => {
  assert.deepEqual([...LESSON_CATEGORIES.map((c) => c.id)].sort(), [...EXPECTED_CATEGORIES].sort());
  assert.deepEqual(duplicates(LESSON_CATEGORIES.map((c) => c.id)), []);
});

test("chaque catégorie a au moins une leçon et au moins 5 astuces", () => {
  const errors: string[] = [];
  for (const cat of EXPECTED_CATEGORIES) {
    const lessons = LESSONS.filter((l) => l.category === cat).length;
    const tips = TIPS.filter((t) => t.category === cat).length;
    if (lessons < 1) errors.push(`catégorie « ${cat} » : aucune leçon`);
    if (tips < 5) errors.push(`catégorie « ${cat} » : ${tips} astuce(s), il en faut au moins 5`);
  }
  assert.deepEqual(errors, []);
});

/* ------------------------------------------------------------------ */
/* Leçons                                                              */
/* ------------------------------------------------------------------ */

test("leçons : ids uniques, au format slug, catégories et champs valides", () => {
  const errors: string[] = [];
  const dup = duplicates(LESSONS.map((l) => l.id));
  if (dup.length) errors.push(`ids de leçon en double : ${dup.join(", ")}`);
  LESSONS.forEach((l, i) => {
    const name = `leçon « ${l.id ?? i} »`;
    if (typeof l.id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.id)) errors.push(`${name} : id invalide (minuscules, chiffres et tirets)`);
    if (!CATEGORY_IDS.has(l.category)) errors.push(`${name} : catégorie inconnue « ${l.category} »`);
    if (![1, 2, 3].includes(l.level)) errors.push(`${name} : niveau ${l.level} (attendu 1, 2 ou 3)`);
    if (!(typeof l.minutes === "number" && Number.isFinite(l.minutes) && l.minutes > 0)) errors.push(`${name} : minutes invalide (${l.minutes})`);
    if (!Array.isArray(l.blocks) || l.blocks.length === 0) errors.push(`${name} : aucun bloc de contenu`);
    if (!Array.isArray(l.keyPoints) || l.keyPoints.length === 0) errors.push(`${name} : aucun point « À retenir »`);
  });
  assert.deepEqual(errors, []);
});

test("leçons : blocs bien formés (types connus, listes et tableaux non vides)", () => {
  const errors: string[] = [];
  const known = new Set(["p", "h", "list", "steps", "tip", "warning", "example", "table"]);
  for (const l of LESSONS) {
    lessonBlocks(l).forEach((b, i) => {
      const where = `leçon « ${l.id} », bloc ${i} (${b?.type})`;
      if (!b || !known.has(b.type)) {
        errors.push(`${where} : type de bloc inconnu`);
        return;
      }
      if ((b.type === "list" || b.type === "steps") && (!Array.isArray(b.items) || b.items.length === 0)) {
        errors.push(`${where} : liste vide`);
      }
      if (b.type === "table") {
        if (!Array.isArray(b.head) || b.head.length === 0) errors.push(`${where} : en-tête de tableau vide`);
        if (!Array.isArray(b.rows) || b.rows.length === 0) errors.push(`${where} : tableau sans ligne`);
        else b.rows.forEach((row, r) => {
          if (!Array.isArray(row) || row.length !== b.head.length) {
            errors.push(`${where} : la ligne ${r} a ${row?.length} cellules au lieu de ${b.head.length}`);
          }
        });
      }
    });
  }
  assert.deepEqual(errors, []);
});

test("leçons : quiz valides (au moins 2 choix, réponse dans les bornes, choix distincts)", () => {
  const errors: string[] = [];
  for (const l of LESSONS) {
    if (l.quiz === undefined) continue;
    if (!Array.isArray(l.quiz)) {
      errors.push(`leçon « ${l.id} » : quiz n'est pas une liste`);
      continue;
    }
    l.quiz.forEach((q, i) => {
      const where = `leçon « ${l.id} », question ${i + 1}`;
      if (!Array.isArray(q.choices) || q.choices.length < 2) {
        errors.push(`${where} : il faut au moins 2 choix`);
        return;
      }
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) {
        errors.push(`${where} : answer = ${q.answer} hors des bornes 0..${q.choices.length - 1}`);
      }
      const dup = duplicates(q.choices.map((c) => c.trim().toLowerCase()));
      if (dup.length) errors.push(`${where} : choix en double (${dup.join(", ")})`);
    });
  }
  assert.deepEqual(errors, []);
});

test("leçons : les cartes des exemples sont valides (« main | tableau », sans doublon)", () => {
  const errors: string[] = [];
  for (const l of LESSONS) {
    lessonBlocks(l).forEach((b, i) => {
      if (b.type !== "example" || b.cards === undefined) return;
      const where = `leçon « ${l.id} », bloc ${i} (cards « ${b.cards} »)`;
      const parts = b.cards.split("|");
      if (parts.length > 2) {
        errors.push(`${where} : un seul « | » autorisé (main | tableau)`);
        return;
      }
      try {
        const hand = parseCards(parts[0]!);
        const board = parts.length === 2 ? parseCards(parts[1]!) : [];
        if (hand.length !== 2) errors.push(`${where} : la main doit avoir 2 cartes (trouvé ${hand.length})`);
        if (parts.length === 2 && (board.length < 3 || board.length > 5)) {
          errors.push(`${where} : le tableau doit avoir 3, 4 ou 5 cartes (trouvé ${board.length})`);
        }
        const all = [...hand, ...board];
        if (new Set(all).size !== all.length) errors.push(`${where} : carte en double`);
      } catch (e) {
        errors.push(`${where} : ${(e as Error).message}`);
      }
    });
  }
  assert.deepEqual(errors, []);
});

/* ------------------------------------------------------------------ */
/* Astuces                                                             */
/* ------------------------------------------------------------------ */

test("astuces : entre 90 et 110, ids uniques « t-… », catégories valides, texte court", () => {
  const errors: string[] = [];
  if (TIPS.length < 90 || TIPS.length > 110) errors.push(`${TIPS.length} astuces (attendu 90 à 110)`);
  const dup = duplicates(TIPS.map((t) => t.id));
  if (dup.length) errors.push(`ids d'astuce en double : ${dup.join(", ")}`);
  for (const t of TIPS) {
    if (!/^t-[a-z0-9-]+$/.test(t.id)) errors.push(`astuce « ${t.id} » : id invalide (attendu « t-… »)`);
    if (!CATEGORY_IDS.has(t.category)) errors.push(`astuce « ${t.id} » : catégorie inconnue « ${t.category} »`);
    if (t.text.length > 260) errors.push(`astuce « ${t.id} » : trop longue (${t.text.length} caractères, max 260)`);
  }
  assert.deepEqual(errors, []);
});

/* ------------------------------------------------------------------ */
/* Lexique                                                             */
/* ------------------------------------------------------------------ */

test("lexique : entre 120 et 160 termes, uniques (casse ignorée) et triés en français", () => {
  const errors: string[] = [];
  if (GLOSSARY.length < 120 || GLOSSARY.length > 160) errors.push(`${GLOSSARY.length} termes (attendu 120 à 160)`);
  const dup = duplicates(GLOSSARY.map((g) => g.term.trim().toLocaleLowerCase("fr")));
  if (dup.length) errors.push(`termes en double : ${dup.join(", ")}`);
  for (let i = 1; i < GLOSSARY.length; i++) {
    const a = GLOSSARY[i - 1]!.term;
    const b = GLOSSARY[i]!.term;
    if (a.localeCompare(b, "fr") > 0) errors.push(`ordre alphabétique : « ${a} » devrait venir après « ${b} »`);
  }
  assert.deepEqual(errors, []);
});

test("lexique : synonymes (aka) non vides, sans doublon et différents des termes", () => {
  const errors: string[] = [];
  const terms = new Set(GLOSSARY.map((g) => g.term.toLocaleLowerCase("fr")));
  for (const g of GLOSSARY) {
    if (g.aka === undefined) continue;
    if (!Array.isArray(g.aka) || g.aka.length === 0) {
      errors.push(`« ${g.term} » : aka doit être absent ou contenir au moins un synonyme`);
      continue;
    }
    const lower = g.aka.map((a) => a.trim().toLocaleLowerCase("fr"));
    const dup = duplicates(lower);
    if (dup.length) errors.push(`« ${g.term} » : synonymes en double (${dup.join(", ")})`);
    for (const a of lower) if (terms.has(a)) errors.push(`« ${g.term} » : le synonyme « ${a} » est déjà un terme du lexique`);
  }
  assert.deepEqual(errors, []);
});

/* ------------------------------------------------------------------ */
/* Tous les textes                                                     */
/* ------------------------------------------------------------------ */

test("aucun texte vide", () => {
  const errors = ALL_TEXTS.filter((t) => t.text.trim() === "").map((t) => `${t.where} : texte vide`);
  assert.deepEqual(errors, []);
});

test("le gras **…** est bien apparié et jamais vide", () => {
  const errors: string[] = [];
  for (const { where, text } of ALL_TEXTS) {
    const count = text.split("**").length - 1;
    if (count % 2 !== 0) errors.push(`${where} : « ** » non apparié dans « ${text} »`);
    else if (/\*\*\s*\*\*/.test(text)) errors.push(`${where} : gras vide dans « ${text} »`);
    else if (text.replace(/\*\*[^*]+\*\*/g, "").includes("*")) errors.push(`${where} : astérisque isolé ou gras mal formé dans « ${text} »`);
  }
  assert.deepEqual(errors, []);
});

test("aucune promesse de gain (phrases interdites)", () => {
  const errors: string[] = [];
  for (const { where, text } of ALL_TEXTS) {
    for (const re of FORBIDDEN) if (re.test(text)) errors.push(`${where} : phrase interdite ${re} dans « ${text} »`);
  }
  assert.deepEqual(errors, []);
});
