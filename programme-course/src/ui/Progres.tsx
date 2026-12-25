import { useRef, useState } from 'react';
import { CONFIG } from '../config';
import type { ActionHistorique } from '../etat';
import { SEMAINE_HALF, SEMAINE_MARATHON } from '../moteur/calendrier';
import { formatDuree } from '../moteur/allures';
import { formatDate, formatDateCourte } from '../moteur/dates';
import { calculerProgression } from '../moteur/progression';
import { estJourJ } from '../moteur/seances';
import type { Semaine, Suivi } from '../moteur/types';
import { Choix, nb } from './composants';
import { Rebours } from './Aujourdhui';
import { useApp } from './contexte';

type Mesure = 'heures' | 'km';

function realise(s: Semaine, suivi: Suivi, m: Mesure): number {
  let t = 0;
  for (const x of s.seances) {
    const r = suivi[x.id];
    if (estJourJ(x.type) || r?.statut !== 'fait') continue;
    if (m === 'heures') t += (r.minutes ?? x.dureeMin) / 60;
    else if (x.sport === 'course') t += r.km ?? x.kmCourse;
    else if (x.sport === 'brick') t += x.kmCourse;
  }
  return t;
}

function Courbe({ mesure }: { mesure: Mesure }) {
  const { plan, etat, aujourdhui } = useApp();
  const [actif, setActif] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const L = 340; const H = 190; const g = 30; const d = 12; const h = 24; const b = 24;
  const prevu = plan.map((s) => (mesure === 'heures' ? s.minutes / 60 : s.kmCourse));
  const commencees = plan.filter((s) => s.debut <= aujourdhui);
  const fait = commencees.map((s) => realise(s, etat.suivi, mesure));
  const haut = Math.max(...prevu, ...fait);
  const pas = mesure === 'heures' ? (haut > 6 ? 3 : 2) : haut > 40 ? 20 : 10;
  const max = Math.ceil(haut / pas) * pas;
  const x = (i: number) => g + (i * (L - g - d)) / (plan.length - 1);
  const y = (v: number) => H - b - (v / max) * (H - h - b);
  const ligne = (v: number[]) => v.map((k, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(k).toFixed(1)}`).join('');
  const fmt = (v: number) => (mesure === 'heures' ? formatDuree(v * 60) : `${nb(v)} km`);
  const viser = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * L;
    setActif(Math.min(plan.length - 1, Math.max(0, Math.round(((px - g) / (L - g - d)) * (plan.length - 1)))));
  };
  const s = actif === null ? null : plan[actif]!;
  return (
    <figure className="courbe">
      <figcaption><span><i className="cle prevu" />Prévu</span><span><i className="cle fait" />Fait</span></figcaption>
      <svg ref={ref} viewBox={`0 0 ${L} ${H}`} role="img" tabIndex={0} aria-label="Volume par semaine, prévu et fait. Le détail est dans le tableau dessous."
        onPointerDown={(e) => viser(e.clientX)} onPointerMove={(e) => viser(e.clientX)} onPointerLeave={(e) => e.pointerType === 'mouse' && setActif(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') setActif(Math.min(plan.length - 1, (actif ?? -1) + 1)); if (e.key === 'ArrowLeft') setActif(Math.max(0, (actif ?? 1) - 1)); }}>
        {Array.from({ length: max / pas + 1 }, (_, i) => i * pas).map((v) => (
          <g key={v}><line x1={g} x2={L - d} y1={y(v)} y2={y(v)} className="grille" /><text x={g - 6} y={y(v) + 4} textAnchor="end">{v}{mesure === 'heures' ? 'h' : ''}</text></g>
        ))}
        {[[SEMAINE_MARATHON, 'Rome'], [SEMAINE_HALF, 'Der']].map(([w, nom]) => (
          <g key={nom}><line x1={x(Number(w) - 1)} x2={x(Number(w) - 1)} y1={h - 6} y2={H - b} className="repere" /><text x={x(Number(w) - 1)} y={h - 11} textAnchor={w === SEMAINE_HALF ? 'end' : 'middle'}>{nom}</text></g>
        ))}
        {plan.map((p, i) => ((i + 1) % 4 === 1 || i === plan.length - 1) && i !== 20 ? <text key={p.numero} x={x(i)} y={H - 7} textAnchor="middle">S{p.numero}</text> : null)}
        <path d={ligne(prevu)} className="trait prevu" />
        {fait.length > 0 && <path d={ligne(fait)} className="trait fait" />}
        {fait.length > 0 && <circle cx={x(fait.length - 1)} cy={y(fait.at(-1)!)} r="4.5" className="point fait" />}
        {actif !== null && <><line x1={x(actif)} x2={x(actif)} y1={h} y2={H - b} className="viseur" /><circle cx={x(actif)} cy={y(prevu[actif]!)} r="4.5" className="point prevu" />{actif < fait.length && <circle cx={x(actif)} cy={y(fait[actif]!)} r="4.5" className="point fait" />}</>}
      </svg>
      <p className="lecture" aria-live="polite">{s && actif !== null
        ? <><b>{fmt(prevu[actif]!)}</b> prévu{actif < fait.length && <>, <b>{fmt(fait[actif]!)}</b> fait</>}. Semaine {s.numero}, du {formatDateCourte(s.debut)}</>
        : 'Touche la courbe pour lire une semaine.'}</p>
      <details><summary>Voir en tableau</summary>
        <table><thead><tr><th>Semaine</th><th>Du</th><th>Prévu</th><th>Fait</th></tr></thead>
          <tbody>{plan.map((p, i) => <tr key={p.numero}><td>{p.numero}</td><td>{formatDateCourte(p.debut)}</td><td>{fmt(prevu[i]!)}</td><td>{i < fait.length ? fmt(fait[i]!) : ''}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}

const NOMS_ACTIONS: Record<ActionHistorique, string> = { validee: 'validée', refusee: 'refusée', modifiee: 'modifiée', rouverte: 'rouverte', acceptee: 'acceptée d\'office', objectif: 'Objectif', allure: 'Allure' };

export function Progres() {
  const { etat, plan } = useApp();
  const [mesure, setMesure] = useState<Mesure>('heures');
  const [tout, setTout] = useState(false);
  const p = calculerProgression(plan, etat.suivi);
  const historique = [...etat.historique].reverse();
  return (
    <>
      <header className="entete"><h1>Progrès</h1><p>{p.seancesFaites} séance{p.seancesFaites > 1 ? 's' : ''} faite{p.seancesFaites > 1 ? 's' : ''}, {nb(p.kmCourse)} km à pied. Niveau {p.niveau}, {p.nomNiveau.toLowerCase()}.</p></header>
      <div className="deux"><Rebours nom="Marathon de Rome" date={CONFIG.marathon.date} /><Rebours nom="Half, lac du Der" date={CONFIG.half.date} /></div>
      <section className="carte"><h2>Volume par semaine, hors courses</h2>
        <Choix nom="Mesure" colonnes={2} options={[{ v: 'heures', l: 'Tous sports' }, { v: 'km', l: 'Km à pied' }]} valeur={mesure} onChange={(v) => setMesure(v as Mesure)} />
        <Courbe mesure={mesure} />
      </section>
      <section className="carte"><h2>Badges</h2>
        <ul className="badges">{p.badges.map((b) => (
          <li key={b.id} className={b.obtenu ? 'obtenu' : ''}><b>{b.nom}</b><small>{b.description}</small><span>{b.obtenu ? 'Obtenu' : 'À venir'}</span></li>
        ))}</ul>
      </section>
      <section className="carte"><h2>Historique de tes choix</h2>
        {historique.length === 0 && <p>Tes validations, refus et modifications apparaîtront ici.</p>}
        <ul className="historique">{(tout ? historique : historique.slice(0, 8)).map((h, i) => (
          <li key={historique.length - i}><small>{formatDate(h.date)}</small><b>{h.semaine === null ? NOMS_ACTIONS[h.action] : `Semaine ${h.semaine} ${NOMS_ACTIONS[h.action]}`}</b><span>{h.detail}</span></li>
        ))}</ul>
        {historique.length > 8 && <button type="button" className="discret" onClick={() => setTout(!tout)}>{tout ? 'Réduire' : `Tout voir (${historique.length})`}</button>}
      </section>
    </>
  );
}
