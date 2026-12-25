import { type ReactNode, useEffect, useRef, useState } from 'react';
import { formatDuree } from '../moteur/allures';
import { dureeClaire, titreClair } from '../moteur/clair';
import { JOURS, formatDateCourte } from '../moteur/dates';
import { estJourJ, nb } from '../moteur/seances';
import type { Seance, SuiviSeance } from '../moteur/types';
import { empilerRetour } from './contexte';
import { type NomPicto, Picto } from './dessins';

export { nb };
export const majuscule = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** Espaces insécables : « 19 km » ou « 1 h 50 » ne se coupe jamais en bout de ligne. */
export const souder = (t: string): string => t.replace(/ (?=[?!:»])/g, '\u00a0').replace(/(\d) (?=(\d{3}|h|min|m|km|km\/h|secondes|heures?)(?![a-zà-ü]))/g, '$1\u00a0').replace(/(\d\u00a0(?:h|min)) (?=\d)/g, '$1\u00a0');
export const duree = (min: number): string => souder(dureeClaire(formatDuree(min)));

/** « 8,5 km », « 1 000 m », « 45 km + 2,5 km à pied ». */
export function distance(s: Seance): string {
  if (s.sport === 'natation') return souder(`${s.mNatation.toLocaleString('fr-FR')} m`);
  if (s.sport === 'velo') return souder(`${s.kmVelo} km`);
  if (s.sport === 'brick') return `${souder(`${s.kmVelo} km`)} + ${souder(`${nb(s.kmCourse)} km`)} à pied`;
  return souder(`${nb(s.kmCourse)} km`);
}

export function Retour({ onClick, texte = 'Retour' }: { onClick: () => void; texte?: string }) {
  return <button type="button" className="retour" onClick={onClick}><Picto nom="gauche" taille={24} />{texte}</button>;
}

export function LigneSeance({ s, suivi, onClick, jour = true }: { s: Seance; suivi?: SuiviSeance | undefined; onClick: () => void; jour?: boolean }) {
  const etat = suivi?.statut === 'fait' ? 'Faite' : suivi ? 'Pas faite, ce n\'est pas grave' : null;
  return (
    <button type="button" className={`ligne ${suivi ? 'notee' : ''}`} onClick={onClick}>
      <span className={`rond sport-${s.sport} ${suivi?.statut === 'fait' ? 'faite' : ''}`}><Picto nom={suivi?.statut === 'fait' ? 'coche' : s.sport} /></span>
      <span className="ligne-corps">
        {jour && <small>{majuscule(JOURS[s.jour]!)} {formatDateCourte(s.date)}</small>}
        <b>{titreClair(s)}</b>
        <small>{etat ?? [distance(s), estJourJ(s.type) ? null : duree(s.dureeMin)].filter(Boolean).join(', ')}</small>
      </span>
      <Picto nom="droite" taille={22} />
    </button>
  );
}

export function Choix<T extends string | number>({ options, valeur, onChange, nom, colonnes }: {
  options: { v: T; l: string; aide?: string; picto?: NomPicto }[]; valeur: T | null; onChange: (v: T) => void; nom: string; colonnes?: number;
}) {
  return (
    <div className="choix" role="radiogroup" aria-label={nom} style={colonnes ? { gridTemplateColumns: `repeat(${colonnes}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={valeur === o.v} className={colonnes ? '' : 'plein'} onClick={() => onChange(o.v)}>
          {o.picto && <Picto nom={o.picto} />}
          <span>{o.l}{o.aide && <small>{o.aide}</small>}</span>
          {!colonnes && <i className="point-choix">{valeur === o.v && <Picto nom="coche" taille={18} />}</i>}
        </button>
      ))}
    </div>
  );
}

/** Une valeur avec deux gros boutons, moins et plus. Rester appuyé fait défiler plus vite : pas de clavier à ouvrir. */
export function Compteur({ nom, valeur, min, max, pas, afficher, aide, onChange }: {
  nom: string; valeur: number; min: number; max: number; pas: number; afficher: (v: number) => ReactNode; aide?: ReactNode; onChange: (v: number) => void;
}) {
  const v = useRef(valeur); v.current = valeur;
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tenu = useRef(false);
  const bouger = (sens: number, k = 1) => {
    // Toujours sur un multiple du pas, même si la valeur de départ n'en est pas un.
    const brut = sens > 0 ? Math.floor(v.current / pas + 1e-6) * pas + pas * k : Math.ceil(v.current / pas - 1e-6) * pas - pas * k;
    const neuf = Math.min(max, Math.max(min, Math.round(brut * 100) / 100));
    if (neuf !== v.current) { v.current = neuf; onChange(neuf); }
  };
  const lacher = () => { if (minuterie.current) clearTimeout(minuterie.current); minuterie.current = null; };
  useEffect(() => lacher, []);
  const tenir = (sens: number) => {
    lacher(); tenu.current = false;
    let tours = 0;
    const suite = () => { tenu.current = true; bouger(sens, tours++ > 14 ? 5 : 1); minuterie.current = setTimeout(suite, 110); };
    minuterie.current = setTimeout(suite, 450);
  };
  const bouton = (sens: 1 | -1) => (
    <button type="button" className="rond-bouton" aria-label={`${nom} : ${sens > 0 ? 'plus' : 'moins'}`} disabled={sens > 0 ? valeur >= max : valeur <= min}
      onPointerDown={() => tenir(sens)} onPointerUp={lacher} onPointerLeave={lacher} onPointerCancel={lacher} onContextMenu={(e) => e.preventDefault()}
      onClick={() => { if (tenu.current) tenu.current = false; else bouger(sens); }}><Picto nom={sens > 0 ? 'plus' : 'moins'} /></button>
  );
  return (
    <div className="compteur" role="group" aria-label={nom}>
      {bouton(-1)}
      <output aria-live="polite"><span>{afficher(valeur)}</span>{aide && <small>{aide}</small>}</output>
      {bouton(1)}
    </div>
  );
}

export function JoursSemaine({ actifs, bloques = [], onBasculer }: { actifs: number[]; bloques?: number[]; onBasculer: (j: number) => void }) {
  return (
    <div className="jours">{JOURS.map((j, i) => (
      <button key={j} type="button" aria-pressed={actifs.includes(i)} disabled={bloques.includes(i)} onClick={() => onBasculer(i)}>
        {majuscule(j)}<i>{actifs.includes(i) && <Picto nom="croix" taille={18} />}</i>
      </button>
    ))}</div>
  );
}

/** Feuille qui monte du bas de l'écran. */
export function Feuille({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const fermer = useRef(onFermer);
  fermer.current = onFermer;
  useEffect(() => {
    ref.current?.showModal();
    return empilerRetour(() => fermer.current());
  }, []);
  return (
    <dialog ref={ref} className="feuille" aria-label={titre}
      onCancel={(e) => { e.preventDefault(); onFermer(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <div className="feuille-corps">
        <header><h2>{titre}</h2><button type="button" className="fermer" onClick={onFermer} aria-label="Fermer"><Picto nom="croix" /></button></header>
        {children}
      </div>
    </dialog>
  );
}

/** Bouton destructeur en deux temps, sans fenêtre système. */
export function BoutonConfirme({ children, confirmation, onConfirme }: { children: ReactNode; confirmation: string; onConfirme: () => void }) {
  const [arme, setArme] = useState(false);
  return <button type="button" className={arme ? 'danger' : 'secondaire'} onBlur={() => setArme(false)} onClick={() => (arme ? onConfirme() : setArme(true))}>{arme ? confirmation : children}</button>;
}
