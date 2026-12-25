import { type ReactNode, useEffect, useState } from 'react';
import { CONFIG } from '../config';
import { type ActionHistorique, ETAT_INITIAL, accepterOubliees, enregistrerProfil, lireSauvegarde } from '../etat';
import { allureMarathon, allureNage, alluresDuPlan, formatAllure, formatVitesse, passagesHalf, passagesMarathon, vitessesVelo } from '../moteur/allures';
import { allureClaire, chronoClair, tempsClair } from '../moteur/clair';
import { formatDate, formatDateLongue } from '../moteur/dates';
import { Explique } from './Explique';
import { BoutonConfirme, Compteur, Retour, duree, majuscule } from './composants';
import { empilerRetour, useApp } from './contexte';
import { type NomPicto, Picto, Visage } from './dessins';
import { ChoixObjectif, ChoixTaille, TAILLES } from './Onboarding';
import { QUESTIONS, type Reponses, depuisProfil, versProfil } from './Questions';
import { Rappels } from './Rappels';

type Page = 'explique' | 'allures' | 'marathon' | 'half' | 'manger' | 'sante' | 'rappels' | 'taille' | 'profil' | 'aide' | 'choix' | 'donnees';
const RUBRIQUES: { nom: string; pages: { id: Page; nom: string; picto: NomPicto }[] }[] = [
  { nom: 'Pour courir', pages: [
    { id: 'explique', nom: 'Mon programme expliqué', picto: 'chemin' },
    { id: 'allures', nom: 'Mes vitesses', picto: 'chrono' }, { id: 'marathon', nom: 'Le jour du marathon', picto: 'drapeau' }, { id: 'half', nom: 'Le jour du triathlon', picto: 'vague' },
    { id: 'manger', nom: 'Boire et manger', picto: 'gourde' }, { id: 'sante', nom: 'Santé et inscriptions', picto: 'coeur' }] },
  { nom: 'Réglages', pages: [{ id: 'profil', nom: 'Mon but et mon profil', picto: 'profil' }, { id: 'rappels', nom: 'Rappels', picto: 'cloche' }, { id: 'taille', nom: 'Taille du texte', picto: 'texte' }] },
  { nom: 'Aide', pages: [{ id: 'aide', nom: 'Comment ça marche', picto: 'aide' }, { id: 'choix', nom: 'Mes choix passés', picto: 'liste' }, { id: 'donnees', nom: 'Sauvegarde', picto: 'disquette' }] },
];
const TITRES = Object.fromEntries(RUBRIQUES.flatMap((r) => r.pages.map((p) => [p.id, p.nom]))) as Record<Page, string>;

export function Menu({ onIntro, explique }: { onIntro: () => void; explique: boolean }) {
  const [page, setPage] = useState<Page | null>(explique ? 'explique' : null);
  const [question, setQuestion] = useState<string | null>(null);
  useEffect(() => (page ? empilerRetour(() => setPage(null)) : undefined), [page]);
  useEffect(() => (question ? empilerRetour(() => setQuestion(null)) : undefined), [question]);
  useEffect(() => { window.scrollTo(0, 0); }, [page, question]);

  if (question) return <ModifierReponse id={question} onFermer={() => setQuestion(null)} />;
  if (!page) {
    return (
      <>
        <header className="titre-page"><h1>Menu</h1></header>
        {RUBRIQUES.map((r) => (
          <section key={r.nom} className="rubrique"><h2>{r.nom}</h2>
            <div className="carte liste">
              {r.pages.map((p) => <LigneMenu key={p.id} nom={p.nom} picto={p.picto} onClick={() => setPage(p.id)} />)}
              {r.nom === 'Aide' && <LigneMenu nom="Revoir le film du début" picto="tulipe" onClick={onIntro} />}
            </div>
          </section>
        ))}
      </>
    );
  }
  const pages: Record<Page, () => ReactNode> = {
    explique: () => <Explique />, allures: () => <Vitesses onQuestion={setQuestion} />, marathon: () => <Marathon onQuestion={setQuestion} />, half: () => <Half />, manger: Manger, sante: Sante, rappels: () => <Rappels />,
    taille: () => <Taille />, profil: () => <MonProfil onQuestion={setQuestion} />, aide: Aide, choix: () => <Historique />, donnees: () => <Donnees />,
  };
  return (
    <>
      <Retour onClick={() => setPage(null)} />
      <header className="titre-page"><h1>{TITRES[page]}</h1></header>
      {pages[page]()}
    </>
  );
}

