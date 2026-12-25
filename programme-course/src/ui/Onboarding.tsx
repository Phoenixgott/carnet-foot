import { useState } from 'react';
import { BASE, CONFIG, PERSONNAGE } from '../config';
import { VITESSE_VELO, allureNage, formatAllure, formatChrono, formatDuree, lireChrono } from '../moteur/allures';
import { NB_C } from '../moteur/calendrier';
import { JOURS_COURTS, formatDate } from '../moteur/dates';
import { alertesHalf, estimerVolume, testerFaisabilite } from '../moteur/faisabilite';
import type { Creneau, MaterielVelo, NiveauNatation, Profil } from '../moteur/types';
import { Champ, Choix } from './composants';

const nombre = (t: string): number | null => {
  const x = Number(t.replace(',', '.'));
  return t.trim() && Number.isFinite(x) ? x : null;
};

/** Accueil en 2 écrans + choix de l'objectif. Sert aussi à modifier le profil. */
export function Onboarding({ profil, objectif, onTermine, onAnnuler }: {
  profil: Profil | null; objectif: number; onTermine: (p: Profil, objectifMin: number) => void; onAnnuler?: () => void;
}) {
  const [etape, setEtape] = useState(1);
  const [prenom, setPrenom] = useState(profil?.prenom ?? PERSONNAGE.prenom);
  const [sorties, setSorties] = useState<number>(profil?.sortiesParSemaine ?? BASE.sortiesParSemaine);
  const [allure, setAllure] = useState(profil ? formatAllure(profil.allureHabituelle) : '');
  const [longue, setLongue] = useState(profil ? String(profil.longueRecenteKm) : '');
  const [volume, setVolume] = useState(profil ? String(profil.volumeHebdoKm) : '');
  const [refDist, setRefDist] = useState<'10k' | 'semi' | 'aucun'>(profil ? (profil.reference?.distance ?? 'aucun') : '10k');
  const [refTemps, setRefTemps] = useState(profil?.reference ? formatChrono(profil.reference.secondes) : '');
  const [continu, setContinu] = useState<NiveauNatation>(profil?.natation.continu ?? 100);
  const [piscine, setPiscine] = useState(profil?.natation.piscine ?? true);
  const [desJanvier, setDesJanvier] = useState(profil?.natation.desJanvier ?? true);
  const [nage, setNage] = useState(profil?.natation.allure100 ? formatAllure(profil.natation.allure100) : '');
  const [vitesse, setVitesse] = useState(profil?.velo.vitesse ? String(profil.velo.vitesse).replace('.', ',') : '');
  const [heures, setHeures] = useState(profil?.velo.heures ?? 1);
  const [materiel, setMateriel] = useState<MaterielVelo>(profil?.velo.materiel ?? 'route');
  const [indispo, setIndispo] = useState<number[]>(profil?.joursIndisponibles ?? []);
  const [creneau, setCreneau] = useState<Creneau>(profil?.creneau ?? 'soir');
  const [choix, setChoix] = useState<number | null>(profil ? objectif : null);
  const [essaye, setEssaye] = useState(false);

  const sAllure = lireChrono(allure);
  const kLongue = nombre(longue);
  const estime = kLongue ? estimerVolume(sorties, kLongue) : null;
  const kVolume = volume.trim() ? nombre(volume) : estime;
  const sRef = refDist === 'aucun' ? null : lireChrono(refTemps);
  const bornesRef = refDist === '10k' ? [25 * 60, 120 * 60] : [58 * 60, 240 * 60];

  const erreurs = {
    allure: sAllure === null || sAllure < 180 || sAllure > 720 ? 'Écris ton allure en minutes:secondes par km, par exemple 6:45.' : null,
    longue: kLongue === null || kLongue < 2 || kLongue > 60 ? 'Indique une distance entre 2 et 60 km.' : null,
    volume: volume.trim() && (kVolume === null || kVolume < 5 || kVolume > 150) ? 'Indique un volume entre 5 et 150 km.' : null,
    ref: refDist !== 'aucun' && (sRef === null || sRef < bornesRef[0]! || sRef > bornesRef[1]!)
      ? `Écris ton temps, par exemple ${refDist === '10k' ? '55:30' : '2:02:00'}, ou choisis « Aucun ».` : null,
  };
  const ok1 = !Object.values(erreurs).some(Boolean);
  const erreur = (k: keyof typeof erreurs) => (essaye ? erreurs[k] : null);

  // Facultatifs : sans eux, les allures de nage et de vélo sont estimées.
  const sNage = nage.trim() ? lireChrono(nage) : null;
  const kVitesse = vitesse.trim() ? nombre(vitesse) : null;
  const erreurs2 = {
    nage: nage.trim() && (sNage === null || sNage < 60 || sNage > 300) ? 'Écris un temps aux 100 m entre 1:00 et 5:00, par exemple 2:30.' : null,
    vitesse: vitesse.trim() && (kVitesse === null || kVitesse < 12 || kVitesse > 45) ? 'Indique une vitesse entre 12 et 45 km/h.' : null,
  };
  const erreur2 = (k: keyof typeof erreurs2) => (essaye ? erreurs2[k] : null);
  const nageEstimee = allureNage({ natation: { continu, piscine, desJanvier } });

  const construit = (): Profil => ({
    prenom: prenom.trim(), sortiesParSemaine: sorties, allureHabituelle: sAllure!, longueRecenteKm: kLongue!, volumeHebdoKm: Math.max(kVolume!, kLongue!),
    reference: refDist === 'aucun' ? null : { distance: refDist, secondes: sRef! },
    natation: { continu, piscine, desJanvier: piscine && desJanvier, allure100: sNage }, velo: { heures, materiel, vitesse: kVitesse },
    joursIndisponibles: indispo, creneau,
  });
  const aller = (n: number) => { setEtape(n); setEssaye(false); window.scrollTo(0, 0); };

  const identite = (
    <>
          <Champ label="Prénom" value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="given-name" maxLength={30} aide="Facultatif, seulement pour l'affichage." />
        <fieldset><legend>Sorties par semaine</legend>
          <Choix nom="Sorties par semaine" colonnes={5} options={[1, 2, 3, 4, 5].map((v) => ({ v, l: String(v) }))} valeur={sorties} onChange={setSorties} />
        </fieldset>
    </>
  );
  return (
    <main className="onboarding">
      <p className="etape">Étape {etape} sur 3</p>
      {etape === 1 && (
        <>
          <h1>{profil ? 'Ton profil de course' : `Salut ${PERSONNAGE.prenom} !`}</h1>
          {!profil && <section className="carte"><h2>Ce que je sais déjà</h2>
            <ul className="connu">
              <li>Alias<b>{PERSONNAGE.alias}</b></li>
              <li>Rythme actuel<b>{sorties} sorties par semaine, depuis le {formatDate(BASE.depuis)}</b></li>
              <li>Début<b>{formatDate(CONFIG.debut)}</b></li>
              <li>{CONFIG.marathon.nom}<b>{formatDate(CONFIG.marathon.date)}, en {formatDuree(CONFIG.marathon.objectifMin)}</b></li>
              <li>Half au lac du Der<b>{formatDate(CONFIG.half.date)}, terminer</b></li>
              <li>Jusqu'à Rome<b>3 courses par semaine, natation de temps en temps</b></li>
              <li>Ensuite<b>récupération, puis {NB_C} semaines Openlakes</b></li>
            </ul>
            <details><summary>Corriger mon prénom ou mon rythme</summary>{identite}</details>
          </section>}
          {profil ? identite : <h2>Ce qu'il me manque</h2>}
          <div className="deux">
            <Champ label="Allure habituelle" placeholder="6:45" inputMode="text" value={allure} onChange={(e) => setAllure(e.target.value)} aide="min:s par km" erreur={erreur('allure')} />
            <Champ label="Plus longue sortie" placeholder="14" inputMode="decimal" value={longue} onChange={(e) => setLongue(e.target.value)} aide="en km, ces 6 dernières semaines" erreur={erreur('longue')} />
          </div>
          <Champ label="Volume par semaine" inputMode="decimal" value={volume} onChange={(e) => setVolume(e.target.value)} placeholder={estime ? String(estime) : ''}
            aide={estime ? `en km. Vide : ${estime} km estimés.` : 'en km. Tu peux laisser vide, je l\'estime.'} erreur={erreur('volume')} />
          <fieldset><legend>Dernier temps connu</legend>
            <Choix nom="Distance de référence" colonnes={3} options={[{ v: '10k', l: '10 km' }, { v: 'semi', l: 'Semi' }, { v: 'aucun', l: 'Aucun' }]} valeur={refDist} onChange={setRefDist} />
          </fieldset>
          {refDist !== 'aucun' && <Champ label={refDist === '10k' ? 'Temps sur 10 km' : 'Temps sur semi'} placeholder={refDist === '10k' ? '55:30' : '2:02:00'} value={refTemps} onChange={(e) => setRefTemps(e.target.value)} aide={refDist === '10k' ? 'min:s' : 'h:min:s'} erreur={erreur('ref')} />}
          <div className="actions">
            <button type="button" className="principal" onClick={() => (ok1 ? aller(2) : setEssaye(true))}>Continuer</button>
            {onAnnuler && <button type="button" className="secondaire" onClick={onAnnuler}>Annuler</button>}
          </div>
        </>
      )}
      {etape === 2 && (
        <>
          <h1>Natation, vélo et disponibilités</h1>
          <fieldset><legend>Distance nagée sans t'arrêter</legend>
            <Choix nom="Distance nagée" colonnes={2} options={[{ v: 25, l: '25 m' }, { v: 100, l: '100 m' }, { v: 500, l: '500 m' }, { v: 1000, l: '1 000 m ou plus' }]} valeur={continu} onChange={(v) => setContinu(v as NiveauNatation)} />
          </fieldset>
          <fieldset><legend>Accès à une piscine</legend>
            <Choix nom="Accès à une piscine" colonnes={2} options={[{ v: 'oui', l: 'Oui' }, { v: 'non', l: 'Non' }]} valeur={piscine ? 'oui' : 'non'} onChange={(v) => setPiscine(v === 'oui')} />
          </fieldset>
          {piscine && <fieldset><legend>Natation avant Rome</legend>
            <Choix nom="Natation avant Rome" colonnes={2} options={[{ v: 'janvier', l: 'De temps en temps', aide: 'une semaine sur deux' }, { v: 'mars', l: 'Aucune', aide: 'elle commence après Rome' }]} valeur={desJanvier ? 'janvier' : 'mars'} onChange={(v) => setDesJanvier(v === 'janvier')} />
          </fieldset>}
          <div className="deux">
            <Champ label="Allure en natation" placeholder={formatAllure(nageEstimee)} value={nage} onChange={(e) => setNage(e.target.value)} aide={`min:s aux 100 m. Vide : ${formatAllure(nageEstimee)} estimé.`} erreur={erreur2('nage')} />
            <Champ label="Vitesse à vélo" placeholder={String(VITESSE_VELO)} inputMode="decimal" value={vitesse} onChange={(e) => setVitesse(e.target.value)} aide={`km/h, sortie tranquille. Vide : ${VITESSE_VELO}.`} erreur={erreur2('vitesse')} />
          </div>
          <fieldset><legend>À vélo, tu es à l'aise pendant</legend>
            <Choix nom="Aisance à vélo" colonnes={4} options={[{ v: 0, l: '< 1 h' }, { v: 1, l: '1 h' }, { v: 2, l: '2 h' }, { v: 3, l: '3 h +' }]} valeur={heures} onChange={setHeures} />
          </fieldset>
          <fieldset><legend>Matériel vélo</legend>
            <Choix nom="Matériel vélo" colonnes={3} options={[{ v: 'route', l: 'Route' }, { v: 'home_trainer', l: 'Home trainer' }, { v: 'aucun', l: 'Aucun' }]} valeur={materiel} onChange={(v) => setMateriel(v as MaterielVelo)} />
          </fieldset>
          <fieldset><legend>Jours où tu ne peux jamais t'entraîner</legend>
            <div className="jours">{JOURS_COURTS.map((j, i) => (
              <button key={j} type="button" aria-pressed={indispo.includes(i)} onClick={() => setIndispo(indispo.includes(i) ? indispo.filter((x) => x !== i) : [...indispo, i])}>{j.replace('.', '')}</button>
            ))}</div>
            {7 - indispo.length < 4 && <small className="erreur">Il reste {7 - indispo.length} jour{7 - indispo.length > 1 ? 's' : ''} : certaines séances ne rentreront pas.</small>}
          </fieldset>
          <fieldset><legend>Créneau préféré</legend>
            <Choix nom="Créneau préféré" colonnes={3} options={[{ v: 'matin', l: 'Matin' }, { v: 'midi', l: 'Midi' }, { v: 'soir', l: 'Soir' }]} valeur={creneau} onChange={(v) => setCreneau(v as Creneau)} />
          </fieldset>
          <div className="actions">
            <button type="button" className="principal" disabled={indispo.length > 5} onClick={() => (Object.values(erreurs2).some(Boolean) ? setEssaye(true) : aller(3))}>Tester mon objectif</button>
            <button type="button" className="secondaire" onClick={() => aller(1)}>Retour</button>
          </div>
        </>
      )}
      {etape === 3 && <Verdict p={construit()} choix={choix} setChoix={setChoix} onRetour={() => aller(2)} onTermine={onTermine} />}
    </main>
  );
}

function Verdict({ p, choix, setChoix, onRetour, onTermine }: { p: Profil; choix: number | null; setChoix: (n: number) => void; onRetour: () => void; onTermine: (p: Profil, o: number) => void }) {
  const f = testerFaisabilite(p);
  const cible = formatDuree(CONFIG.marathon.objectifMin);
  const titres = { atteignable: `${cible} est à ta portée`, ambitieux: `${cible} est ambitieux`, hors_portee: `${cible} est trop rapide pour l'instant` };
  const valeur = f.options.some((o) => o.minutes === choix) ? choix! : f.options.find((o) => o.recommande)!.minutes;
  const alertes = alertesHalf(p);
  return (
    <>
      <h1>{titres[f.verdict]}</h1>
      {f.explications.map((x) => <p key={x}>{x}</p>)}
      <fieldset><legend>Ton objectif au {CONFIG.marathon.nom}, le {formatDate(CONFIG.marathon.date)}</legend>
        <Choix nom="Objectif marathon" options={f.options.map((o) => ({ v: o.minutes, l: o.libelle, ...(o.recommande ? { aide: 'conseillé' } : {}) }))} valeur={valeur} onChange={setChoix} />
      </fieldset>
      <p className="note">C'est toi qui choisis. Tu pourras changer d'objectif à tout moment dans Outils.</p>
      {alertes.length > 0 && <section className="carte"><h2>Pour le half en juin</h2><ul>{alertes.map((a) => <li key={a}>{a}</li>)}</ul></section>}
      <section className="carte medical"><h2>Avant de commencer</h2>
        <p>Consulte un médecin avant de reprendre ou d'augmenter l'entraînement. Vérifie aussi la licence et le certificat demandés par chaque organisateur.</p></section>
      <div className="actions">
        <button type="button" className="principal" onClick={() => onTermine(p, valeur)}>Créer mon plan</button>
        <button type="button" className="secondaire" onClick={onRetour}>Retour</button>
      </div>
    </>
  );
}
