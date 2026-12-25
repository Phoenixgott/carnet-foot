import { useState } from 'react';
import { CONFIG } from '../config';
import { bilansAFaire, noterReste } from '../etat';
import { SEMAINE_MARATHON } from '../moteur/calendrier';
import { dansCombien, titreClair } from '../moteur/clair';
import { JOURS, ajouterJours, ecartJours, formatDateLongue } from '../moteur/dates';
import { resumeSemaine, semaineDuPlan } from '../moteur/plan';
import { butDeLaSemaine } from '../moteur/pourquoi';
import { estJourJ } from '../moteur/seances';
import type { Seance, Semaine } from '../moteur/types';
import { LigneSeance, duree, majuscule } from './composants';
import { useApp } from './contexte';
import { Paysage, Picto } from './dessins';
import { useActiverRappels } from './Rappels';
import { ActionsSeance, CarteSeance, FeuilleSeance, Noter, Reporter } from './Seance';

function Entete() {
  const { profil, aujourdhui } = useApp();
  const rome = aujourdhui <= CONFIG.marathon.date;
  const course = rome ? CONFIG.marathon : CONFIG.half;
  const depart = rome ? CONFIG.debut : CONFIG.marathon.date;
  const j = ecartJours(aujourdhui, course.date);
  const nom = rome ? CONFIG.marathon.nom : CONFIG.half.nom;
  return (
    <header className="scene">
      <div className="scene-texte"><h1>Bonjour{profil.prenom && <> {profil.prenom}</>}</h1><p>{majuscule(formatDateLongue(aujourdhui))}</p></div>
      <Paysage lieu={rome ? 'rome' : 'der'} part={ecartJours(depart, aujourdhui) / ecartJours(depart, course.date)} />
      <p className="cap">{j > 1 ? <><b>{j} jours</b><span>avant {rome ? 'le marathon de Rome' : 'le triathlon du lac du Der'}</span></> : <><b>{j < 0 ? 'C\'est fait !' : j ? 'Demain' : 'C\'est aujourd\'hui'}</b><span>{nom}</span></>}</p>
    </header>
  );
}

/** La semaine en sept ronds ; on appuie pour la voir en entier. */
function MaSemaine({ semaine, suivante }: { semaine: Semaine; suivante: Seance | undefined }) {
  const { etat, aujourdhui, ouvrirSemaine } = useApp();
  return (
    <button type="button" className="bande" onClick={() => ouvrirSemaine(semaine.numero)}>
      <span className="bande-titre"><span><small>Cette semaine</small><b>{butDeLaSemaine(semaine.numero).titre}</b></span><Picto nom="droite" taille={22} /></span>
      <span className="sept" aria-hidden="true">{JOURS.map((j, i) => {
        const s = semaine.seances.find((x) => x.jour === i);
        const faite = s && etat.suivi[s.id]?.statut === 'fait';
        return (
          <span key={j} className={ajouterJours(semaine.debut, i) === aujourdhui ? 'du-jour' : ''}>{j.charAt(0).toUpperCase()}
            <span className={`rond ${s ? `sport-${s.sport}` : 'vide'} ${faite ? 'faite' : ''}`}>{s && <Picto nom={faite ? 'coche' : s.sport} />}</span>
          </span>
        );
      })}</span>
      {suivante && <span><b>{suivante.date === ajouterJours(aujourdhui, 1) ? 'Demain' : majuscule(formatDateLongue(suivante.date))}</b> : {[titreClair(suivante).toLowerCase(), estJourJ(suivante.type) ? '' : duree(suivante.dureeMin)].filter(Boolean).join(', ')}</span>}
    </button>
  );
}

