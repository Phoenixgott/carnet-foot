import { useState } from 'react';
import { CONFIG, PERSONNAGE } from '../config';
import { noterSeance } from '../etat';
import { JOURS, ecartJours, formatDate, formatDateCourte, jourSemaine } from '../moteur/dates';
import { allureReelle } from '../moteur/allures';
import { calculerProgression } from '../moteur/progression';
import { estJourJ, libelleCreneau } from '../moteur/seances';
import { resumeSemaine, semaineDuPlan } from '../moteur/plan';
import type { Seance } from '../moteur/types';
import { Champ, Feuille, Icone, LigneSeance, dosePrincipale, nb, texteAllure } from './composants';
import { useApp } from './contexte';

export function Rebours({ nom, date }: { nom: string; date: string }) {
  const { aujourdhui } = useApp();
  const j = ecartJours(aujourdhui, date);
  return (
    <div className="rebours">
      <span>{nom}</span>
      <b>{j > 0 ? <>J-{j}</> : j === 0 ? 'Jour J' : 'Terminé'}</b>
      <small>{formatDate(date)}</small>
    </div>
  );
}

/** Garde chaque nombre sur la même ligne que son unité. */
const insecable = (t: string): string => t.replace(/(\d) (?=(min|s|m|km|km\/h)\b)/g, '$1\u00a0').replace(/ × /g, '\u00a0×\u00a0');

/** La séance présentée comme un dossard. */
export function Dossard({ s, children }: { s: Seance; children?: React.ReactNode }) {
  const { profil } = useApp();
  const [valeur, unite] = dosePrincipale(s);
  const allure = texteAllure(s);
  return (
    <article className="dossard">
      <i /><i /><i /><i />
      <header><span>{JOURS[s.jour]} {formatDateCourte(s.date)}</span><span>{estJourJ(s.type) ? 'Jour de course' : libelleCreneau(profil)}</span></header>
      <div className="dossard-tete">
        <h2>{s.titre}</h2>
        <p className="dossard-dose">{valeur}<small>{unite}</small></p>
        <p className="dossard-faits">
          {s.type === 'half' ? <span>Objectif : terminer</span> : !(s.sport === 'velo' || s.sport === 'brick' || s.sport === 'renfo') || estJourJ(s.type) ? <span>{estJourJ(s.type) ? 'Durée visée ' : ''}{Math.floor(s.dureeMin / 60) ? `${Math.floor(s.dureeMin / 60)}h${String(s.dureeMin % 60).padStart(2, '0')}` : `${s.dureeMin} min`}</span> : null}
          {s.sport === 'velo' && <span>environ {s.kmVelo} km</span>}
          {s.sport === 'brick' && !estJourJ(s.type) && <span>{s.kmVelo} km + {nb(s.kmCourse)} km à pied</span>}
          {allure && <span>{allure}</span>}
        </p>
      </div>
      {s.etapes.length > 0 && <ol>{s.etapes.map((e, i) => <li key={i}>{insecable(e)}</li>)}</ol>}
      <p className="consigne">{s.consigne}</p>
      {children}
    </article>
  );
}

export function FeuilleSeance({ s, onFermer }: { s: Seance; onFermer: () => void }) {
  const { etat, plan, aujourdhui, agir, annoncer } = useApp();
  const suivi = etat.suivi[s.id];
  const [ressenti, setRessenti] = useState<number | null>(suivi?.ressenti ?? null);
  const [km, setKm] = useState(suivi?.km != null ? String(suivi.km).replace('.', ',') : '');
  const [minutes, setMinutes] = useState(suivi?.minutes != null ? String(suivi.minutes) : '');
  const future = s.date > aujourdhui;
  const valeurs = [km, minutes].map((t) => (t.trim() ? Number(t.replace(',', '.')) : null));
  const invalide = valeurs.some((x) => x !== null && !(x > 0 && x < 1500));

  const reelle = allureReelle(s.sport, valeurs[0]!, valeurs[1]!);
  const noter = (statut: 'fait' | 'sautee') => {
    agir((e) => noterSeance(e, plan, s, {
      statut, ressenti: statut === 'fait' ? ressenti : null,
      km: statut === 'fait' ? valeurs[0]! : null, minutes: statut === 'fait' ? valeurs[1]! : null, noteLe: aujourdhui,
    }, aujourdhui));
    annoncer(statut === 'fait' ? `${s.titre} : bien joué.` : 'Noté. La suite du plan s\'adapte, tu n\'as rien à rattraper.');
    onFermer();
  };
  return (
    <Feuille titre={s.titre} onFermer={onFermer}>
      <Dossard s={s} />
      {future ? <p className="note">Tu pourras noter cette séance à partir du {formatDate(s.date)}.</p> : (
        <>
          <fieldset><legend>Ressenti, de 1 (très facile) à 10 (à bout)</legend>
            <div className="ressenti">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
              <button key={r} type="button" aria-pressed={ressenti === r} onClick={() => setRessenti(ressenti === r ? null : r)}>{r}</button>
            ))}</div>
          </fieldset>
          <div className="deux">
            <Champ label="Distance réelle" inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} aide="en km, facultatif" />
            <Champ label="Durée réelle" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} aide="en minutes, facultatif" />
          </div>
          {!invalide && reelle && <p className="note">Ton allure moyenne : <b>{reelle}</b></p>}
          {invalide && <p className="erreur" role="alert">Écris un nombre positif, par exemple 8,5.</p>}
          <div className="actions">
            <button type="button" className="principal" disabled={invalide} onClick={() => noter('fait')}>Fait</button>
            {!suivi && <button type="button" className="secondaire" onClick={() => noter('sautee')}>Pas cette fois</button>}
            {suivi && <button type="button" className="secondaire" onClick={() => { agir((e) => noterSeance(e, plan, s, null, aujourdhui)); onFermer(); }}>Effacer cette note</button>}
          </div>
        </>
      )}
    </Feuille>
  );
}

