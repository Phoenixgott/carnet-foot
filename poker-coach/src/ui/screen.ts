/**
 * Contrat d'un écran — CONTRAT PARTAGÉ.
 * Chaque fichier de src/screens/ exporte `screen: Screen`. Le routeur (src/main.ts) l'affiche
 * pour l'adresse #/<id>/<param1>/<param2>…
 */
export interface ScreenContext {
  /** Segments d'adresse après l'id : #/lessons/position → ["position"] */
  params: string[];
  /** Aller à une adresse, ex. navigate("lessons/position") */
  navigate(path: string): void;
  /** Change le titre affiché dans l'en-tête (ex. le titre d'une leçon). */
  setTitle(title: string): void;
}

export interface Screen {
  id: string;
  title: string;
  /** Écran de premier niveau (onglet) : pas de bouton retour. */
  tab?: boolean;
  /** Dessine l'écran dans root (déjà vidé). Peut renvoyer une fonction de nettoyage (timers, écouteurs…). */
  render(root: HTMLElement, ctx: ScreenContext): void | (() => void);
}