function LigneMenu({ nom, detail, picto, onClick }: { nom: string; detail?: string; picto?: NomPicto; onClick: () => void }) {
  return (
    <button type="button" className="ligne" onClick={onClick}>
      {picto && <span className="rond"><Picto nom={picto} /></span>}
      <span className="ligne-corps">{detail ? <><small>{nom}</small><b>{detail}</b></> : <b>{nom}</b>}</span>
      <Picto nom="droite" taille={22} />
    </button>
  );
}

function Vitesses({ onQuestion }: { onQuestion: (id: string) => void }) {
  const { profil, etat } = useApp();
  const a = alluresDuPlan(etat.objectifMin);
  const v = vitessesVelo(profil);
  const nage = allureNage(profil);
  const course: [string, string, number][] = [
    ['Doucement', 'Pour souffler entre deux efforts', a.recup], ['Tranquille', 'La plupart de tes sorties : tu peux parler', a.facile],
    ['Rythme du marathon', `Pour finir Rome en ${duree(etat.objectifMin)}`, a.marathon], ['Bon rythme', 'Tu ne dis plus que quelques mots', a.semi], ['Vite', 'Les accélérations courtes', a.vite],
  ];
  const ligne = (nom: string, aide: string, valeur: string) => <li key={nom}><span><b>{nom}</b><small>{aide}</small></span><em>{valeur}</em></li>;
  return (
    <>
      <p>Tu n'as rien à retenir : la bonne vitesse est toujours écrite dans ta séance. Elles sont calculées pour ton but, {duree(etat.objectifMin)} à Rome.</p>
      <section className="carte"><h2><span className="rond sport-course"><Picto nom="course" /></span>À pied, pour 1 km</h2>
        <ul className="valeurs">{course.map(([nom, aide, x]) => ligne(nom, aide, tempsClair(formatAllure(x))))}</ul>
      </section>
      <section className="carte"><h2><span className="rond sport-natation"><Picto nom="natation" /></span>Dans l'eau, pour 100 m</h2>
        <ul className="valeurs">{ligne('Tranquille', 'Échauffement et fin de séance', tempsClair(formatAllure(nage + 15)))}{ligne('Normal', 'Sans t\'arrêter', tempsClair(formatAllure(nage)))}{ligne('Un peu plus vite', 'Les petites distances', tempsClair(formatAllure(nage - 5)))}</ul>
        <button type="button" className="secondaire" onClick={() => onQuestion('nage')}>Changer cette vitesse</button>
      </section>
      <section className="carte"><h2><span className="rond sport-velo"><Picto nom="velo" /></span>À vélo</h2>
        <ul className="valeurs">{ligne('Tranquille', 'Les petites sorties', formatVitesse(v.facile))}{ligne('Longue sortie', 'Le samedi ou le dimanche', formatVitesse(v.endurance))}{ligne('Jour du triathlon', 'Sans forcer', formatVitesse(v.half))}{ligne('Plus fort', 'Quelques minutes à la fois', formatVitesse(v.soutenue))}</ul>
        <button type="button" className="secondaire" onClick={() => onQuestion('vitesse')}>Changer cette vitesse</button>
      </section>
    </>
  );
}

function Marathon({ onQuestion }: { onQuestion: (id: string) => void }) {
  const { etat } = useApp();
  return (
    <>
      <p>{majuscule(formatDateLongue(CONFIG.marathon.date))}, à Rome. 42 km. Ton but : <b>{duree(etat.objectifMin)}</b>.</p>
      <p className="bulle"><span>Cours chaque kilomètre en <b>{tempsClair(formatAllure(allureMarathon(etat.objectifMin)))}</b>, du début à la fin.</span></p>
      <section className="carte"><h2>Ton temps à chaque étape</h2>
        <ul className="valeurs">{passagesMarathon(etat.objectifMin).map((p) => <li key={p.nom}><b>{p.nom === 'Semi' ? 'La moitié' : p.nom}</b><em>{chronoClair(p.secondes, true)}</em></li>)}</ul>
      </section>
      <p className="bulle"><span><b>Pars doucement.</b> Si tu as une minute de retard au 5e kilomètre, c'est parfait.</span></p>
      <button type="button" className="secondaire" onClick={() => onQuestion('objectif')}>Changer mon but</button>
    </>
  );
}

