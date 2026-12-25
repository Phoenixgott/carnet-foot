import { useState } from 'react';
import { CONFIG } from '../config';
import { dansCombien, NOMS_SEMAINES } from '../moteur/clair';
import { ecartJours, formatDateCourte } from '../moteur/dates';
import { calculerProgression } from '../moteur/progression';
import { estJourJ } from '../moteur/seances';
import type { Semaine, Suivi } from '../moteur/types';
import { duree, nb } from './composants';
import { useApp } from './contexte';
import { Picto, Tulipe } from './dessins';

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

export function Progres() {
  const { etat, plan, aujourdhui } = useApp();
  const p = calculerProgression(plan, etat.suivi);
  const part = (p.points - p.depuis) / (p.prochain - p.depuis);
  const gagnees = p.badges.filter((b) => b.obtenu);
  return (
    <>
      <header className="titre-page"><h1>Tes progrès</h1></header>
      <section className="carte niveau">
        <Tulipe niveau={p.niveau} />
        <h2>{p.nomNiveau}</h2>
        <p>Niveau {p.niveau}. Ta tulipe grandit à chaque séance faite.</p>
        <div className="jauge" role="meter" aria-label="Avancée vers le niveau suivant" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><i style={{ width: `${part * 100}%` }} /></div>
        <p><b>Encore {p.prochain - p.points} points</b> pour le niveau {p.niveau + 1}</p>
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
