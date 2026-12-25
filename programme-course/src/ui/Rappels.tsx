import { useEffect, useState } from 'react';
import { NOM_APP } from '../config';
import { formatDateLongue, isoLocal } from '../moteur/dates';
import { heureDesRappels, rappelsAProgrammer } from '../moteur/rappels';
import { type Autorisation, autorisation, demander, essayer } from '../rappels';
import { Compteur } from './composants';
import { useApp } from './contexte';
import { Picto } from './dessins';

/** Demande l'autorisation d'Android, puis active les rappels. */
export function useActiverRappels(): () => Promise<Autorisation> {
  const { agir, annoncer } = useApp();
  return async () => {
    const a = await demander();
    agir((e) => ({ ...e, rappels: { ...e.rappels, actif: true } }));
    annoncer(a === 'oui' ? 'C\'est fait, je te préviendrai.' : a === 'indisponible' ? 'Les rappels n\'arrivent que dans l\'app installée sur Android.' : 'Ton téléphone bloque les messages de l\'app. Regarde dans Menu, puis Rappels.');
    return a;
  };
}

const heureClaire = (h: string) => `${Number(h.slice(0, 2))} h ${h.slice(3)}`;
const enMinutes = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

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

  if (!rappels.actif) {
    return (
      <>
        <p>Les jours de séance, un message s'affiche sur ton téléphone. Le dimanche soir, il te rappelle de faire le bilan.</p>
        <button type="button" className="principal" onClick={() => void activer().then(setDroit)}><Picto nom="cloche" />Oui, préviens-moi</button>
      </>
    );
  }
  return (
    <>
      {bloque && (
        <div className="alerte">
          <p><b>Ton téléphone bloque les messages de l'app.</b> Ouvre les Paramètres du téléphone, puis Applications, {NOM_APP}, Notifications, et autorise-les.</p>
          {droit === 'a_demander' && <button type="button" className="secondaire" onClick={() => void activer().then(setDroit)}>Autoriser maintenant</button>}
        </div>
      )}
      <fieldset><legend>À quelle heure ?</legend>
        <Compteur nom="Heure du rappel" valeur={enMinutes(heure)} min={300} max={1320} pas={15} afficher={(m) => heureClaire(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)}
          onChange={(m) => agir((x) => ({ ...x, rappels: { ...x.rappels, heure: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` } }))} />
      </fieldset>
      {prochain && !bloque && <p className="bulle ok"><Picto nom="cloche" taille={24} /><span>Prochain message : {prochain.quand.slice(0, 10) === aujourdhui ? 'aujourd\'hui' : formatDateLongue(prochain.quand.slice(0, 10))} à {heureClaire(prochain.quand.slice(11))}.</span></p>}
      <div className="pile">
        <button type="button" className="secondaire" onClick={() => void essayer().then((ok) => annoncer(ok ? 'Quitte l\'app : un message d\'essai arrive dans 10 secondes.' : 'Essai impossible : il faut l\'app installée et les messages autorisés.'))}>Faire un essai</button>
        <button type="button" className="secondaire" onClick={() => { agir((e) => ({ ...e, rappels: { ...e.rappels, actif: false } })); annoncer('Les rappels sont arrêtés.'); }}>Arrêter les rappels</button>
      </div>
      <details><summary>Aucun message n'arrive ?</summary>
        <p>Les téléphones Samsung endorment les apps peu ouvertes. Dans Paramètres, Batterie, Limites d'utilisation en arrière-plan, ajoute {NOM_APP} aux applications jamais en veille.</p>
        <p>Ouvre aussi l'app au moins une fois par mois : les messages sont prévus six semaines à l'avance.</p></details>
    </>
  );
}
