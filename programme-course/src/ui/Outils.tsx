import { useState } from 'react';
import { CONFIG, NOM_APP } from '../config';
import { ETAT_INITIAL, accepterOubliees, annulerCorrection, enregistrerProfil, lireSauvegarde } from '../etat';
import { allureMarathon, allureNage, alluresDuPlan, formatAllure, formatChrono, formatDuree, formatVitesse, lireChrono, passagesHalf, passagesMarathon, vitessesVelo } from '../moteur/allures';
import { formatDate } from '../moteur/dates';
import { testerFaisabilite } from '../moteur/faisabilite';
import { BoutonConfirme, Champ, Choix } from './composants';
import { useApp } from './contexte';
import { Rappels } from './Rappels';

function Allures() {
  const { profil, agir, etat, aujourdhui, annoncer } = useApp();
  const [dist, setDist] = useState<'10k' | 'semi'>(profil.reference?.distance ?? '10k');
  const [temps, setTemps] = useState(profil.reference ? formatChrono(profil.reference.secondes) : '');
  const s = lireChrono(temps);
  const [min, max] = dist === '10k' ? [25 * 60, 120 * 60] : [58 * 60, 240 * 60];
  const valide = s !== null && s >= min && s <= max;
  const nouveau = valide && (profil.reference?.secondes !== s || profil.reference.distance !== dist);
  // Un nouveau temps remplace la correction tirée des séances.
  const a = alluresDuPlan(nouveau ? { reference: { distance: dist, secondes: s }, allureHabituelle: profil.allureHabituelle } : profil, etat.objectifMin);
  const ecart = Math.round((1 - (profil.coefAllure ?? 1)) * 100);
  const v = vitessesVelo(profil);
  const nage = allureNage(profil);
  const course: [string, string, number][] = [
    ['Récupération', 'Entre les répétitions, reprise après Rome', a.recup],
    ['Facile', 'Footings, sorties longues', a.facile],
    ['Marathon', `Pour ${formatDuree(etat.objectifMin)} à Rome`, a.marathon],
    ['Semi', 'Blocs de 6 à 10 min', a.semi],
    ['Vite', 'Fractionné court', a.vite],
  ];
  return (
    <section className="carte"><h2>Tes allures</h2>
      <Choix nom="Distance" colonnes={2} options={[{ v: '10k', l: '10 km' }, { v: 'semi', l: 'Semi' }]} valeur={dist} onChange={(v) => setDist(v as '10k' | 'semi')} />
      <Champ label="Ton temps" value={temps} onChange={(e) => setTemps(e.target.value)} placeholder={dist === '10k' ? '55:30' : '2:02:00'} aide={dist === '10k' ? 'min:s' : 'h:min:s'}
        erreur={temps && !valide ? `Écris un temps plausible, par exemple ${dist === '10k' ? '55:30' : '2:02:00'}.` : null} />
      {!valide && <p className="note">Sans temps valide, ces allures viennent de ton profil.</p>}
      <h3>À pied</h3>
      <ul className="zones">{course.map(([nom, usage, x], i) => (
        <li key={nom} className={`z${i + 1}`}><b>{i + 1}</b><span><b>{nom}</b><small>{usage}</small></span><em>{formatAllure(x)}/km</em></li>
      ))}</ul>
      {!nouveau && ecart !== 0 && (
        <p className="note">Corrigées de {Math.abs(ecart)} % ({ecart > 0 ? 'plus vite' : 'moins vite'}) d'après tes séances. <button type="button" className="discret" onClick={() => { agir((e) => annulerCorrection(e, aujourdhui)); annoncer('Allures de ton profil rétablies.'); }}>Revenir aux allures du profil</button></p>
      )}
      <h3>Natation et vélo</h3>
      <table><tbody>
        <tr><th>Nage facile</th><td>{formatAllure(nage + 15)}/100 m</td></tr>
        <tr><th>Nage continue</th><td>{formatAllure(nage)}/100 m</td></tr>
        <tr><th>Nage en séries</th><td>{formatAllure(nage - 5)}/100 m</td></tr>
        <tr><th>Vélo facile</th><td>{formatVitesse(v.facile)}</td></tr>
        <tr><th>Vélo, sortie longue</th><td>{formatVitesse(v.endurance)}</td></tr>
        <tr><th>Vélo, allure du half</th><td>{formatVitesse(v.half)}</td></tr>
        <tr><th>Vélo, blocs soutenus</th><td>{formatVitesse(v.soutenue)}</td></tr>
      </tbody></table>
      {(!profil.natation.allure100 || !profil.velo.vitesse) && <small>Natation et vélo sont estimés. Indique tes vraies allures dans « Modifier mon profil », plus bas.</small>}
      {nouveau && <button type="button" className="principal" onClick={() => {
        agir((e) => enregistrerProfil(e, { ...profil, reference: { distance: dist, secondes: s } }, etat.objectifMin, aujourdhui));
        annoncer('Référence mise à jour, les prochaines séances en tiennent compte.');
      }}>Utiliser ce temps pour mon plan</button>}
    </section>
  );
}

