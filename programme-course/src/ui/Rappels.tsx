import { useEffect, useState } from 'react';
import { NOM_APP } from '../config';
import { JOURS, formatDateCourte, isoLocal, jourSemaine } from '../moteur/dates';
import { heureDesRappels, rappelsAProgrammer } from '../moteur/rappels';
import { type Autorisation, autorisation, demander, essayer } from '../rappels';
import { Champ } from './composants';
import { useApp } from './contexte';

/** Demande l'autorisation d'Android, puis active les rappels. */
export function useActiverRappels(): () => Promise<Autorisation> {
  const { agir, annoncer } = useApp();
  return async () => {
    const a = await demander();
    agir((e) => ({ ...e, rappels: { ...e.rappels, actif: true } }));
    annoncer(a === 'oui' ? 'Rappels activés.' : a === 'indisponible' ? 'Les rappels n\'arrivent que dans l\'app installée sur Android.' : 'Android bloque les notifications de l\'app : regarde dans Outils, Rappels.');
    return a;
  };
}

export function Rappels() {
  const { etat, profil, plan, aujourdhui, agir, annoncer } = useApp();
  const activer = useActiverRappels();
  const [droit, setDroit] = useState<Autorisation | null>(null);
  const { rappels } = etat;
  // Relu au retour des réglages d'Android.
  useEffect(() => {
    const lire = () => void autorisation().then(setDroit);
    lire();
    document.addEventListener('visibilitychange', lire);
    return () => document.removeEventListener('visibilitychange', lire);
  }, [rappels.actif]);

  const heure = heureDesRappels(rappels, profil.creneau);
  const maintenant = `${isoLocal(new Date())}T${new Date().toTimeString().slice(0, 5)}`;
  const prochain = rappels.actif ? rappelsAProgrammer(plan, etat.suivi, heure, maintenant)[0] : undefined;
  const bloque = droit === 'non' || droit === 'a_demander';

  return (
    <section className="carte"><h2>Rappels</h2>
      {!rappels.actif ? (
        <>
          <p>Une notification les jours de séance, avec la distance et l'allure, et un bilan le dimanche soir.</p>
          <button type="button" className="secondaire" onClick={() => void activer().then(setDroit)}>Activer les rappels</button>
        </>
      ) : (
        <>
          {bloque && (
            <div className="note attention">
              <p>Android bloque les notifications de l'app. Autorise-les dans Paramètres, Applications, {NOM_APP}, Notifications.</p>
              {droit === 'a_demander' && <button type="button" className="secondaire" onClick={() => void activer().then(setDroit)}>Demander l'autorisation</button>}
            </div>
          )}
          <Champ label="Heure du rappel" type="time" value={heure} aide="Les jours de séance. Bilan le dimanche à 19:00."
            onChange={(e) => { const h = e.target.value; if (/^\d\d:\d\d$/.test(h)) agir((x) => ({ ...x, rappels: { ...x.rappels, heure: h } })); }} />
          {prochain && !bloque && <p className="note">Prochain : <b>{prochain.titre}</b>, {prochain.quand.slice(0, 10) === aujourdhui ? 'aujourd\'hui' : `${JOURS[jourSemaine(prochain.quand.slice(0, 10))]} ${formatDateCourte(prochain.quand.slice(0, 10))}`} à {prochain.quand.slice(11)}.</p>}
          <div className="actions">
            <button type="button" className="secondaire" onClick={() => void essayer().then((ok) => annoncer(ok ? 'Quitte l\'app : le rappel d\'essai arrive dans 10 secondes.' : 'Essai impossible ici : il faut l\'app installée et les notifications autorisées.'))}>Faire un essai</button>
            <button type="button" className="secondaire" onClick={() => { agir((e) => ({ ...e, rappels: { ...e.rappels, actif: false } })); annoncer('Rappels coupés.'); }}>Couper les rappels</button>
          </div>
          <details><summary>Rien ne s'affiche ?</summary>
            <p>Samsung met en veille les apps peu ouvertes. Dans Paramètres, Batterie, Limites d'utilisation en arrière-plan, ajoute {NOM_APP} aux applications jamais en veille. Ouvre aussi l'app une fois par mois au moins : les rappels sont prévus six semaines à l'avance.</p></details>
        </>
      )}
    </section>
  );
}
