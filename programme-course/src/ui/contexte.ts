import { createContext, useContext } from 'react';
import type { Etat } from '../etat';
import type { Profil, Semaine } from '../moteur/types';

export type Onglet = 'jour' | 'programme' | 'progres' | 'menu';
export interface AppContexte {
  etat: Etat;
  profil: Profil;
  plan: Semaine[];
  aujourdhui: string;
  agir: (f: (e: Etat) => Etat) => void;
  aller: (o: Onglet) => void;
  ouvrirSemaine: (n: number) => void;
  /** Ouvre « Mon programme expliqué ». */
  expliquer: () => void;
  annoncer: (texte: string) => void;
}
export const Contexte = createContext<AppContexte | null>(null);
export function useApp(): AppContexte {
  const c = useContext(Contexte);
  if (!c) throw new Error('contexte absent');
  return c;
}

/** Bouton retour d'Android : la dernière feuille ouverte se ferme en premier. */
const pile: (() => void)[] = [];
export function empilerRetour(f: () => void): () => void {
  pile.push(f);
  return () => { const i = pile.lastIndexOf(f); if (i >= 0) pile.splice(i, 1); };
}
export function retour(): boolean {
  const f = pile.at(-1);
  f?.();
  return f !== undefined;
}