function Passages() {
  const { etat, profil, agir, aujourdhui, annoncer } = useApp();
  const f = testerFaisabilite(profil);
  const options = [...new Set([...f.options.map((o) => o.minutes), etat.objectifMin])].sort((a, b) => a - b);
  const [cible, setCible] = useState(etat.objectifMin);
  return (
    <section className="carte"><h2>Passages au marathon</h2>
      <Choix nom="Objectif" colonnes={options.length > 3 ? 2 : 3} options={options.map((m) => ({ v: m, l: formatDuree(m), ...(m === etat.objectifMin ? { aide: 'ton objectif' } : {}) }))} valeur={cible} onChange={setCible} />
      <table><tbody>
        <tr><th>Allure</th><td>{formatAllure(allureMarathon(cible))}/km</td></tr>
        {passagesMarathon(cible).map((p) => <tr key={p.nom}><th>{p.nom}</th><td>{formatChrono(p.secondes)}</td></tr>)}
      </tbody></table>
      <small>À allure régulière. Perdre 30 secondes à 1 minute sur les 5 premiers km est une bonne chose.</small>
      {cible !== etat.objectifMin && <button type="button" className="principal" onClick={() => {
        agir((e) => enregistrerProfil(e, profil, cible, aujourdhui)); annoncer(`Nouvel objectif : ${formatDuree(cible)}.`);
      }}>Viser {formatDuree(cible)}</button>}
    </section>
  );
}

function PassagesHalf() {
  const { profil } = useApp();
  return (
    <section className="carte"><h2>Tes temps à Openlakes</h2>
      <table className="half"><thead><tr><th>Étape</th><th>Allure</th><th>Temps</th><th>Total</th></tr></thead><tbody>
        {passagesHalf(profil).map((e) => <tr key={e.cumul}><th>{e.nom}</th><td>{e.allure}</td><td>{formatDuree(e.minutes)}</td><td>{formatDuree(e.cumul)}{e.limite !== null && <small>limite {formatDuree(e.limite)}</small>}</td></tr>)}
      </tbody></table>
      <small>Estimation pour terminer sans forcer. Les limites sont celles annoncées par l'organisateur, depuis le départ.</small>
    </section>
  );
}

