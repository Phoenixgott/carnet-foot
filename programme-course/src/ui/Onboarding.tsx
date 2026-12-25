import { useEffect, useState } from 'react';
import { CONFIG, PERSONNAGE } from '../config';
import { SEMAINES } from '../moteur/calendrier';
import { allureFacile, allureMarathon, formatAllure } from '../moteur/allures';
import { aPrevoir, tempsClair } from '../moteur/clair';
import { formatDateLongue } from '../moteur/dates';
import type { Profil } from '../moteur/types';
import { Compteur, Retour, duree } from './composants';
import { empilerRetour } from './contexte';
import { Paysage, Picto } from './dessins';
import { QUESTIONS, REPONSES_VIDES, type Reponses, versProfil } from './Questions';

export const TAILLES = [{ v: 1, l: 'Normal' }, { v: 2, l: 'Grand' }, { v: 3, l: 'Très grand' }] as const;
export function ChoixTaille({ taille, onTaille }: { taille: 1 | 2 | 3; onTaille: (t: 1 | 2 | 3) => void }) {
  return (
    <div className="tailles" role="radiogroup" aria-label="Taille du texte">{TAILLES.map((t) => (
      <button key={t.v} type="button" role="radio" aria-checked={taille === t.v} onClick={() => onTaille(t.v)}><span aria-hidden="true" className={`aa t${t.v}`}>Aa</span>{t.l}</button>
    ))}</div>
  );
}

/** Le temps voulu à Rome : c'est lui qui règle toutes les vitesses. */
export function ChoixObjectif({ valeur, onChange }: { valeur: number; onChange: (m: number) => void }) {
  return <Compteur nom="Temps voulu à Rome" valeur={valeur} min={210} max={360} pas={5} afficher={duree} aide={`soit ${tempsClair(formatAllure(allureMarathon(valeur)))} par km`} onChange={onChange} />;
}

const ACCUEIL = QUESTIONS.filter((q) => q.accueil);
const DERNIERE = ACCUEIL.length + 2;

/** Premier lancement : une seule question par écran, réponse par gros boutons. */
export function Onboarding({ taille, onTaille, onTermine }: {
  taille: 1 | 2 | 3; onTaille: (t: 1 | 2 | 3) => void; onTermine: (p: Profil) => void;
}) {
  const [etape, setEtape] = useState(0);
  const [r, setR] = useState<Reponses>(REPONSES_VIDES);
  const [oubli, setOubli] = useState(false);
  const aller = (n: number) => { setOubli(false); setEtape(n); };
  const maj = (x: Partial<Reponses>) => { setOubli(false); setR((v) => ({ ...v, ...x })); };
  useEffect(() => { window.scrollTo(0, 0); return etape === 0 ? undefined : empilerRetour(() => { setOubli(false); setEtape(etape - 1); }); }, [etape]);

  const q = ACCUEIL[etape - 2];
  const suite = () => { if (q?.pret && !q.pret(r)) setOubli(true); else aller(etape + 1); };
  const rome = SEMAINES.filter((s) => s.phase === 'A'); const der = SEMAINES.filter((s) => s.phase === 'C');

  return (
    <main className="accueil">
      {etape > 0 && <Retour onClick={() => aller(etape - 1)} />}
      {q && <p className="avancement"><span>Question {etape - 1} sur {ACCUEIL.length}</span><i aria-hidden="true"><b style={{ width: `${((etape - 1) / ACCUEIL.length) * 100}%` }} /></i></p>}

      {etape === 0 && (
        <>
          <h1>Bonjour {PERSONNAGE.prenom} !</h1>
          <p>Choisis la taille du texte qui te convient. Tu pourras la changer plus tard.</p>
          <ChoixTaille taille={taille} onTaille={onTaille} />
        </>
      )}
      {etape === 1 && (
        <>
          <div className="vignette"><Paysage lieu="rome" part={0.25} /></div>
          <h1>Ton programme, en trois temps</h1>
          <ol className="temps">
            <li><span className="rond sport-course"><Picto nom="course" /></span><p><b>Le marathon de Rome</b><small>Du {formatDateLongue(rome[0]!.debut)} au {formatDateLongue(CONFIG.marathon.date)}. Ton but : {duree(CONFIG.marathon.objectifMin)}.</small></p></li>
            <li><span className="rond sport-repos"><Picto nom="repos" /></span><p><b>Du repos</b><small>Deux semaines pour récupérer.</small></p></li>
            <li><span className="rond sport-natation"><Picto nom="natation" /></span><p><b>{CONFIG.half.nom}</b><small>Du {formatDateLongue(der[0]!.debut)} au {formatDateLongue(CONFIG.half.date)}. Ton but : finir.</small></p></li>
          </ol>
        </>
      )}
      {q && (
        <>
          <h1>{q.titre}</h1>
          {q.aide && <p>{q.aide}</p>}
          {q.champ(r, maj)}
          {oubli && <p className="alerte" role="alert">{q.id === 'indispo' ? 'Garde au moins trois jours pour t\'entraîner.' : 'Choisis d\'abord une réponse.'}</p>}
        </>
      )}
      {etape === DERNIERE && (
        <>
          <h1>Tout est prêt !</h1>
          <p>Tes séances sont calculées pour courir Rome en <b>{duree(CONFIG.marathon.objectifMin)}</b>, puis pour finir le triathlon.</p>
          <section className="carte medical"><h2><Picto nom="coeur" />Va voir ton médecin</h2><p>Demande-lui si tu peux préparer un marathon et un triathlon, avant d'augmenter l'entraînement.</p></section>
          <section className="carte"><h2>Au départ, il faut savoir</h2>
            <ul className="courses">
              <li><span className="rond sport-course"><Picto nom="course" /></span><p><b>Courir {CONFIG.programme.departLongueKm} km</b><small>Tranquillement, en {duree(Math.round((CONFIG.programme.departLongueKm * allureFacile(CONFIG.marathon.objectifMin)) / 300) * 5)} environ.</small></p></li>
              <li><span className="rond sport-natation"><Picto nom="natation" /></span><p><b>Nager {CONFIG.programme.departNageM} m</b><small>Au plus tard fin mars.</small></p></li>
            </ul>
            <p className="note">Si une semaine est trop dure, dis-le dans l'app : elle sera allégée.</p>
            {aPrevoir(versProfil(r)).map((a) => <p key={a} className="alerte">{a}</p>)}
          </section>
        </>
      )}
      <div className="pied">
        {etape < DERNIERE
          ? <button type="button" className="principal" onClick={suite}>Continuer<Picto nom="droite" taille={22} /></button>
          : <button type="button" className="principal" onClick={() => onTermine(versProfil(r))}><Picto nom="coche" />Créer mon programme</button>}
      </div>
    </main>
  );
}