function Half() {
  const { profil, etat } = useApp();
  const etapes = passagesHalf(profil, etat.objectifMin);
  const noms: Record<string, [string, NomPicto, string]> = { Natation: ['Nager 1 900 m', 'natation', 'natation'], Vélo: ['Rouler 90 km', 'velo', 'velo'], Course: ['Courir 21 km', 'course', 'course'] };
  return (
    <>
      <p>{majuscule(formatDateLongue(CONFIG.half.date))}, au lac du Der. Le but : finir sans forcer, en {duree(etapes.at(-1)!.cumul)} environ.</p>
      <ol className="carte temps">{etapes.map((e, i) => {
        const n = noms[e.nom];
        return n ? (
          <li key={e.cumul}><span className={`rond sport-${n[2]}`}><Picto nom={n[1]} /></span><p><b>{n[0]}</b><small>{duree(e.minutes)}, à {allureClaire(e.allure)}</small><small>Fini après {duree(e.cumul)}{e.limite !== null && <>. Maximum autorisé : {duree(e.limite)}</>}</small></p></li>
        ) : <li key={e.cumul}><span className="rond sport-repos"><Picto nom="chrono" /></span><p><b>{i === 1 ? 'Se changer pour le vélo' : 'Se changer pour courir'}</b><small>{duree(e.minutes)}</small></p></li>;
      })}</ol>
      <p className="note">Ces temps sont estimés avec tes vitesses. Les maximums sont ceux de l'organisateur, comptés depuis le départ.</p>
    </>
  );
}

const Manger = () => (
  <>
    <section className="carte"><h2>Tous les jours</h2><p>Bois quand tu as soif. Pour une sortie de moins d'une heure, l'eau suffit, et tu peux souvent attendre d'être rentré.</p></section>
    <section className="carte"><h2>Les longues sorties</h2><p>À partir de 1 h 15, emporte à boire et de quoi manger. Prends-en un peu, souvent. Essaie à l'entraînement ce que tu prendras le jour de la course.</p></section>
    <section className="carte"><h2>Le jour du marathon</h2><p>Rien de nouveau ce jour-là. Prends ton petit déjeuner habituel, environ 3 h avant le départ.</p><p>Mange un peu dès le début, sans attendre d'avoir faim. Bois quelques gorgées à chaque ravitaillement, sans te forcer.</p></section>
    <section className="carte"><h2>Le jour du triathlon</h2><p>C'est sur le vélo que tu manges et bois le mieux. Chaque heure : 60 g de sucres (2 à 3 gels ou barres) et un bidon de 500 à 750 ml. Essaie-le dès les longues sorties.</p><p>Ravitaillements annoncés : kilomètres 10, 42 et 73 à vélo, puis 6 points à pied.</p></section>
    <p className="note">Ce sont des conseils généraux. Si tu as une maladie ou un traitement, demande à ton médecin.</p>
  </>
);
const Sante = () => (
  <>
    <section className="carte"><h2>Avant de commencer</h2><p>Va voir ton médecin avant de reprendre ou d'augmenter l'entraînement.</p></section>
    <section className="carte urgence"><h2>Arrête-toi tout de suite si</h2><ul><li>tu as mal dans la poitrine</li><li>tu as un malaise ou la tête qui tourne</li><li>tu es essoufflé de façon anormale</li></ul><p><b>Appelle le 15 ou le 112.</b></p></section>
    <section className="carte"><h2>Tes inscriptions</h2><p>Le triathlon s'appelle « {CONFIG.half.officiel} ».</p><p>Demande à chaque organisateur quels papiers il faut : licence, certificat médical ou autre. Les règles changent selon le pays et l'année.</p></section>
    <section className="carte"><h2>La combinaison au lac</h2><p>Elle est obligatoire si l'eau est à moins de 16 °C, et interdite si l'eau est chaude. Le site donne deux chiffres, 23 et 24,5 °C : vérifie la semaine de la course.</p></section>
  </>
);

