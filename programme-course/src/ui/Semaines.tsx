import { useMemo, useState } from 'react';
import { ajustementDe, contexteDe, modifier, refuser, retablir, rouvrir, valider } from '../etat';
import { formatDuree } from '../moteur/allures';
import { SEMAINE_RECUP } from '../moteur/calendrier';
import { JOURS, JOURS_COURTS, formatDate, formatDateCourte } from '../moteur/dates';
import { MOTIFS, changerNombre, changerType, deplacer, remettreJour, retirerJour, retirerSeance, type Resultat, typesPossibles, versionsApresRefus } from '../moteur/decisions';
import { AJUSTEMENT_NEUTRE, alertesSemaine, genererPlan, projeter, resumeSemaine } from '../moteur/plan';
import { NOMS_TYPES, estJourJ } from '../moteur/seances';
import type { Ajustement, Motif, Phase, Seance, Semaine } from '../moteur/types';
import { FeuilleSeance } from './Aujourdhui';
import { Choix, Feuille, LigneSeance, nb } from './composants';
import { useApp } from './contexte';

const NOMS_PHASES: Record<Phase, string> = { A: 'Marathon de Rome', B: 'Récupération', C: 'Half au lac du Der' };
const NOMS_SEMAINES: Record<Semaine['type'], string> = { charge: 'Charge', allegee: 'Allégée', affutage: 'Affûtage', course: 'Course', recuperation: 'Récupération' };

export function ListeSemaines({ aValider }: { aValider: number | null }) {
  const { etat, plan, aujourdhui, ouvrirSemaine } = useApp();
  return (
    <>
      <header className="entete"><h1>Semaines</h1><p>Valide-les une par une. Les suivantes s'adaptent à ce que tu fais.</p></header>
      {(['A', 'B', 'C'] as Phase[]).map((phase) => (
        <section key={phase} className={`phase ${phase === 'A' ? 'rome' : 'der'}`}>
          <h2>{NOMS_PHASES[phase]}</h2>
          {plan.filter((s) => s.phase === phase).map((s) => {
            const verrou = etat.verrouillees[s.numero];
            const faites = s.seances.filter((x) => etat.suivi[x.id]?.statut === 'fait').length;
            const enCours = s.debut <= aujourdhui && aujourdhui <= s.fin;
            const statut = s.numero === aValider ? 'À valider' : verrou ? (s.debut <= aujourdhui ? `${faites}/${s.seances.length} faites` : 'Validée') : s.fin < aujourdhui ? 'Avant l\'app' : 'Aperçu';
            return (
              <button type="button" key={s.numero} className={`semaine ${enCours ? 'en-cours' : ''} ${verrou ? 'validee' : ''}`} onClick={() => ouvrirSemaine(s.numero)}>
                <b className="semaine-num">{s.numero}</b>
                <span className="semaine-corps">
                  <b>{NOMS_SEMAINES[s.type]}</b>
                  <small>{formatDateCourte(s.debut)} au {formatDateCourte(s.fin)}, {formatDuree(s.minutes)}{s.phase === 'A' ? `, ${nb(s.kmCourse)} km` : ''}</small>
                </span>
                <span className={`statut ${s.numero === aValider ? 'actif' : ''}`}>{statut}</span>
              </button>
            );
          })}
        </section>
      ))}
    </>
  );
}