/** Une seule question à la fois, la plus utile d'abord. */
function Question({ aValider, vert, onSeance }: { aValider: number | null; vert: boolean; onSeance: (id: string) => void }) {
  const { etat, plan, aujourdhui, agir, annoncer, ouvrirSemaine } = useApp();
  const activerRappels = useActiverRappels();
  const avant = ecartJours(aujourdhui, CONFIG.debut);
  const fort = vert ? 'principal' : 'secondaire';

  // On n'invite à valider que la toute première semaine, celle en cours, ou la suivante dès le vendredi.
  const proposee = aValider !== null ? plan[aValider - 1]! : null;
  if (proposee && proposee.seances.some((s) => s.date > aujourdhui || (s.date === aujourdhui && !estJourJ(s.type))) && (proposee.numero === 1 || ecartJours(aujourdhui, proposee.debut) <= 3)) {
    return (
      <section className="carte question">
        <h2>{avant > 0 ? 'Ta première semaine est prête' : proposee.debut > aujourdhui ? 'Ta prochaine semaine est prête' : 'Ta semaine est prête'}</h2>
        <p>{resumeSemaine(proposee)}. Regarde si elle te convient.</p>
        <button type="button" className={fort} onClick={() => ouvrirSemaine(proposee.numero)}>Voir ma semaine<Picto nom="droite" taille={22} /></button>
      </section>
    );
  }

  const bilans = bilansAFaire(etat, plan, aujourdhui);
  const bilan = bilans[0];
  if (bilan) {
    const derniere = bilan.semaine.fin >= ajouterJours(aujourdhui, -7);
    return (
      <section className="carte question bilan">
        <h2>{derniere ? 'La semaine dernière' : `La semaine ${bilan.semaine.numero}`}, tu as fait quoi ?</h2>
        <p>{bilan.seances.length > 1 ? `Il y a ${bilan.seances.length} séances sans réponse` : 'Il y a une séance sans réponse'}.{aujourdhui <= CONFIG.half.date && ' Ça m\'aide à adapter la suite.'}</p>
        <div className="pile">
          <button type="button" className={fort} onClick={() => { agir((e) => noterReste(e, bilan, 'fait', aujourdhui)); annoncer('Bravo, c\'est noté !'); }}>{bilan.seances.length > 1 ? 'J\'ai tout fait' : 'Je l\'ai faite'}</button>
          <button type="button" className="secondaire" onClick={() => { agir((e) => noterReste(e, bilan, 'sautee', aujourdhui)); annoncer('C\'est noté. La suite repart plus doucement.'); }}>{bilan.seances.length > 1 ? 'Je n\'ai rien fait' : 'Je ne l\'ai pas faite'}</button>
        </div>
        {bilan.seances.length > 1 && <details><summary>J'en ai fait une partie</summary><div className="liste">{bilan.seances.map((s) => <LigneSeance key={s.id} s={s} onClick={() => onSeance(s.id)} />)}</div></details>}
      </section>
    );
  }

  if (etat.rappels.actif === null && Object.keys(etat.verrouillees).length > 0 && aujourdhui <= CONFIG.half.date) {
    return (
      <section className="carte question">
        <h2>Veux-tu que je te prévienne ?</h2>
        <p>Les jours de séance, un message s'affichera sur ton téléphone.</p>
        <div className="pile">
          <button type="button" className={fort} onClick={() => void activerRappels()}><Picto nom="cloche" />Oui, préviens-moi</button>
          <button type="button" className="secondaire" onClick={() => agir((e) => ({ ...e, rappels: { ...e.rappels, actif: false } }))}>Non merci</button>
        </div>
      </section>
    );
  }
  return null;
}

export function Aujourdhui({ aValider }: { aValider: number | null }) {
  const { etat, plan, aujourdhui } = useApp();
  const [feuille, setFeuille] = useState<{ id: string; mode: 'noter' | 'reporter' | 'detail' } | null>(null);
  const semaine = semaineDuPlan(plan, aujourdhui);
  const duJour = semaine?.seances.filter((s) => s.date === aujourdhui) ?? [];
  const toutes = plan.flatMap((s) => s.seances);
  const suivante = toutes.find((s) => s.date > aujourdhui);
  const oubliees = (semaine?.seances ?? []).filter((s) => s.date < aujourdhui && !etat.suivi[s.id]);
  const avant = ecartJours(aujourdhui, CONFIG.debut);
  const seance = toutes.find((s) => s.id === feuille?.id);
  const reste = duJour.some((s) => !etat.suivi[s.id]);
  const theme = (semaine?.numero ?? 1) <= SEMAINE_MARATHON;

  return (
    <>
      <Entete />
      {duJour.map((s) => (
        <CarteSeance key={s.id} s={s} quand="Aujourd'hui">
          <ActionsSeance s={s} onNoter={() => setFeuille({ id: s.id, mode: 'noter' })} onReporter={() => setFeuille({ id: s.id, mode: 'reporter' })} />
        </CarteSeance>
      ))}

      {duJour.length === 0 && (
        <section className="carte repos">
          <span className="rond grand sport-repos"><Picto nom={avant > 0 ? 'calendrier' : aujourdhui > CONFIG.half.date ? 'medaille' : 'repos'} taille={48} /></span>
          {avant > 0 ? <><h2>On commence {dansCombien(avant)}</h2><p>Le {formatDateLongue(CONFIG.debut)}. D'ici là, continue tes 3 sorties tranquilles par semaine.</p></>
            : aujourdhui > CONFIG.half.date ? <><h2>C'est fini, bravo !</h2><p>{plan.length} semaines et deux courses. Prends deux semaines de repos avant de penser à la suite.</p></>
              : <><h2>Aujourd'hui, repos</h2><p>{theme ? 'C\'est pendant le repos que le corps devient plus fort.' : 'Le repos fait partie de l\'entraînement.'} Une petite marche si tu en as envie, et dors bien.</p></>}
        </section>
      )}

      <Question aValider={aValider} vert={!reste} onSeance={(id) => setFeuille({ id, mode: 'detail' })} />

      {oubliees.length > 0 && (
        <section className="carte"><h2>Tu as fait ces séances ?</h2>
          <div className="liste">{oubliees.map((s) => <LigneSeance key={s.id} s={s} onClick={() => setFeuille({ id: s.id, mode: 'detail' })} />)}</div>
        </section>
      )}

      {semaine && avant <= 0 && <MaSemaine semaine={semaine} suivante={suivante} />}
      <p className="sante"><Picto nom="coeur" taille={24} />Une douleur ou un malaise ? Arrête-toi et vois un médecin.</p>
      {seance && feuille?.mode === 'noter' && <Noter s={seance} onFermer={() => setFeuille(null)} />}
      {seance && feuille?.mode === 'reporter' && <Reporter s={seance} onFermer={() => setFeuille(null)} />}
      {seance && feuille?.mode === 'detail' && <FeuilleSeance s={seance} onFermer={() => setFeuille(null)} />}
    </>
  );
}