function Taille() {
  const { etat, agir } = useApp();
  return <><p>Le texte de toute l'app change tout de suite.</p><ChoixTaille taille={etat.taille} onTaille={(taille) => agir((e) => ({ ...e, taille }))} /></>;
}

function MonProfil({ onQuestion }: { onQuestion: (id: string) => void }) {
  const { etat, profil } = useApp();
  const r = depuisProfil(profil);
  return (
    <>
      <p>Appuie sur une ligne pour la changer. Les semaines que tu as déjà acceptées ne bougent pas.</p>
      <div className="carte liste">
        <LigneMenu nom="Temps voulu à Rome" detail={duree(etat.objectifMin)} onClick={() => onQuestion('objectif')} />
        <LigneMenu nom="Séances avant Rome" detail={`${etat.seances.A} par semaine`} onClick={() => onQuestion('seancesA')} />
        <LigneMenu nom="Séances avant le triathlon" detail={`${etat.seances.C} par semaine`} onClick={() => onQuestion('seancesC')} />
        {QUESTIONS.map((q) => <LigneMenu key={q.id} nom={q.nom} detail={q.resume(r)} onClick={() => onQuestion(q.id)} />)}
      </div>
      <p className="note">Texte : {TAILLES[etat.taille - 1]!.l.toLowerCase()}. Il se change dans Menu, puis Taille du texte.</p>
    </>
  );
}

