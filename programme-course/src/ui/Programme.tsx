import { useMemo, useState } from 'react';
import { CONFIG } from '../config';
import { ajustementDe, contexteDe, modifier, refuser, retablir, rouvrir, valider } from '../etat';
import { titreClair } from '../moteur/clair';
import { JOURS, ajouterJours, formatDateCourte } from '../moteur/dates';
import { MOTIFS, changerNombre, changerType, deplacer, remettreJour, retirerJour, retirerSeance, type Resultat, typesPossibles, versionsApresRefus } from '../moteur/decisions';
import { AJUSTEMENT_NEUTRE, alertesSemaine, genererPlan, projeter, resumeSemaine } from '../moteur/plan';
import { butDeLaSemaine, sansCroisee } from '../moteur/pourquoi';
import { NOMS_TYPES, estJourJ } from '../moteur/seances';
import type { Ajustement, Motif, Phase, Seance, Semaine } from '../moteur/types';
import { Choix, Feuille, JoursSemaine, LigneSeance, distance, duree, majuscule, souder } from './composants';
import { useApp } from './contexte';
import { Collines, Picto } from './dessins';
import { FeuilleSeance } from './Seance';

const PHASES: { id: Phase; nom: string; fin: string }[] = [
  { id: 'A', nom: 'Vers Rome', fin: CONFIG.marathon.date }, { id: 'B', nom: 'Repos après le marathon', fin: '' }, { id: 'C', nom: 'Vers le lac du Der', fin: CONFIG.half.date },
];
const du = (s: Semaine) => `du ${formatDateCourte(s.debut)} au ${formatDateCourte(s.fin)}`;

