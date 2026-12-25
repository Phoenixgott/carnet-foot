/** Les questions, une par écran. Elles servent à l'accueil et dans « Mon profil ». Aucune ne porte sur les performances. */
import type { ReactNode } from 'react';
import { PERSONNAGE } from '../config';
import { VITESSE_VELO, allureNage, formatAllure } from '../moteur/allures';
import { tempsClair } from '../moteur/clair';
import { JOURS } from '../moteur/dates';
import type { Creneau, MaterielVelo, Profil } from '../moteur/types';
import { Choix, Compteur, JoursSemaine, majuscule, nb } from './composants';

export interface Reponses {
  prenom: string; piscine: boolean | null; nage: number | null; materiel: MaterielVelo | null; vitesse: number | null; indispo: number[]; creneau: Creneau | null;
}
export const REPONSES_VIDES: Reponses = { prenom: PERSONNAGE.prenom, piscine: null, nage: null, materiel: null, vitesse: null, indispo: [], creneau: null };
export const depuisProfil = (p: Profil): Reponses => ({
  prenom: p.prenom, piscine: p.natation.piscine, nage: p.natation.allure100 ?? null, materiel: p.velo.materiel, vitesse: p.velo.vitesse ?? null,
  indispo: p.joursIndisponibles, creneau: p.creneau,
});
export const versProfil = (r: Reponses): Profil => ({
  prenom: r.prenom.trim(), natation: { piscine: r.piscine ?? false, allure100: r.nage }, velo: { materiel: r.materiel ?? 'aucun', vitesse: r.vitesse },
  joursIndisponibles: r.indispo, creneau: r.creneau ?? 'soir',
});

export interface Question {
  id: string;
  /** Libellé court dans « Mon profil ». */
  nom: string;
  titre: string;
  aide?: string;
  /** Posée à l'accueil ; sinon, seulement dans le profil. */
  accueil: boolean;
  pret?: (r: Reponses) => boolean;
  resume: (r: Reponses) => string;
  champ: (r: Reponses, maj: (x: Partial<Reponses>) => void) => ReactNode;
}
const VELO: Record<MaterielVelo, string> = { route: 'Oui, pour rouler dehors', home_trainer: 'Oui, sur un support à la maison', aucun: 'Non, pas pour l\'instant' };
const CRENEAU: Record<Creneau, string> = { matin: 'Le matin', midi: 'Le midi', soir: 'Le soir' };
const nage = (r: Reponses): number => r.nage ?? allureNage({ natation: { piscine: true } });

export const QUESTIONS: Question[] = [
  {
    id: 'piscine', nom: 'Piscine', titre: 'Peux-tu aller à la piscine ?', aide: 'Avant Rome, une fois toutes les deux ou trois semaines, pour reposer tes jambes.', accueil: true, pret: (r) => r.piscine !== null,
    resume: (r) => (r.piscine ? 'Oui' : 'Non'),
    champ: (r, maj) => <Choix nom="Piscine" options={[{ v: 'oui', l: 'Oui' }, { v: 'non', l: 'Non' }]} valeur={r.piscine === null ? null : r.piscine ? 'oui' : 'non'} onChange={(v) => maj({ piscine: v === 'oui' })} />,
  },
  {
    id: 'materiel', nom: 'Vélo', titre: 'As-tu un vélo ?', aide: 'Avant Rome, une fois par semaine au plus, tranquillement.', accueil: true, pret: (r) => r.materiel !== null,
    resume: (r) => VELO[r.materiel ?? 'aucun'],
    champ: (r, maj) => <Choix nom="Vélo" options={(['route', 'home_trainer', 'aucun'] as const).map((v) => ({ v, l: VELO[v] }))} valeur={r.materiel} onChange={(materiel) => maj({ materiel })} />,
  },
  {
    id: 'indispo', nom: 'Jours impossibles', titre: 'Quels jours sont impossibles pour toi ?', aide: 'Appuie sur ces jours. S\'il n\'y en a pas, continue.', accueil: true, pret: (r) => r.indispo.length <= 4,
    resume: (r) => (r.indispo.length ? majuscule([...r.indispo].sort().map((i) => JOURS[i]).join(', ')) : 'Aucun'),
    champ: (r, maj) => <JoursSemaine actifs={r.indispo} onBasculer={(i) => maj({ indispo: r.indispo.includes(i) ? r.indispo.filter((x) => x !== i) : [...r.indispo, i] })} />,
  },
  {
    id: 'creneau', nom: 'Moment préféré', titre: 'Tu préfères t\'entraîner à quel moment ?', accueil: true, pret: (r) => r.creneau !== null,
    resume: (r) => CRENEAU[r.creneau ?? 'soir'],
    champ: (r, maj) => <Choix nom="Moment préféré" options={(['matin', 'midi', 'soir'] as const).map((v) => ({ v, l: CRENEAU[v] }))} valeur={r.creneau} onChange={(creneau) => maj({ creneau })} />,
  },
  {
    id: 'nage', nom: 'Temps voulu pour nager 100 m', titre: 'En combien de temps veux-tu nager 100 m ?', accueil: false,
    aide: 'Le maximum pour finir dans les temps est 3 min 40.',
    resume: (r) => tempsClair(formatAllure(nage(r))),
    champ: (r, maj) => <Compteur nom="Temps pour 100 m" valeur={nage(r)} min={90} max={205} pas={5} afficher={(v) => tempsClair(formatAllure(v))} onChange={(v) => maj({ nage: v })} />,
  },
  {
    id: 'vitesse', nom: 'Vitesse voulue à vélo', titre: 'À quelle vitesse veux-tu rouler ?', accueil: false,
    aide: 'C\'est la vitesse moyenne des longues sorties.',
    resume: (r) => `${nb(r.vitesse ?? VITESSE_VELO)} km/h`,
    champ: (r, maj) => <Compteur nom="Vitesse à vélo" valeur={r.vitesse ?? VITESSE_VELO} min={20} max={38} pas={1} afficher={(v) => `${nb(v)} km/h`} onChange={(vitesse) => maj({ vitesse })} />,
  },
  {
    id: 'prenom', nom: 'Prénom', titre: 'Comment t\'appelles-tu ?', accueil: false,
    resume: (r) => r.prenom || 'Aucun',
    champ: (r, maj) => <div className="champ-texte"><label htmlFor="prenom">Prénom</label><input id="prenom" value={r.prenom} maxLength={30} autoComplete="given-name" onChange={(e) => maj({ prenom: e.target.value })} /></div>,
  },
];
