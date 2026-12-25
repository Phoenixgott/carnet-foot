import { useEffect, useRef, useState } from 'react';
import { CONFIG, NOM_APP, PERSONNAGE } from '../config';
import { formatDateLongue } from '../moteur/dates';
import { CielIntro, Krikri, Monde } from './dessins';

const DUREE = 7000; // ms : le même temps que l'animation « defile » dans style.css

/** Le petit film du début, comme un jeu vidéo : Krikri court de Rome au lac du Der. */
export function Intro({ onFin }: { onFin: () => void }) {
  const fixe = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
  const [fini, setFini] = useState(fixe);
  useEffect(() => {
    if (fixe) return undefined;
    const id = setTimeout(() => setFini(true), DUREE);
    return () => clearTimeout(id);
  }, [fixe]);
  return (
    <div className={`intro ${fini ? 'finie' : ''}`}>
      <div className="intro-ciel"><CielIntro /></div>
      <div className="intro-haut">
        <p className="intro-niveau"><b>Niveau 1</b><span aria-hidden="true"><i /></span></p>
        <h1>{NOM_APP}</h1>
        <p className="intro-heros">avec {PERSONNAGE.prenom}, alias <b>{PERSONNAGE.alias}</b></p>
      </div>
      <div className="intro-monde"><Monde /><svg className="intro-krikri" viewBox="-60 -138 120 146" aria-hidden="true"><Krikri allure={fini ? 'bravo' : 'courant'} /></svg></div>
      <div className="intro-bas">
        <p className="intro-message">{fini ? `Niveau 1 débloqué ! Départ ${formatDateLongue(CONFIG.debut)}.` : 'De Rome au lac du Der…'}</p>
        {fini ? <button type="button" className="principal" onClick={onFin}>Commencer</button> : <button type="button" className="secondaire" onClick={onFin}>Passer</button>}
      </div>
    </div>
  );
}