export function Programme({ n, aValider, onSemaine }: { n: number; aValider: number | null; onSemaine: (n: number) => void }) {
  const { etat, profil, plan, aujourdhui, agir, annoncer, aller } = useApp();
  const [mode, setMode] = useState<'lecture' | 'modif' | 'refus'>('lecture');
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const s = plan[n - 1]!;
  const verrou = !!etat.verrouillees[n];
  const adj = ajustementDe(etat, n);
  const propose = n === aValider;
  const passee = s.fin < aujourdhui;
  const choisie = s.seances.find((x) => x.id === ouverte);
  const appliquer = (a: Ajustement, detail: string) => { setErreur(null); agir((e) => modifier(e, n, a, detail, aujourdhui)); };
  const tenter = (r: Resultat, detail: string) => { if (r.ok) appliquer(r.ajustement, detail); else setErreur(r.raison); };
  const nbActuel = adj.nbSeances ?? (s.phase === 'A' ? etat.seances.A : etat.seances.C);
  const gelee = (x: Seance) => estJourJ(x.type) || (etat.conservees[n] ?? []).some((c) => c.id === x.id);
  const but = butDeLaSemaine(n);
  const sansVelo = profil.velo.materiel !== 'aucun' || profil.natation.piscine ? sansCroisee(n) : null;
  const enCours = s.debut <= aujourdhui && !passee;
  const nom = enCours ? 'Cette semaine' : s.debut === ajouterJours(plan.find((x) => x.fin >= aujourdhui)?.fin ?? '2000-01-01', 1) ? 'La semaine prochaine' : `Semaine ${n}`;

  return (
    <>
      <header className="titre-page"><h1>{nom}</h1><p>{nom.startsWith('Semaine') ? '' : `Semaine ${n}, `}{nom.startsWith('Semaine') ? majuscule(du(s)) : du(s)}</p></header>
      <div className="deux fleches">
        <button type="button" className="secondaire" disabled={n === 1} onClick={() => onSemaine(n - 1)}><Picto nom="gauche" taille={22} />Avant</button>
        <button type="button" className="secondaire" disabled={n === plan.length} onClick={() => onSemaine(n + 1)}>Après<Picto nom="droite" taille={22} /></button>
      </div>

      <section className="but"><h2>{but.titre}</h2><p>{souder(but.texte)}</p>{sansVelo && <p>{souder(sansVelo)}</p>}</section>

      {propose && mode === 'lecture' && <p className="bulle"><b>Est-ce que cette semaine te convient ?</b> Réponds avec les boutons, sous les séances.</p>}
      {verrou && !passee && <p className="bulle ok"><Picto nom="coche" taille={24} /><span>{etat.verrouillees[n]!.auto ? 'Tu n\'avais pas répondu, alors j\'ai gardé cette semaine.' : 'Tu as dit oui à cette semaine.'}</span></p>}
      {!propose && !verrou && !passee && <p className="bulle">Un aperçu : cette semaine s'adaptera à ce que tu fais d'ici là.</p>}
      {s.messages.map((m) => <p key={m} className="note">{m}</p>)}

      {mode === 'modif' && (
        <section className="carte">
          <h2>Que veux-tu changer ?</h2>
          {s.phase !== 'B' && (
            <fieldset><legend>Le nombre de séances</legend>
              <Choix nom="Nombre de séances" colonnes={s.phase === 'C' ? 4 : 3} options={(s.phase === 'C' ? [3, 4, 5, 6] : [3, 4, 5]).map((v) => ({ v, l: String(v) }))} valeur={nbActuel} onChange={(v) => appliquer(changerNombre(adj, v), `${v} séances cette semaine`)} />
            </fieldset>
          )}
          <fieldset><legend>Les jours où tu ne peux pas</legend>
            <JoursSemaine actifs={adj.joursBloques} bloques={profil.joursIndisponibles} onBasculer={(i) => {
              const b = adj.joursBloques.includes(i);
              appliquer(b ? remettreJour(adj, i) : retirerJour(adj, i), b ? `${JOURS[i]} remis` : `${JOURS[i]} retiré`);
            }} />
          </fieldset>
          <p className="note">Pour changer une seule séance, appuie dessus dans la liste.</p>
        </section>
      )}

      <section className="carte jours-liste">{JOURS.map((j, i) => {
        const date = ajouterJours(s.debut, i);
        const seances = s.seances.filter((x) => x.jour === i);
        return (
          <div key={j} className={`jour ${date === aujourdhui ? 'du-jour' : ''} ${seances.length ? '' : 'vide'}`}>
            <h3>{majuscule(j)}<small>{date === aujourdhui ? 'aujourd\'hui' : formatDateCourte(date)}</small></h3>
            {seances.length ? seances.map((x) => <LigneSeance key={x.id} s={x} jour={false} suivi={etat.suivi[x.id]} onClick={() => { setErreur(null); setOuverte(x.id); }} />) : <p>Repos</p>}
          </div>
        );
      })}</section>
      {s.seances.length === 0 && s.phase !== 'B' && <p className="alerte">Aucune séance possible avec ces choix. Remets un jour ou une séance.</p>}
      {!passee && alertesSemaine(s).map((a) => <p key={a} className="alerte">{a}</p>)}

      {propose && mode === 'lecture' && (
        <div className="pile reponses">
          <button type="button" className="principal" disabled={s.seances.length === 0 && s.phase !== 'B'} onClick={() => { agir((e) => valider(e, s, aujourdhui)); annoncer('Parfait, ta semaine est enregistrée.'); aller('jour'); }}><Picto nom="coche" />Oui, ça me va</button>
          <button type="button" className="secondaire" onClick={() => setMode('refus')}>Non, c'est trop pour moi</button>
          <button type="button" className="secondaire" onClick={() => setMode('modif')}>Changer un détail</button>
          {etat.ajustements[n] && <button type="button" className="lien" onClick={() => { agir((e) => retablir(e, n, aujourdhui)); setErreur(null); }}>Revenir à la première proposition</button>}
        </div>
      )}
      {mode === 'modif' && <div className="pile"><button type="button" className="principal" onClick={() => setMode('lecture')}>J'ai fini</button></div>}
      {verrou && !passee && (
        <details className="carte"><summary>Changer cette semaine</summary>
          <p>Pour une seule séance, appuie dessus puis choisis « Changer de jour ». Pour revoir toute la semaine :</p>
          <button type="button" className="secondaire" onClick={() => { agir((e) => rouvrir(e, n, aujourdhui)); annoncer('Tu peux de nouveau changer cette semaine.'); window.scrollTo(0, 0); }}>Revoir toute la semaine</button>
        </details>
      )}

      <ToutLeProgramme n={n} aValider={aValider} onSemaine={onSemaine} />

      {choisie && mode !== 'modif' && <FeuilleSeance s={choisie} onFermer={() => setOuverte(null)} />}
      {choisie && mode === 'modif' && (
        <Feuille titre={titreClair(choisie)} onFermer={() => setOuverte(null)}>
          {gelee(choisie) ? <p>{estJourJ(choisie.type) ? 'C\'est le jour de la course, il ne change pas.' : 'Cette séance est déjà passée, elle ne change plus.'}</p> : (
            <>
              <fieldset><legend>La faire quel jour ?</legend>
                <Choix nom="Jour de la séance" options={JOURS.map((j, i) => {
                  const autre = s.seances.find((x) => x.jour === i && x.id !== choisie.id);
                  return { v: i, l: majuscule(j), ...(autre ? { aide: `échange avec « ${titreClair(autre)} »` } : {}) };
                })} valeur={choisie.jour} onChange={(i) => i !== choisie.jour && tenter(deplacer(adj, s, choisie.cle, i), `${titreClair(choisie)} : ${JOURS[choisie.jour]} vers ${JOURS[i]}`)} />
              </fieldset>
              {erreur && <p className="alerte" role="alert">{erreur}</p>}
              <details><summary>La remplacer par autre chose</summary>
                <div className="pile">{typesPossibles(s.phase, choisie.cle, choisie.type).map((t) => (
                  <button key={t} type="button" className="secondaire" onClick={() => tenter(changerType(adj, s, choisie.cle, t), `${titreClair(choisie)} remplacé par ${NOMS_TYPES[t].toLowerCase()}`)}>{NOMS_TYPES[t]}</button>
                ))}</div>
              </details>
              <div className="pile">
                <button type="button" className="principal" onClick={() => setOuverte(null)}>J'ai fini</button>
                <button type="button" className="secondaire" onClick={() => { appliquer(retirerSeance(adj, choisie.cle), `${titreClair(choisie)} enlevé`); setOuverte(null); }}>Enlever cette séance</button>
              </div>
            </>
          )}
        </Feuille>
      )}
      {mode === 'refus' && <Refus s={s} onFermer={() => setMode('lecture')} />}
    </>
  );
}

function ToutLeProgramme({ n, aValider, onSemaine }: { n: number; aValider: number | null; onSemaine: (n: number) => void }) {
  const { etat, plan, profil, aujourdhui, expliquer } = useApp();
  const messages = projeter(plan, profil).messages;
  return (
    <section className="tout"><h2>Tout le programme</h2>
      <button type="button" className="carte ligne-seule" onClick={expliquer}><span className="rond"><Picto nom="chemin" /></span><span className="ligne-corps"><b>Mon programme expliqué</b><small>À quoi sert chaque séance, et pourquoi</small></span><Picto nom="droite" taille={22} /></button>
      {PHASES.map((p) => {
        const semaines = plan.filter((x) => x.phase === p.id);
        return (
          <details key={p.id} className="carte"><summary><span>{p.nom}<small>{semaines.length} semaines{p.fin && `, jusqu'au ${formatDateCourte(p.fin)}`}</small></span></summary>
            {p.id !== 'B' && (
              <div className="sport-course">
                <Collines titre={`Temps de sport de chaque semaine, ${p.nom.toLowerCase()}`} semaines={semaines.map((x) => ({ n: x.numero, min: x.minutes, etat: x.fin < aujourdhui ? 'passee' : x.debut <= aujourdhui ? 'courante' : 'a-venir' }))} />
                <p className="note">Plus la colline est haute, plus il y a de sport cette semaine-là. {messages[p.id === 'A' ? 0 : 1]}</p>
              </div>
            )}
            {semaines.map((x) => {
              const faites = x.seances.filter((y) => etat.suivi[y.id]?.statut === 'fait').length;
              const finie = x.fin < aujourdhui;
              const statut = x.numero === aValider ? 'À voir' : x.debut <= aujourdhui && (etat.verrouillees[x.numero] || faites) ? `${faites} sur ${x.seances.length}` : etat.verrouillees[x.numero] ? 'Prête' : '';
              return (
                <button type="button" key={x.numero} className={`semaine ${x.numero === n ? 'vue' : ''} ${finie ? 'finie' : ''}`} onClick={() => { onSemaine(x.numero); window.scrollTo(0, 0); }}>
                  <b className="semaine-num">{x.numero}</b>
                  <span><b>{butDeLaSemaine(x.numero).titre}</b><small>{majuscule(du(x))}{x.minutes ? `, ${duree(x.minutes)}` : ''}</small></span>
                  {statut && <em className={x.numero === aValider ? 'actif' : ''}>{statut}</em>}
                </button>
              );
            })}
          </details>
        );
      })}
    </section>
  );
}

function Refus({ s, onFermer }: { s: Semaine; onFermer: () => void }) {
  const { etat, profil, aujourdhui, agir, annoncer } = useApp();
  const [motif, setMotif] = useState<Motif | null>(null);
  const [texte, setTexte] = useState('');
  const versions = useMemo(() => {
    if (!motif) return [];
    return versionsApresRefus(motif, etat.ajustements[s.numero] ?? AJUSTEMENT_NEUTRE, s).map((v) => {
      const plan = genererPlan({ ...contexteDe(etat, profil, aujourdhui), ajustements: { ...etat.ajustements, [s.numero]: v.ajustement } });
      return { v, semaine: plan[s.numero - 1]! };
    });
  }, [motif, etat, profil, aujourdhui, s]);

  if (!motif) {
    return (
      <Feuille titre="Qu'est-ce qui ne va pas ?" onFermer={onFermer}>
        <div className="pile">{(Object.keys(MOTIFS) as Motif[]).map((m) => <button key={m} type="button" className="secondaire" onClick={() => setMotif(m)}>{{ temps: 'Je manque de temps', fatigue: 'Je suis fatigué', douleur: 'J\'ai mal quelque part', autre: 'Autre chose' }[m]}</button>)}</div>
      </Feuille>
    );
  }
  return (
    <Feuille titre="Je te propose" onFermer={onFermer}>
      {motif === 'autre' && <div className="champ-texte"><label htmlFor="raison">Tu peux écrire pourquoi (facultatif)</label><textarea id="raison" rows={2} maxLength={300} value={texte} onChange={(e) => setTexte(e.target.value)} /></div>}
      {motif === 'douleur' && <p className="alerte">Si la douleur dure plus de 2 jours, ou si elle change ta façon de courir, vois un médecin avant de recourir.</p>}
      {versions.map(({ v, semaine }, i) => (
        <section key={v.version} className="carte version">
          <h3>{v.titre}</h3>
          <p>{v.description}</p>
          <ul>{semaine.seances.map((x) => <li key={x.id}><b>{majuscule(JOURS[x.jour]!)}</b> : {[titreClair(x).toLowerCase(), distance(x)].filter(Boolean).join(', ')}</li>)}</ul>
          <small>{resumeSemaine(semaine)}</small>
          <button type="button" className={i === 0 ? 'principal' : 'secondaire'} onClick={() => {
            agir((e) => refuser(e, s.numero, motif, motif === 'autre' ? texte : '', v, aujourdhui));
            annoncer('Voici la nouvelle semaine. Regarde si elle te convient.');
            window.scrollTo(0, 0); onFermer();
          }}>Choisir celle-ci</button>
        </section>
      ))}
      <button type="button" className="lien" onClick={() => setMotif(null)}>Donner une autre raison</button>
    </Feuille>
  );
}
