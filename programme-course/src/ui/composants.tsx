import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { formatAllure, formatDuree } from '../moteur/allures';
import { JOURS_COURTS, formatDateCourte } from '../moteur/dates';
import { estJourJ } from '../moteur/seances';
import type { Seance, Sport, SuiviSeance } from '../moteur/types';
import { empilerRetour } from './contexte';

export const nb = (x: number): string => x.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** Dose principale : ce qu'on retient de la séance en un coup d'œil. */
export function dosePrincipale(s: Seance): [string, string] {
  if (s.type === 'half') return ['113', 'km'];
  if (s.sport === 'course') return [nb(s.kmCourse), 'km'];
  if (s.sport === 'natation') return [s.mNatation.toLocaleString('fr-FR'), 'm'];
  const d = formatDuree(s.dureeMin);
  return d.endsWith(' min') ? [d.slice(0, -4), 'min'] : [d, ''];
}

export const detailSeance = (s: Seance): string => {
  const morceaux = [estJourJ(s.type) ? null : formatDuree(s.dureeMin)];
  if (s.sport === 'course') morceaux.unshift(`${nb(s.kmCourse)} km`);
  if (s.sport === 'natation') morceaux.unshift(`${s.mNatation.toLocaleString('fr-FR')} m`);
  if (s.sport === 'velo' || s.sport === 'brick') morceaux.unshift(`${s.kmVelo} km de vélo${s.sport === 'brick' ? ` + ${nb(s.kmCourse)} km à pied` : ''}`);
  if (!estJourJ(s.type) && s.cible) morceaux.push(`à ${s.cible}`);
  return morceaux.filter(Boolean).join(', ');
};

export const texteAllure = (s: Seance): string | null => s.cible ?? (s.allure ? `${formatAllure(s.allure[0])} à ${formatAllure(s.allure[1])}/km` : null);

const TRACES: Record<Sport | 'coche', string> = {
  course: 'M13.5 4.5a1.6 1.6 0 1 0 .01 0M8 9l4-1.5 3 3 3 .5M12 8l-1.5 5 3.5 2.5-.5 5M10.5 13l-2 3.5-4 .5',
  natation: 'M3 18c2 0 2-1.5 4.5-1.5S9.5 18 12 18s2-1.5 4.5-1.5S19 18 21 18M3 13.5c2 0 2-1.5 4.5-1.5s2 1.5 4.5 1.5 2-1.5 4.5-1.5 2.5 1.5 4.5 1.5M17.5 7a1.6 1.6 0 1 0 .01 0M7 11l3.5-4.5L14 11',
  velo: 'M6 13a3.5 3.5 0 1 0 .01 0M18 13a3.5 3.5 0 1 0 .01 0M6 16.5l3.5-7h5.5l3 7M9.5 9.5l3.5 7M14 6.5h2l-1 3M8 7.5h3',
  brick: 'M5 14.5a3 3 0 1 0 .01 0M13 14.5a3 3 0 1 0 .01 0M5 17.5l2.5-5h4l1.5 5M18 4v7M14.5 7.5h7',
  renfo: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10',
  coche: 'M5 12.5l4.5 4.5L19 7.5',
};
export function Icone({ nom, taille = 24 }: { nom: Sport | 'coche'; taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRACES[nom]} />
    </svg>
  );
}

export function LigneSeance({ s, suivi, onClick, aujourdhui }: { s: Seance; suivi?: SuiviSeance | undefined; onClick?: (() => void) | undefined; aujourdhui?: boolean }) {
  const contenu = (
    <>
      <span className="ligne-jour"><b>{JOURS_COURTS[s.jour]}</b><small>{formatDateCourte(s.date)}</small></span>
      <span className={`pastille sport-${s.sport}`}><Icone nom={suivi?.statut === 'fait' ? 'coche' : s.sport} taille={20} /></span>
      <span className="ligne-corps">
        <b>{s.titre}</b>
        <small>{suivi?.statut === 'fait' ? 'Faite' : suivi?.statut === 'sautee' ? 'Passée, sans conséquence' : detailSeance(s)}</small>
      </span>
      {s.intensite === 'intense' && !suivi && <span className="etiquette">intense</span>}
    </>
  );
  const classe = `ligne ${suivi ? 'notee' : ''} ${aujourdhui ? 'du-jour' : ''}`;
  return onClick ? <button type="button" className={classe} onClick={onClick}>{contenu}</button> : <div className={classe}>{contenu}</div>;
}

export function Choix<T extends string | number>({ options, valeur, onChange, nom, colonnes }: {
  options: { v: T; l: string; aide?: string }[]; valeur: T | null; onChange: (v: T) => void; nom: string; colonnes?: number;
}) {
  return (
    <div className="choix" role="radiogroup" aria-label={nom} style={colonnes ? { gridTemplateColumns: `repeat(${colonnes}, 1fr)` } : undefined}>
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={valeur === o.v} onClick={() => onChange(o.v)}>
          {o.l}{o.aide && <small>{o.aide}</small>}
        </button>
      ))}
    </div>
  );
}

export function Champ({ label, aide, erreur, ...props }: { label: string; aide?: string; erreur?: string | null } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="champ">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={!!erreur} aria-describedby={`${id}-a`} {...props} />
      <small id={`${id}-a`} className={erreur ? 'erreur' : ''}>{erreur ?? aide}</small>
    </div>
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
        <header><h2>{titre}</h2><button type="button" className="discret" onClick={onFermer}>Fermer</button></header>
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