function ModifierReponse({ id, onFermer }: { id: string; onFermer: () => void }) {
  const { etat, profil, agir, aujourdhui, annoncer } = useApp();
  const [r, setR] = useState<Reponses>(() => depuisProfil(profil));
  const [objectif, setObjectif] = useState(etat.objectifMin);
  const [seances, setSeances] = useState(etat.seances);
  const [refus, setRefus] = useState(false);
  const q = QUESTIONS.find((x) => x.id === id);
  const phase = id === 'seancesA' ? 'A' : 'C';
  const enregistrer = () => {
    if (q?.pret && !q.pret(r)) { setRefus(true); return; }
    agir((e) => ({ ...enregistrerProfil(e, versProfil(r), objectif, aujourdhui), seances }));
    annoncer('C\'est enregistré. Les prochaines semaines en tiennent compte.');
    onFermer();
  };
  return (
    <>
      <Retour onClick={onFermer} texte="Retour sans changer" />
      <header className="titre-page"><h1>{q ? q.titre : id === 'objectif' ? 'En combien de temps veux-tu courir Rome ?' : 'Combien de séances par semaine ?'}</h1></header>
      {q ? <>{q.aide && <p>{q.aide}</p>}{q.champ(r, (x) => { setRefus(false); setR((v) => ({ ...v, ...x })); })}</>
        : id === 'objectif' ? <ChoixObjectif valeur={objectif} onChange={setObjectif} />
          : <Compteur nom="Séances par semaine" valeur={seances[phase]} min={3} max={phase === 'A' ? 5 : 6} pas={1} afficher={(v) => `${v} séances`} onChange={(v) => setSeances({ ...seances, [phase]: v })} />}
      {refus && <p className="alerte" role="alert">Garde au moins trois jours pour t'entraîner.</p>}
      <button type="button" className="principal" onClick={enregistrer}><Picto nom="coche" />Enregistrer</button>
    </>
  );
}

const Aide = () => (
  <ol className="aide">
    <li className="carte"><h2>Chaque semaine, je te propose un programme</h2><p>S'il te convient, appuie sur « Oui, ça me va ». Sinon, dis que c'est trop, ou change un jour.</p></li>
    <li className="carte"><h2>Le jour d'une séance, ouvre l'app</h2><p>L'écran « Aujourd'hui » te dit quoi faire, combien de temps, et à quelle vitesse.</p></li>
    <li className="carte"><h2>Après la séance, appuie sur « C'est fait »</h2><p>Choisis le visage qui te ressemble. C'est tout !</p><div className="rang" aria-hidden="true">{([1, 2, 3, 4, 5] as const).map((n) => <Visage key={n} n={n} />)}</div></li>
    <li className="carte"><h2>Tu n'as pas pu y aller ?</h2><p>Appuie sur « Pas possible aujourd'hui ». Tu choisis un autre jour, ou tu laisses tomber. La suite s'adapte toute seule.</p></li>
    <li className="carte"><h2>Tu es perdu dans l'app ?</h2><p>Appuie sur « Aujourd'hui », en bas à gauche. Tu reviens toujours au bon endroit.</p></li>
  </ol>
);

const ACTIONS: Record<ActionHistorique, string> = { validee: 'acceptée', refusee: 'allégée', modifiee: 'changée', rouverte: 'à revoir', acceptee: 'gardée sans réponse', objectif: 'But', allure: 'Vitesse' };
function Historique() {
  const { etat } = useApp();
  const [tout, setTout] = useState(false);
  const h = [...etat.historique].reverse();
  if (h.length === 0) return <p>Tes choix apparaîtront ici.</p>;
  return (
    <>
      <ul className="carte valeurs">{(tout ? h : h.slice(0, 12)).map((x, i) => (
        <li key={h.length - i}><span><small>{formatDate(x.date)}</small><b>{x.semaine === null ? ACTIONS[x.action] : `Semaine ${x.semaine} ${ACTIONS[x.action]}`}</b><small>{x.detail}</small></span></li>
      ))}</ul>
      {h.length > 12 && !tout && <button type="button" className="secondaire" onClick={() => setTout(true)}>Tout voir</button>}
    </>
  );
}

function Donnees() {
  const { etat, agir, annoncer, aujourdhui } = useApp();
  const [texte, setTexte] = useState('');
  const [copie, setCopie] = useState<string | null>(null);
  const lue = texte.trim() ? lireSauvegarde(texte.trim()) : null;
  const copier = async () => {
    const t = JSON.stringify(etat);
    setCopie(t);
    try { await navigator.clipboard.writeText(t); annoncer('C\'est copié. Colle-le dans un message à toi-même.'); }
    catch { annoncer('Copie impossible : sélectionne le texte et copie-le.'); }
  };
  return (
    <>
      <section className="carte"><p>Tout est rangé dans ce téléphone, et rien n'est envoyé sur internet. Si tu enlèves l'app, tout s'efface.</p><p><b>Avant de changer de téléphone</b>, copie ta sauvegarde et envoie-la-toi par message.</p>
        <button type="button" className="secondaire" onClick={() => void copier()}>Copier ma sauvegarde</button>
        {copie && <textarea readOnly rows={3} value={copie} aria-label="Sauvegarde" onFocus={(e) => e.target.select()} />}
      </section>
      <details className="carte"><summary>Remettre une sauvegarde</summary>
        <div className="champ-texte"><label htmlFor="restaurer">Colle ta sauvegarde ici</label><textarea id="restaurer" rows={3} value={texte} onChange={(e) => setTexte(e.target.value)} /></div>
        {texte.trim() && !lue && <p className="alerte">Ce texte n'est pas une sauvegarde complète. Copie-la en entier.</p>}
        {lue && <><p>Sauvegarde trouvée : {Object.keys(lue.verrouillees).length} semaines et {Object.keys(lue.suivi).length} séances notées.</p>
          <BoutonConfirme confirmation="Appuie encore pour remplacer" onConfirme={() => { agir(() => accepterOubliees(lue, aujourdhui)); setTexte(''); annoncer('Ta sauvegarde est remise.'); }}>Remettre cette sauvegarde</BoutonConfirme></>}
      </details>
      <details className="carte"><summary>Tout effacer</summary>
        <p>Efface ton profil, ton programme et tes séances. On ne peut pas revenir en arrière.</p>
        <BoutonConfirme confirmation="Appuie encore pour tout effacer" onConfirme={() => agir((e) => ({ ...ETAT_INITIAL, introVue: true, taille: e.taille }))}>Tout effacer</BoutonConfirme>
      </details>
      <p className="note">{formatDate(aujourdhui)}, version {__VERSION__}</p>
    </>
  );
}