export function DetailSemaine({ n, aValider, onRetour }: { n: number; aValider: number | null; onRetour: () => void }) {
  const { etat, profil, plan, aujourdhui, agir, annoncer } = useApp();
  const [mode, setMode] = useState<'lecture' | 'modif' | 'refus'>('lecture');
  const [seance, setSeance] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const s = plan[n - 1]!;
  const verrou = !!etat.verrouillees[n];
  const adj = ajustementDe(etat, n);
  const propose = n === aValider;
  const choisie = s.seances.find((x) => x.id === seance);
  const passee = s.fin < aujourdhui;
  const nbActuel = adj.nbSeances ?? (s.phase === 'A' ? etat.seances.A : etat.seances.C);
  const appliquer = (a: Ajustement, detail: string) => { setErreur(null); agir((e) => modifier(e, n, a, detail, aujourdhui)); };
  const tenter = (r: Resultat, detail: string): boolean => {
    if (!r.ok) { setErreur(r.raison); return false; }
    appliquer(r.ajustement, detail);
    return true;
  };
  const gelee = (x: Seance) => estJourJ(x.type) || (etat.conservees[n] ?? []).some((c) => c.id === x.id);

  return (
    <>
      <header className="entete">
        <button type="button" className="discret" onClick={onRetour}>Retour</button>
        <h1>Semaine {n}</h1>
        <p>Du {formatDate(s.debut)} au {formatDate(s.fin)}. {NOMS_SEMAINES[s.type]}, {resumeSemaine(s)}.</p>
      </header>

      {verrou && etat.verrouillees[n]!.auto && <p className="note">Tu n'avais pas répondu : la proposition a été gardée d'office.</p>}
      {s.messages.map((m) => <p key={m} className="note">{m}</p>)}

      {mode === 'modif' && (
        <section className="carte">
          {s.phase !== 'B' && (
            <fieldset><legend>Nombre de séances</legend>
              <Choix nom="Nombre de séances" colonnes={s.phase === 'C' ? 4 : 3} options={(s.phase === 'C' ? [3, 4, 5, 6] : [3, 4, 5]).map((v) => ({ v, l: String(v) }))} valeur={nbActuel} onChange={(v) => appliquer(changerNombre(adj, v), `${v} séances cette semaine`)} />
            </fieldset>
          )}
          <fieldset><legend>Jours à retirer cette semaine</legend>
            <div className="jours">{JOURS_COURTS.map((j, i) => {
              const bloque = adj.joursBloques.includes(i);
              return <button key={j} type="button" aria-pressed={bloque} disabled={profil.joursIndisponibles.includes(i)}
                onClick={() => appliquer(bloque ? remettreJour(adj, i) : retirerJour(adj, i), bloque ? `${JOURS[i]} remis` : `${JOURS[i]} retiré`)}>{j.replace('.', '')}</button>;
            })}</div>
          </fieldset>
          <p className="note">Touche une séance pour la déplacer, changer son type ou l'enlever.</p>
        </section>
      )}

      <section className="carte seances">
        {s.seances.map((x) => <LigneSeance key={x.id} s={x} suivi={etat.suivi[x.id]} aujourdhui={x.date === aujourdhui} onClick={() => { setErreur(null); setSeance(x.id); }} />)}
        {s.seances.length === 0 && <p>Aucune séance possible avec ces choix. Remets un jour ou une séance.</p>}
      </section>

      {!passee && alertesSemaine(s).map((a) => <p key={a} className="note attention">{a}</p>)}

      {propose && mode === 'lecture' && (
        <>
          {s.phase === 'C' && s.type !== 'course' && (
            <fieldset className="variante"><legend>Rythme de la semaine</legend>
              <Choix nom="Rythme de la semaine" colonnes={3} options={[{ v: 4, l: '4 séances', aide: 'une natation' }, { v: 5, l: '5 séances', aide: 'conseillé' }, { v: 6, l: '6 séances', aide: 'footing en plus' }]} valeur={nbActuel} onChange={(v) => v !== nbActuel && appliquer(changerNombre(adj, v), `Variante à ${v} séances`)} />
            </fieldset>
          )}
          <div className="actions trois">
            <button type="button" className="principal" disabled={s.seances.length === 0} onClick={() => { agir((e) => valider(e, s, aujourdhui)); annoncer(`Semaine ${n} validée et ajoutée à ton calendrier.`); onRetour(); }}>Valider</button>
            <button type="button" className="secondaire" onClick={() => setMode('refus')}>Refuser</button>
            <button type="button" className="secondaire" onClick={() => setMode('modif')}>Modifier</button>
          </div>
        </>
      )}
      {mode === 'modif' && (
        <div className="actions">
          <button type="button" className="principal" onClick={() => setMode('lecture')}>Terminer les modifications</button>
        </div>
      )}
      {propose && etat.ajustements[n] && (
        <button type="button" className="discret" onClick={() => { agir((e) => retablir(e, n, aujourdhui)); setErreur(null); }}>Revenir à la proposition d'origine</button>
      )}
      {!propose && !verrou && !passee && <p className="note">Aperçu : tu pourras la valider après la semaine {n - 1}. Son contenu s'adaptera d'ici là.</p>}
      {verrou && !passee && (
        <div className="actions">
          <button type="button" className="secondaire" onClick={() => { agir((e) => rouvrir(e, n, aujourdhui)); annoncer('Semaine rouverte. Les séances déjà notées sont gardées.'); }}>Rouvrir pour adapter</button>
          <small>Les semaines suivantes déjà validées redeviendront des propositions.</small>
        </div>
      )}
      <Projection />

      {choisie && mode !== 'modif' && <FeuilleSeance s={choisie} onFermer={() => setSeance(null)} />}
      {choisie && mode === 'modif' && (
        <Feuille titre={choisie.titre} onFermer={() => setSeance(null)}>
          {gelee(choisie) ? <p>{estJourJ(choisie.type) ? 'La course est fixe, elle ne se déplace pas.' : 'Cette séance est déjà passée ou notée, elle ne change plus.'}</p> : (
            <>
              <fieldset><legend>Déplacer</legend>
                <div className="jours">{JOURS_COURTS.map((j, i) => (
                  <button key={j} type="button" aria-pressed={choisie.jour === i} onClick={() => i !== choisie.jour && tenter(deplacer(adj, s, choisie.cle, i), `${choisie.titre} : ${JOURS[choisie.jour]} vers ${JOURS[i]}`)}>{j.replace('.', '')}</button>
                ))}</div>
                <small>Si le jour est déjà pris, les deux séances sont échangées.</small>
              </fieldset>
              {erreur && <p className="erreur" role="alert">{erreur}</p>}
              <fieldset><legend>Remplacer par</legend>
                <div className="liste-types">{typesPossibles(s.phase, choisie.cle, choisie.type).map((t) => (
                  <button key={t} type="button" onClick={() => tenter(changerType(adj, s, choisie.cle, t), `${choisie.titre} remplacé par ${NOMS_TYPES[t].toLowerCase()}`)}>{NOMS_TYPES[t]}</button>
                ))}</div>
              </fieldset>
              <button type="button" className="secondaire large" onClick={() => { appliquer(retirerSeance(adj, choisie.cle), `${choisie.titre} enlevé`); setSeance(null); }}>Enlever cette séance</button>
            </>
          )}
        </Feuille>
      )}
      {mode === 'refus' && <Refus s={s} onFermer={() => setMode('lecture')} />}
    </>
  );

  function Projection() {
    const p = projeter(plan, profil);
    return <section className="carte projection"><h2>Avec ce plan</h2><p>{n < SEMAINE_RECUP ? p.messages[0] : p.messages[1]}</p></section>;
  }
}

