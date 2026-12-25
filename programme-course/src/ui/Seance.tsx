import { type ReactNode, useState } from 'react';
import { PERSONNAGE } from '../config';
import { changerJour, joursPossibles, noterSeance } from '../etat';
import { allureReelle, saisieDouteuse } from '../moteur/allures';
import { RESSENTIS, allureClaire, etapesClaires, motsClairs, ressentiClair, titreClair } from '../moteur/clair';
import { JOURS, ajouterJours, formatDateLongue } from '../moteur/dates';
import { POINTS } from '../moteur/progression';
import { pourquoi } from '../moteur/pourquoi';
import { relief } from '../moteur/relief';
import { estJourJ, libelleCreneau } from '../moteur/seances';
import type { Seance, SuiviSeance } from '../moteur/types';
import { Compteur, Feuille, distance, duree, majuscule, nb, souder } from './composants';
import { useApp } from './contexte';
import { Bravo, Picto, Relief, Visage } from './dessins';

/** La séance : son relief (plus c'est haut, plus on force), puis ce qu'il y a à faire, et pourquoi. */
export function CarteSeance({ s, quand, children }: { s: Seance; quand?: string; children?: ReactNode }) {
  const { profil } = useApp();
  const mots = motsClairs(s);
  const etapes = etapesClaires(s);
  const moments = relief(s);
  const varie = moments.some((m) => m.effort >= 2);
  return (
    <article className={`fiche sport-${s.sport}`}>
      <div className={`fiche-haut ${moments.length ? '' : 'nu'}`}>
      <p className="fiche-quand"><Picto nom={s.sport} taille={28} /><span>{quand ?? majuscule(formatDateLongue(s.date))}{!estJourJ(s.type) && s.dureeMin < 120 && `, ${libelleCreneau(profil).toLowerCase()}`}</span></p>
      <h2>{titreClair(s)}</h2>
      <dl className="chiffres">
        <div><dt>{estJourJ(s.type) ? 'Temps prévu' : 'Durée'}</dt><dd>{duree(s.dureeMin)}</dd></div>
        {s.type === 'half' ? null : s.sport === 'brick' ? <><div><dt>À vélo</dt><dd>{s.kmVelo} km</dd></div><div><dt>À pied</dt><dd>{nb(s.kmCourse)} km</dd></div></> : <div><dt>Distance</dt><dd>{distance(s)}</dd></div>}
      </dl>
      {moments.length > 0 && <Relief moments={moments} titre={varie ? 'Le relief de ta séance' : 'Tranquille du début à la fin'} />}
      </div>
      <div className="fiche-bas">
      {varie && <p className="note">Plus c'est haut, plus tu forces.</p>}
      <ol className="etapes">{etapes.map((e, i) => (
        <li key={i} className={e.fois || (varie && i === 1 && etapes.length === 3) ? 'fort' : ''}>
          <b>{souder(e.quoi)}</b>
          {e.fois !== undefined && <span className="fois">{e.fois} fois</span>}
          {e.lignes ? <ul>{e.lignes.map((l) => <li key={l.quoi}>{souder(l.quoi)}{l.allure && <small>{souder(l.allure)}</small>}</li>)}</ul>
            : (e.allure || e.note) && <small>{souder([e.allure, e.note].filter(Boolean).join(', '))}</small>}
        </li>
      ))}</ol>
      <p>{souder(s.consigne)}</p>
      <div className="pourquoi"><h3>{estJourJ(s.type) ? 'Le grand jour' : 'Pourquoi cette séance ?'}</h3><p>{souder(pourquoi(s))}</p></div>
      {mots.length > 0 && !estJourJ(s.type) && (
        <details><summary>Un mot pas clair ?</summary>
          <dl className="mots">{mots.map((m) => <div key={m.mot}><dt>{m.mot}</dt><dd>{m.sens}</dd></div>)}</dl>
        </details>
      )}
      {children}
      </div>
    </article>
  );
}

/** Les deux actions possibles sur une séance : elle est faite, ou elle ne peut pas l'être ce jour-là. */
export function ActionsSeance({ s, onNoter, onReporter }: { s: Seance; onNoter: () => void; onReporter: () => void }) {
  const { etat, aujourdhui } = useApp();
  const suivi = etat.suivi[s.id];
  if (suivi) {
    return (
      <div className="fait-bandeau">
        {suivi.statut === 'fait'
          ? <><span className="rond vert"><Picto nom="coche" /></span><p><b>C'est fait, bravo !</b>{suivi.ressenti !== null && <small>Ressenti : {ressentiClair(suivi.ressenti).l.toLowerCase()}</small>}</p></>
          : <p><b>Pas faite, ce n'est pas grave.</b><small>La suite du programme s'adapte.</small></p>}
        <button type="button" className="lien" onClick={onNoter}>Corriger</button>
      </div>
    );
  }
  const future = s.date > aujourdhui;
  const course = estJourJ(s.type);
  if (future && course) return null;
  return (
    <div className="pile">
      {!future && <button type="button" className="principal" onClick={onNoter}><Picto nom="coche" />C'est fait</button>}
      <button type="button" className="secondaire" onClick={onReporter}>{future ? 'Changer de jour' : s.date === aujourdhui ? 'Pas possible aujourd\'hui' : 'Je ne l\'ai pas faite'}</button>
    </div>
  );
}

/** « Pas possible » : une autre date en un geste, ou on passe la séance. */
export function Reporter({ s, onFermer }: { s: Seance; onFermer: () => void }) {
  const { etat, plan, aujourdhui, agir, annoncer } = useApp();
  const jours = joursPossibles(etat, s, aujourdhui);
  const nom = (j: { jour: number; date: string }) => (j.date === aujourdhui ? 'Aujourd\'hui' : j.date === ajouterJours(aujourdhui, 1) ? `Demain, ${JOURS[j.jour]}` : majuscule(JOURS[j.jour]!));
  return (
    <Feuille titre={s.date > aujourdhui ? 'Changer de jour' : 'Pas grave !'} onFermer={onFermer}>
      {jours.length > 0 ? <p>Quel jour veux-tu faire « {titreClair(s)} » ?</p> : <p>Il n'y a pas d'autre jour possible cette semaine.</p>}
      <div className="pile">
        {jours.map((j) => (
          <button key={j.jour} type="button" className="secondaire deux-lignes" onClick={() => { agir((e) => changerJour(e, s, j.jour, aujourdhui)); annoncer(`C'est noté : ${titreClair(s)}, ${JOURS[j.jour]}.`); onFermer(); }}>
            {nom(j)}{j.echange && <small>Échange avec « {titreClair(j.echange)} »</small>}
          </button>
        ))}
        {s.date <= aujourdhui && (
          <button type="button" className="secondaire deux-lignes" onClick={() => {
            agir((e) => noterSeance(e, plan, s, { statut: 'sautee', ressenti: null, km: null, minutes: null, noteLe: aujourdhui }, aujourdhui));
            annoncer('C\'est noté. Tu n\'as rien à rattraper, la suite s\'adapte.'); onFermer();
          }}>Je la laisse tomber<small>Rien à rattraper</small></button>
        )}
      </div>
    </Feuille>
  );
}

/** Noter en deux gestes : un visage, puis c'est fini. La distance et la durée restent facultatives. */
export function Noter({ s, onFermer }: { s: Seance; onFermer: () => void }) {
  const { etat, plan, profil, aujourdhui, agir } = useApp();
  const suivi = etat.suivi[s.id];
  const [etape, setEtape] = useState<'visage' | 'bravo' | 'mesures'>('visage');
  const nage = s.sport === 'natation';
  const prevu = nage ? s.mNatation / 1000 : s.sport === 'velo' || s.sport === 'brick' ? s.kmVelo : s.kmCourse;
  const [km, setKm] = useState(suivi?.km ?? prevu);
  const [minutes, setMinutes] = useState(suivi?.minutes ?? s.dureeMin);
  const ecrire = (x: Partial<SuiviSeance>) => agir((e) => {
    const avant = e.suivi[s.id];
    const base: SuiviSeance = avant?.statut === 'fait' ? avant : { statut: 'fait', ressenti: null, km: null, minutes: null, noteLe: aujourdhui };
    return noterSeance(e, plan, s, { ...base, ...x, noteLe: aujourdhui }, aujourdhui);
  });
  const points = estJourJ(s.type) ? POINTS.course : ['longue', 'velo_long', 'brick'].includes(s.type) ? POINTS.longue : POINTS.seance;
  const allure = allureReelle(s.sport, km, minutes);
  const douteuse = saisieDouteuse(s.sport, km, minutes);

  if (etape === 'bravo') {
    return (
      <Feuille titre={`Bravo ${profil.prenom || PERSONNAGE.prenom} !`} onFermer={onFermer}>
        <div className="bravo"><Bravo /><p>Une tulipe de plus dans ton champ. <b>+{points} points</b></p></div>
        <div className="pile">
          <button type="button" className="principal" onClick={onFermer}>Terminer</button>
          <button type="button" className="secondaire deux-lignes" onClick={() => setEtape('mesures')}>Ajouter la distance et le temps<small>Facultatif, si tu as une montre</small></button>
        </div>
      </Feuille>
    );
  }
  if (etape === 'mesures') {
    return (
      <Feuille titre="Distance et temps" onFermer={onFermer}>
        <p className="note">Voici ce qui était prévu. Corrige avec les boutons.</p>
        <fieldset><legend>{s.sport === 'brick' ? 'Distance à vélo' : 'Distance'}</legend>
          {nage
            ? <Compteur nom="Distance" valeur={Math.round(km * 1000)} min={25} max={6000} pas={25} afficher={(v) => `${v.toLocaleString('fr-FR')} m`} onChange={(v) => setKm(v / 1000)} />
            : <Compteur nom="Distance" valeur={km} min={0.5} max={s.sport === 'course' ? 60 : 200} pas={s.sport === 'course' ? 0.5 : 1} afficher={(v) => `${nb(v)} km`} onChange={setKm} />}
        </fieldset>
        <fieldset><legend>{s.sport === 'brick' ? 'Temps en tout, vélo et course' : 'Temps'}</legend>
          <Compteur nom="Temps" valeur={minutes} min={5} max={600} pas={1} afficher={duree} onChange={setMinutes} />
        </fieldset>
        {douteuse ? <p className="alerte">Vérifie les deux valeurs : cette vitesse ne paraît pas possible.</p> : allure && <p>Ta vitesse moyenne : <b>{allureClaire(allure)}</b></p>}
        <div className="pile"><button type="button" className="principal" onClick={() => { ecrire({ km, minutes }); onFermer(); }}>Enregistrer</button></div>
      </Feuille>
    );
  }
  return (
    <Feuille titre="Comment c'était ?" onFermer={onFermer}>
      <div className="visages">{RESSENTIS.map((r) => (
        <button key={r.v} type="button" aria-pressed={suivi?.ressenti != null && ressentiClair(suivi.ressenti).v === r.v} onClick={() => { ecrire({ ressenti: r.v }); setEtape('bravo'); }}>
          <Visage n={r.n} />{r.l}
        </button>
      ))}</div>
      {suivi && <button type="button" className="lien" onClick={() => { agir((e) => noterSeance(e, plan, s, null, aujourdhui)); onFermer(); }}>Effacer ma réponse pour cette séance</button>}
    </Feuille>
  );
}

/** Une séance ouverte depuis la liste : le détail et ses actions. */
export function FeuilleSeance({ s, onFermer }: { s: Seance; onFermer: () => void }) {
  const [mode, setMode] = useState<'detail' | 'noter' | 'reporter'>('detail');
  if (mode === 'noter') return <Noter s={s} onFermer={onFermer} />;
  if (mode === 'reporter') return <Reporter s={s} onFermer={onFermer} />;
  return <Feuille titre="La séance" onFermer={onFermer}><CarteSeance s={s}><ActionsSeance s={s} onNoter={() => setMode('noter')} onReporter={() => setMode('reporter')} /></CarteSeance></Feuille>;
}
