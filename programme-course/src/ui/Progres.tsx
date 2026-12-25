import { useState } from 'react';
import { CONFIG } from '../config';
import { dansCombien, NOMS_SEMAINES } from '../moteur/clair';
import { ecartJours, formatDateCourte } from '../moteur/dates';
import { calculerProgression } from '../moteur/progression';
import { estJourJ } from '../moteur/seances';
import type { Semaine, Sport, Suivi } from '../moteur/types';
import { duree, nb } from './composants';
import { useApp } from './contexte';
import { Champ, Fleur, Picto } from './dessins';

const minutesFaites = (s: Semaine, suivi: Suivi): number => s.seances
  .filter((x) => !estJourJ(x.type) && suivi[x.id]?.statut === 'fait').reduce((t, x) => t + (suivi[x.id]!.minutes ?? x.dureeMin), 0);

/** Une barre par semaine : le fond clair est le prévu, le plein est le fait. Les deux valeurs sont écrites à côté. */
function Barres() {
  const { plan, etat, aujourdhui } = useApp();
  const [tout, setTout] = useState(false);
  const commencees = plan.filter((s) => s.debut <= aujourdhui).reverse();
  if (commencees.length === 0) return <p>Tes semaines s'afficheront ici à partir du {formatDateCourte(CONFIG.debut)}.</p>;
  const visibles = tout ? commencees : commencees.slice(0, 5);
  const max = Math.max(...commencees.map((s) => Math.max(s.minutes, minutesFaites(s, etat.suivi))), 1);
  return (
    <>
      <p className="legende"><span><i className="fait" />Fait</span><span><i />Prévu</span></p>
      <ul className="barres">{visibles.map((s) => {
        const fait = minutesFaites(s, etat.suivi);
        return (
          <li key={s.numero}>
            <p><b>{s.fin >= aujourdhui ? 'Cette semaine' : `Semaine ${s.numero}`}</b><span>{s.minutes ? <><b>{fait ? duree(fait) : '0 min'}</b> sur {duree(s.minutes)}</> : NOMS_SEMAINES[s.type]}</span></p>
            <div aria-hidden="true"><i style={{ width: `${(s.minutes / max) * 100}%` }} /><i className="fait" style={{ width: `${(fait / max) * 100}%` }} /></div>
          </li>
        );
      })}</ul>
      {commencees.length > 5 && <button type="button" className="lien" onClick={() => setTout(!tout)}>{tout ? 'Voir moins' : 'Voir toutes les semaines'}</button>}
    </>
  );
}

const COULEURS: { sport: Sport; nom: string; c: string }[] = [
  { sport: 'course', nom: 'À pied', c: 'var(--tulipe)' }, { sport: 'velo', nom: 'Vélo', c: 'var(--fleur-velo)' }, { sport: 'natation', nom: 'Piscine', c: 'var(--fleur-natation)' }, { sport: 'brick', nom: 'Vélo puis course', c: 'var(--fleur-brick)' },
];

export function Progres() {
  const { etat, plan, aujourdhui } = useApp();
  const p = calculerProgression(plan, etat.suivi);
  const part = (p.points - p.depuis) / (p.prochain - p.depuis);
  const gagnees = p.badges.filter((b) => b.obtenu);
  const sports = plan.flatMap((s) => s.seances).filter((x) => etat.suivi[x.id]?.statut === 'fait').map((x) => (x.type === 'half' ? 'brick' : x.sport));
  const n = sports.length;
  return (
    <>
      <header className="scene der">
        <div className="scene-texte"><h1>Ton champ de tulipes</h1></div>
        <Champ sports={sports} />
      </header>
      <section className="carte">
        <p>{n ? <><b>{n} tulipe{n > 1 ? 's' : ''} plantée{n > 1 ? 's' : ''}.</b> Une nouvelle pousse à chaque séance faite.</> : <><b>Ton champ attend sa première tulipe.</b> Une tulipe pousse à chaque séance faite.</>}</p>
        {n > 0 && <ul className="couleurs">{COULEURS.filter((c) => sports.includes(c.sport)).map((c) => <li key={c.sport}><svg viewBox="-11 -42 22 43" aria-hidden="true"><Fleur c={c.c} /></svg>{c.nom}</li>)}</ul>}
      </section>
      <section className="carte">
        <h2>Niveau {p.niveau} : {p.nomNiveau}</h2>
        <div className="jauge" role="meter" aria-label="Avancée vers le niveau suivant" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><i style={{ width: `${part * 100}%` }} /></div>
        <p>Encore <b>{p.prochain - p.points} points</b> pour le niveau {p.niveau + 1}.</p>
      </section>
      <div className="deux tuiles">
        <div className="carte"><b>{p.seancesFaites}</b>séance{p.seancesFaites > 1 ? 's' : ''} faite{p.seancesFaites > 1 ? 's' : ''}</div>
        <div className="carte"><b>{nb(p.kmCourse)} km</b>à pied</div>
      </div>
      <section className="carte"><h2>Tes prochaines courses</h2>
        <ul className="courses">{[CONFIG.marathon, CONFIG.half].map((c, i) => (
          <li key={c.date}><span className={`rond sport-${i ? 'natation' : 'course'}`}><Picto nom={i ? 'vague' : 'drapeau'} /></span><p><b>{c.nom}</b><small>{dansCombien(ecartJours(aujourdhui, c.date))}</small></p></li>
        ))}</ul>
      </section>
      <section className="carte"><h2>Ton temps de sport</h2><Barres /></section>
      <section className="carte"><h2>Tes médailles</h2>
        <p>{gagnees.length ? `Tu en as ${gagnees.length} sur ${p.badges.length}.` : 'La première arrive dès ta première séance.'}</p>
        <ul className="medailles">{[...gagnees, ...p.badges.filter((b) => !b.obtenu)].map((b) => (
          <li key={b.id} className={b.obtenu ? 'obtenue' : ''}><span><Picto nom="medaille" taille={40} /></span><b>{b.nom}</b><small>{b.description}</small><em>{b.obtenu ? 'Gagnée' : 'À gagner'}</em></li>
        ))}</ul>
      </section>
    </>
  );
}