function Refus({ s, onFermer }: { s: Semaine; onFermer: () => void }) {
  const { etat, profil, aujourdhui, agir, annoncer } = useApp();
  const [motif, setMotif] = useState<Motif | null>(null);
  const [texte, setTexte] = useState('');
  const versions = useMemo(() => {
    if (!motif) return [];
    return versionsApresRefus(motif, etat.ajustements[s.numero] ?? AJUSTEMENT_NEUTRE, s).map((v) => {
      const plan = genererPlan({ ...contexteDe(etat, profil, aujourdhui), ajustements: { ...etat.ajustements, [s.numero]: v.ajustement } });
      return { v, semaine: plan[s.numero - 1]!, projection: projeter(plan, profil).messages[s.phase === 'A' ? 0 : 1]! };
    });
  }, [motif, etat, profil, aujourdhui, s]);

  return (
    <Feuille titre="Qu'est-ce qui coince ?" onFermer={onFermer}>
      <Choix nom="Motif du refus" colonnes={2} options={(Object.keys(MOTIFS) as Motif[]).map((v) => ({ v, l: MOTIFS[v] }))} valeur={motif} onChange={setMotif} />
      {motif === 'autre' && (
        <div className="champ"><label htmlFor="raison">Ta raison</label><textarea id="raison" rows={2} maxLength={300} value={texte} onChange={(e) => setTexte(e.target.value)} /></div>
      )}
      {motif === 'douleur' && <p className="note attention">Une douleur qui dure plus de 48 heures ou qui change ta foulée mérite un avis médical avant de recourir.</p>}
      {versions.map(({ v, semaine, projection }, i) => (
        <section key={v.version} className="carte version">
          <h3>{v.titre}{i === 0 && <span className="etiquette">conseillée</span>}</h3>
          <p>{v.description}</p>
          <p><b>{resumeSemaine(semaine)}</b></p>
          <small>{semaine.seances.map((x) => `${JOURS_COURTS[x.jour]} ${x.titre.toLowerCase()}`).join(', ')}</small>
          <small>{projection}</small>
          <button type="button" className={i === 0 ? 'principal' : 'secondaire'} onClick={() => {
            agir((e) => refuser(e, s.numero, motif!, motif === 'autre' ? texte : '', v, aujourdhui));
            annoncer('Nouvelle proposition prête. La suite du plan est recalculée.');
            onFermer();
          }}>Choisir cette version</button>
        </section>
      ))}
    </Feuille>
  );
}
