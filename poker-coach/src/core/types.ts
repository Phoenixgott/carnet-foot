/**
 * Types de données partagés — CONTRAT PARTAGÉ (ne pas modifier sans prévenir le chef).
 * Les fichiers de src/data/ produisent ces données, les écrans de src/screens/ les affichent.
 */

/* ------------------------------------------------------------------ */
/* Positions (table 6-max, ordre d'action préflop)                     */
/* ------------------------------------------------------------------ */
export type Position = "UTG" | "UTG1" | "UTG2" | "LJ" | "HJ" | "CO" | "BTN" | "SB" | "BB";
export const POSITIONS_6MAX: readonly Position[] = ["UTG", "HJ", "CO", "BTN", "SB", "BB"];
/** Table pleine (tournois à 9 joueurs). À 8 joueurs, retirer UTG2. */
export const POSITIONS_9MAX: readonly Position[] = ["UTG", "UTG1", "UTG2", "LJ", "HJ", "CO", "BTN", "SB", "BB"];
export const POSITION_NAMES_FR: Record<Position, string> = {
  UTG: "UTG (premier de parole)",
  UTG1: "UTG+1 (deuxième de parole)",
  UTG2: "UTG+2 (troisième de parole)",
  LJ: "LJ (lojack, milieu de parole)",
  HJ: "HJ (hijack)",
  CO: "CO (cutoff, avant le bouton)",
  BTN: "BTN (bouton, parle en dernier)",
  SB: "SB (petite blinde)",
  BB: "BB (grosse blinde)",
};

/* ------------------------------------------------------------------ */
/* Tableaux préflop                                                    */
/* ------------------------------------------------------------------ */
/** Une action possible dans un tableau (légende). Toute main absente du tableau = « Passer » (fold). */
export interface ChartAction {
  key: string; // ex. "raise", "call", "3bet", "allin"
  label: string; // ex. "Relancer"
  color: string; // couleur CSS de la case, ex. "#d64545"
}

/**
 * Valeur d'une case : une clé d'action (100 %), ou un mélange { clé: fréquence 0..1 }.
 * La somme des fréquences peut être < 1 : le reste = passer.
 */
export type ChartCell = string | Record<string, number>;

export interface PreflopChart {
  id: string; // ex. "cash6-rfi-utg"
  group: string; // ex. "Cash 6-max · 100 BB · Ouverture"
  title: string; // ex. "UTG — première relance"
  hero: Position;
  villain?: Position; // pour les situations face à une relance
  description: string; // 1 à 3 phrases de conseils pratiques
  sizing?: string; // ex. "Relance à 2,5 BB"
  actions: ChartAction[];
  /** Classe de main ("AA", "AKs", "AKo") → case. Les 169 classes ne sont pas obligatoires. */
  hands: Record<string, ChartCell>;
}

/* ------------------------------------------------------------------ */
/* Tapis ou passe (push/fold, tournois à petit tapis)                  */
/* ------------------------------------------------------------------ */
export interface PushFoldChart {
  id: string; // ex. "hu-sb-push"
  title: string; // ex. "Tête-à-tête — petite blinde : tapis"
  description: string;
  /** Rôle : "push" = je fais tapis le premier ; "call" = je paie un tapis. */
  role: "push" | "call";
  /**
   * Classe de main → tapis effectif maximum (en BB) jusqu'auquel l'action est correcte.
   * 0 = jamais. Valeur >= maxStack (ex. 20) = toujours dans la plage du tableau.
   */
  threshold: Record<string, number>;
  maxStack: number;
  approximate: boolean; // vrai si les valeurs sont approximatives (pas un calcul exact)
}

/* ------------------------------------------------------------------ */
/* Leçons, astuces, lexique                                            */
/* ------------------------------------------------------------------ */
export type LessonCategory =
  | "bases"
  | "preflop"
  | "postflop"
  | "maths"
  | "tournois"
  | "lecture"
  | "mental"
  | "bankroll"
  | "unibet";

export interface LessonCategoryInfo {
  id: LessonCategory;
  label: string; // ex. "Les bases"
  icon: string; // un emoji
  description: string;
}

/**
 * Blocs de contenu d'une leçon. Les textes peuvent contenir **gras** (seul formatage autorisé).
 * `cards` utilise la notation de src/core/cards.ts, ex. "AsKd" ou "AsKd | Qh7c2d" (main | tableau).
 */
export type LessonBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: string[] }
  | { type: "tip"; text: string }
  | { type: "warning"; text: string }
  | { type: "example"; title: string; text: string; cards?: string }
  | { type: "table"; head: string[]; rows: string[][] };

export interface QuizQuestion {
  question: string;
  choices: string[];
  answer: number; // index de la bonne réponse dans choices
  explanation: string;
}

export interface Lesson {
  id: string; // slug unique, ex. "position"
  category: LessonCategory;
  level: 1 | 2 | 3; // 1 débutant, 2 intermédiaire, 3 avancé
  title: string;
  summary: string; // une phrase
  minutes: number; // temps de lecture estimé
  blocks: LessonBlock[];
  keyPoints: string[]; // « À retenir »
  quiz?: QuizQuestion[];
}

export interface Tip {
  id: string;
  category: LessonCategory;
  text: string; // une ou deux phrases, peut contenir **gras**
}

export interface GlossaryEntry {
  term: string; // ex. "C-bet"
  definition: string;
  aka?: string[]; // autres noms
}