function Donnees() {
  const { etat, agir, annoncer, aujourdhui } = useApp();
  const [texte, setTexte] = useState('');
  const [export_, setExport] = useState<string | null>(null);
  const lue = texte.trim() ? lireSauvegarde(texte.trim()) : null;
  const copier = async () => {
    const t = JSON.stringify(etat);
    setExport(t);
    try { await navigator.clipboard.writeText(t); annoncer('Sauvegarde copiée. Colle-la dans une note ou un message à toi-même.'); }
    catch { annoncer('Copie automatique impossible : sélectionne le texte et copie-le.'); }
  };
  return (
    <section className="carte"><h2>Tes données</h2>
      <p>Tout reste sur ce téléphone. Désinstaller l'app efface tout : fais une sauvegarde avant.</p>
      <button type="button" className="secondaire" onClick={() => void copier()}>Copier ma sauvegarde</button>
      {export_ && <textarea readOnly rows={3} value={export_} aria-label="Sauvegarde" onFocus={(e) => e.target.select()} />}
      <details><summary>Restaurer une sauvegarde</summary>
        <div className="champ"><label htmlFor="restaurer">Colle ta sauvegarde</label><textarea id="restaurer" rows={3} value={texte} onChange={(e) => setTexte(e.target.value)} />
          {texte.trim() && !lue && <small className="erreur">Ce texte n'est pas une sauvegarde complète. Copie-la en entier.</small>}
          {lue && <small>Sauvegarde valide : {Object.keys(lue.verrouillees).length} semaines validées, {Object.keys(lue.suivi).length} séances notées.</small>}</div>
        {lue && <BoutonConfirme confirmation="Confirmer : remplacer mes données" onConfirme={() => { agir(() => accepterOubliees(lue, aujourdhui)); setTexte(''); annoncer('Sauvegarde restaurée.'); }}>Restaurer</BoutonConfirme>}
      </details>
      <details><summary>Tout effacer</summary>
        <p>Efface le profil, le plan et le suivi. Impossible à annuler.</p>
        <BoutonConfirme confirmation="Confirmer : tout effacer" onConfirme={() => agir(() => ({ ...ETAT_INITIAL, introVue: true }))}>Tout effacer</BoutonConfirme>
      </details>
      <small>{formatDate(aujourdhui)}, version {__VERSION__}</small>
    </section>
  );
}

export function Outils({ onProfil, onIntro }: { onProfil: () => void; onIntro: () => void }) {
  const { etat, agir } = useApp();
  return (
    <>
      <header className="entete"><h1>Outils</h1></header>
      <Allures />
      <Passages />
      <PassagesHalf />
      <section className="carte"><h2>Boire et manger</h2>
        <details><summary>Au quotidien</summary><p>Bois à ta soif tout au long de la journée. Sur une sortie de moins d'une heure, l'eau suffit et peut souvent attendre le retour.</p></details>
        <details><summary>Sorties longues</summary><p>Au-delà de 1h15 environ, emporte à boire et de quoi manger, par petites prises régulières. Teste à l'entraînement les produits que tu utiliseras en course.</p></details>
        <details><summary>Marathon</summary><p>Rien de nouveau le jour J. Petit déjeuner connu environ 3 h avant. Commence à t'alimenter tôt, avant d'en avoir besoin, et bois quelques gorgées à chaque ravitaillement sans te forcer.</p></details>
        <details><summary>Half</summary><p>Le vélo est le meilleur moment pour manger et boire : vise 60 g de glucides et 500 à 750 ml par heure, à tester dès les sorties longues. Ravitaillements annoncés : km 10, 42 et 73 à vélo, puis 6 points à pied.</p></details>
        <small>Conseils généraux. Pour un besoin particulier, une maladie ou un traitement, demande à un professionnel de santé.</small>
      </section>
      <section className="carte medical"><h2>Santé et inscription</h2>
        <p>Consulte un médecin avant de reprendre ou d'augmenter l'entraînement.</p>
        <p>Vérifie auprès de chaque organisateur la licence et le certificat exigés, pour {CONFIG.marathon.nom} et pour {CONFIG.half.nom}. Les règles diffèrent selon le pays et changent d'une année à l'autre.</p>
        <p>Openlakes : combinaison obligatoire sous 16 °C, interdite quand l'eau est chaude. Le site donne deux seuils, 23 et 24,5 °C : vérifie la semaine de la course.</p>
      </section>
      <Rappels />
      <section className="carte"><h2>Réglages</h2>
        <fieldset><legend>Séances par semaine avant Rome</legend>
          <Choix nom="Séances avant Rome" colonnes={3} options={[3, 4, 5].map((v) => ({ v, l: String(v) }))} valeur={etat.seances.A} onChange={(v) => agir((e) => ({ ...e, seances: { ...e.seances, A: v } }))} /></fieldset>
        <fieldset><legend>Séances par semaine avant le half</legend>
          <Choix nom="Séances avant le half" colonnes={4} options={[3, 4, 5, 6].map((v) => ({ v, l: String(v) }))} valeur={etat.seances.C} onChange={(v) => agir((e) => ({ ...e, seances: { ...e.seances, C: v } }))} /></fieldset>
        <small>S'applique aux semaines pas encore validées.</small>
        <button type="button" className="secondaire" onClick={onProfil}>Modifier mon profil</button>
        <button type="button" className="secondaire" onClick={onIntro}>Revoir l'intro</button>
      </section>
      <Donnees />
      <p className="note">{NOM_APP}</p>
    </>
  );
}