export function Aujourdhui({ aValider }: { aValider: number | null }) {
  const { etat, profil, plan, aujourdhui, ouvrirSemaine } = useApp();
  const [ouverte, setOuverte] = useState<string | null>(null);
  const semaine = semaineDuPlan(plan, aujourdhui);
  const duJour = semaine?.seances.filter((s) => s.date === aujourdhui) ?? [];
  const toutes = plan.flatMap((s) => s.seances);
  const suivante = toutes.find((s) => s.date > aujourdhui);
  const aNoter = (semaine?.seances ?? []).filter((s) => s.date < aujourdhui && !etat.suivi[s.id]);
  const p = calculerProgression(plan, etat.suivi);
  const avant = ecartJours(aujourdhui, CONFIG.debut);
  const seance = toutes.find((s) => s.id === ouverte);
  // On n'invite à valider que la semaine en cours, ou la suivante dès le vendredi.
  const proposee = aValider !== null ? plan[aValider - 1]! : null;
  const montrer = proposee && proposee.seances.some((s) => s.date > aujourdhui || (s.date === aujourdhui && !estJourJ(s.type))) && ecartJours(aujourdhui, proposee.debut) <= (avant > 0 ? 60 : 3);

  return (
    <>
      <header className="entete">
        <p>{JOURS[jourSemaine(aujourdhui)]} {formatDate(aujourdhui)}</p>
        <h1>{profil.prenom ? `Salut ${profil.prenom}` : 'Aujourd\'hui'}</h1>
      </header>
      <div className="deux">
        <Rebours nom="Marathon de Rome" date={CONFIG.marathon.date} />
        <Rebours nom="Half, lac du Der" date={CONFIG.half.date} />
      </div>

      {montrer && (
        <section className="carte invitation">
          <h2>{avant > 0 ? 'Ta première semaine est prête' : `Semaine ${proposee.numero} à valider`}</h2>
          <p>Du {formatDateCourte(proposee.debut)} au {formatDateCourte(proposee.fin)} : {resumeSemaine(proposee)}.</p>
          <button type="button" className="principal" onClick={() => ouvrirSemaine(proposee.numero)}>Voir la proposition</button>
        </section>
      )}

      {duJour.map((s) => {
        const suivi = etat.suivi[s.id];
        return (
          <Dossard key={s.id} s={s}>
            {suivi
              ? <button type="button" className="secondaire large" onClick={() => setOuverte(s.id)}><Icone nom="coche" taille={20} /> {suivi.statut === 'fait' ? `Faite${suivi.ressenti ? `, ressenti ${suivi.ressenti}/10` : ''}` : 'Passée aujourd\'hui'}. Modifier</button>
              : <button type="button" className="principal large" onClick={() => setOuverte(s.id)}>Fait</button>}
          </Dossard>
        );
      })}

      {duJour.length === 0 && (
        <section className="carte">
          {avant > 0 ? (
            <><h2>Départ dans {avant} jour{avant > 1 ? 's' : ''}</h2>
              <p>D'ici là, garde tes {profil.sortiesParSemaine} sorties faciles par semaine. Inutile d'en rajouter : le programme part de ton niveau actuel.</p></>
          ) : aujourdhui > CONFIG.half.date ? (
            <><h2>Programme terminé</h2><p>23 semaines, deux courses. Prends deux semaines tranquilles avant de penser à la suite.</p></>
          ) : (
            <><h2>Repos aujourd'hui</h2><p>C'est pendant le repos que l'entraînement fait effet. Marche, étire-toi si tu en as envie, dors bien.</p></>
          )}
          {suivante && <><h3>Prochaine séance</h3><LigneSeance s={suivante} suivi={etat.suivi[suivante.id]} onClick={() => setOuverte(suivante.id)} /></>}
        </section>
      )}

      {aNoter.length > 0 && (
        <section className="carte"><h2>Cette semaine, à noter si tu veux</h2>
          {aNoter.map((s) => <LigneSeance key={s.id} s={s} onClick={() => setOuverte(s.id)} />)}
        </section>
      )}

      <section className="carte niveau">
        <div><h2>{PERSONNAGE.alias}</h2><p>Niveau {p.niveau}, {p.nomNiveau.toLowerCase()}</p></div>
        <p className="points">{p.points} pts</p>
        <span className="barre" role="progressbar" aria-label="Progression du niveau" aria-valuemin={p.depuis} aria-valuemax={p.prochain} aria-valuenow={p.points}><i style={{ width: `${((p.points - p.depuis) / (p.prochain - p.depuis)) * 100}%` }} /></span>
        <small>Encore {p.prochain - p.points} points pour le niveau {p.niveau + 1}</small>
      </section>
      <p className="note medical-court">Douleur, malaise ou doute : arrête-toi et consulte un médecin.</p>
      {seance && <FeuilleSeance s={seance} onFermer={() => setOuverte(null)} />}
    </>
  );
}
