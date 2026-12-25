import { CONFIG } from '../config';
import { allureFacile, allureMarathon, formatAllure, formatDuree, seuilDuProfil } from './allures';
import { type InfoSemaine, REPERES_C } from './calendrier';
import { ajouterJours } from './dates';
import { continuNatation, doseNatation } from './natation';
import type { Cle, Intensite, Profil, Seance, Sport, TypeSeance } from './types';

export const VITESSE_VELO = 25; // km/h, sorties d'endurance

export const NOMS_TYPES: Record<TypeSeance, string> = {
  footing: 'Footing', fractionne: 'Fractionné court', allure_marathon: 'Allure marathon', longue: 'Sortie longue',
  natation: 'Natation', eau_libre: 'Natation en eau libre', velo_facile: 'Vélo facile', velo_intensite: 'Vélo avec intensité',
  velo_long: 'Sortie longue à vélo', brick: 'Enchaînement vélo + course', mobilite: 'Mobilité et renforcement',
  marathon: CONFIG.marathon.nom, half: CONFIG.half.nom,
};

const SPORTS: Record<TypeSeance, Sport> = {
  footing: 'course', fractionne: 'course', allure_marathon: 'course', longue: 'course',
  natation: 'natation', eau_libre: 'natation',
  velo_facile: 'velo', velo_intensite: 'velo', velo_long: 'velo', brick: 'brick',
  mobilite: 'renfo', marathon: 'course', half: 'brick',
};

const INTENSITES: Record<TypeSeance, Intensite> = {
  footing: 'facile', fractionne: 'intense', allure_marathon: 'intense', longue: 'moderee',
  natation: 'facile', eau_libre: 'facile',
  velo_facile: 'facile', velo_intensite: 'intense', velo_long: 'moderee', brick: 'moderee',
  mobilite: 'facile', marathon: 'course', half: 'course',
};

export const sportDe = (t: TypeSeance): Sport => SPORTS[t];
export const estIntense = (t: TypeSeance): boolean => INTENSITES[t] === 'intense';
export const estJourJ = (t: TypeSeance): boolean => INTENSITES[t] === 'course';

/** Séances qui laissent des traces : on évite de les coller. */
export const estExigeante = (t: TypeSeance): boolean => INTENSITES[t] !== 'facile';

export interface Dose {
  /** Durée de la partie course (min) ou km, selon la phase. */
  km?: number;
  /** Durée totale de la séance (min). */
  minutes?: number;
  /** Partie course d'un enchaînement (min). */
  brickMin?: number;
}

export interface ContexteSeance { info: InfoSemaine; profil: Profil; objectifMin: number; sansIntensite: boolean }

export const arrondi = (x: number, pas: number): number => Math.round(x / pas) * pas;
export const plancher = (x: number, pas: number): number => Math.floor(x / pas + 1e-9) * pas;

const CRENEAUX = { matin: 'le matin', midi: 'à midi', soir: 'le soir' } as const;

/** Fabrique une séance complète (textes compris) à partir de son type et de sa dose. */
export function creerSeance(cle: Cle, type: TypeSeance, dose: Dose, c: ContexteSeance, jour = 0): Seance {
  const { info, profil } = c;
  const facile = allureFacile(profil);
  const seuil = seuilDuProfil(profil);
  const am = allureMarathon(c.objectifMin);
  const n = info.numPhase;
  const reduite = info.type !== 'charge';
  const f = (s: number) => `${formatAllure(s)}/km`;

  const s: Seance = {
    id: `S${String(info.numero).padStart(2, '0')}-${cle}`,
    cle, type, sport: SPORTS[type], jour, date: ajouterJours(info.debut, jour),
    dureeMin: 0, kmCourse: 0, kmVelo: 0, mNatation: 0, allure: null,
    titre: NOMS_TYPES[type], consigne: '', etapes: [], intensite: INTENSITES[type],
  };

  // Dose : les km font foi en phase marathon, les minutes ensuite.
  if (s.sport === 'course' && !estJourJ(type)) {
    s.kmCourse = dose.km ?? Math.max(1, arrondi(((dose.minutes ?? 40) * 60) / facile, 0.5));
    s.dureeMin = dose.minutes ?? Math.round((s.kmCourse * facile) / 60);
    s.allure = [Math.round(facile * 0.97), Math.round(facile * 1.06)];
  } else {
    s.dureeMin = dose.minutes ?? 45;
  }

  switch (type) {
    case 'footing':
      s.consigne = info.phase === 'B'
        ? 'Aucune allure à tenir. Tu dois finir plus frais qu\'au départ, sinon marche.'
        : 'Aisance respiratoire complète : tu peux tenir une conversation.';
      if (info.phase === 'B') s.allure = null;
      else if (info.type === 'course' && !c.sansIntensite) s.etapes.push('Footing facile', 'À la fin : 4 accélérations souples de 15 s, sans forcer');
      break;
    case 'fractionne': {
      const court = s.kmCourse < 6;
      const blocs = n >= 6 && !reduite
        ? `${court ? 6 : 8} × 400 m en ${formatAllure(seuil * 0.95 * 0.4)} chacun, récupération 1 min 15 en trottinant`
        : reduite || court ? '8 × 30 s vite / 30 s lentes' : '2 séries de 6 × 30 s vite / 30 s lentes, 3 min entre les séries';
      s.allure = [Math.round(seuil * 0.92), Math.round(seuil * 0.98)];
      s.consigne = 'Vite mais relâché. La dernière répétition doit ressembler à la première.';
      s.etapes = ['15 min de footing facile', blocs, 'Retour au calme en footing'];
      break;
    }
    case 'allure_marathon': {
      // Bloc calibré sur le volume de base, et jamais plus de la moitié de la séance.
      const base = Math.min(1.2, Math.max(0.7, profil.volumeHebdoKm / 35));
      const cible = (info.type === 'charge' ? (n >= 7 ? 20 : 14) : 8) * base;
      const bloc = Math.max(5, Math.min(Math.round(cible), Math.floor((s.dureeMin * 0.55) / 2)));
      s.allure = [Math.round(am - 5), Math.round(am + 5)];
      s.consigne = 'Trouve le rythme de course et mémorise-le. Il doit te sembler presque trop facile au début.';
      s.etapes = ['15 min de footing facile', `2 × ${bloc} min à ${f(am)}, 3 min faciles entre les deux`, 'Retour au calme en footing'];
      break;
    }
    case 'longue': {
      s.consigne = 'Lentement du début à la fin. Bois régulièrement et teste ton ravitaillement de course.';
      const finAM = info.phase === 'A' && !c.sansIntensite && n >= 4 && n % 2 === 0 && info.type !== 'affutage' && info.type !== 'course';
      if (finAM) {
        const min = Math.min(info.type === 'charge' ? 20 : 10, Math.round(s.dureeMin * 0.18));
        s.etapes = [`${formatDuree(s.dureeMin - min)} à allure facile`, `Les ${min} dernières minutes à ${f(am)}, si tu te sens bien`];
      }
      break;
    }
    case 'natation':
    case 'eau_libre': {
      const continu = continuNatation(info.numero, profil);
      const d = doseNatation(continu);
      s.dureeMin = dose.minutes ?? d.minutes;
      const part = Math.min(1, s.dureeMin / d.minutes);
      s.mNatation = Math.max(300, arrondi(d.metres * part, 100));
      const bloc = part < 0.75 ? Math.max(25, arrondi(continu * part, 25)) : continu;
      if (type === 'eau_libre') {
        s.consigne = 'Jamais seul : zone surveillée ou accompagnateur, bouée de sécurité et combinaison. Si ce n\'est pas possible, fais la séance en piscine.';
        s.etapes = ['5 min faciles près du bord', `${bloc.toLocaleString('fr-FR')} m continus en levant la tête toutes les 8 à 10 respirations`, 'Quelques minutes souples'];
      } else {
        s.consigne = info.phase === 'B' || info.type === 'course'
          ? 'Nage douce, pour détendre les jambes.'
          : 'Souffle longuement dans l\'eau et reste allongé. La technique passe avant la vitesse.';
        s.etapes = ['Échauffement 100 à 200 m', 'Éducatifs : battements, rattrapé, respiration des deux côtés', `Bloc continu : ${bloc.toLocaleString('fr-FR')} m sans t'arrêter`, `Total de la séance : environ ${s.mNatation.toLocaleString('fr-FR')} m`];
        if (!profil.natation.piscine) s.consigne = 'Il te faut un accès à une piscine ou à un plan d\'eau surveillé : cette séance prépare les 1,9 km du half.';
      }
      break;
    }
    case 'velo_facile':
    case 'velo_intensite':
    case 'velo_long':
    case 'brick': {
      const course = type === 'brick' ? (dose.brickMin ?? 15) : 0;
      const velo = Math.max(15, s.dureeMin - course);
      s.dureeMin = velo + course;
      s.kmVelo = Math.max(5, arrondi((velo * VITESSE_VELO) / 60, 5));
      s.consigne = type === 'velo_facile'
        ? 'Moulinage souple, 80 à 95 tours par minute.'
        : 'Régulier, en aisance. Mange un peu toutes les 30 à 40 min et bois souvent.';
      s.etapes = [`${formatDuree(velo)} de vélo (environ ${s.kmVelo} km)`];
      if (type === 'velo_intensite') {
        const reps = reduite ? 2 : n >= REPERES_C.intensiteA ? 4 : 3;
        s.consigne = 'Effort soutenu mais contrôlé dans les blocs : tu ne peux dire que quelques mots.';
        s.etapes = ['15 min faciles', `${reps} × ${reduite ? 6 : 8} min soutenues, 4 min souples entre les blocs`, 'Le reste en souplesse'];
      }
      if (type === 'brick') {
        s.kmCourse = Math.max(1, arrondi((course * 60) / facile, 0.5));
        s.allure = [Math.round(facile * 0.97), Math.round(facile * 1.06)];
        s.consigne = 'Enchaîne sans traîner. Les jambes lourdes sont normales les 10 premières minutes : pars doucement.';
        s.etapes.push(`Transition, puis ${course} min de course facile`);
      }
      if (profil.velo.materiel === 'aucun') s.consigne += ' Il te faut un vélo pour cette séance ; sinon, change son type.';
      if (profil.velo.materiel === 'home_trainer' && velo > 75) s.consigne += ' Sur home trainer, tu peux raccourcir de 15 %.';
      break;
    }
    case 'mobilite':
      s.consigne = 'Sans douleur, au poids du corps. Idéal pour prévenir les bobos.';
      s.etapes = ['Gainage : 3 × 30 à 45 s', 'Fentes, montées sur mollets, pont : 3 × 10', 'Mobilité des hanches et des chevilles'];
      break;
    case 'marathon':
      s.kmCourse = CONFIG.marathon.km;
      s.dureeMin = c.objectifMin;
      s.allure = [Math.round(am - 3), Math.round(am + 5)];
      s.consigne = 'Pars 5 à 10 s/km plus lentement que ta cible sur les 5 premiers km, puis cale-toi. La course commence au 30e.';
      s.etapes = ['Petit déjeuner déjà testé, 3 h avant', `Objectif ${formatDuree(c.objectifMin)}, soit ${f(am)}`, 'Bois une gorgée à chaque ravitaillement'];
      break;
    case 'half': {
      s.mNatation = CONFIG.half.natationM; s.kmVelo = CONFIG.half.veloKm; s.kmCourse = CONFIG.half.courseKm;
      const nage = (s.mNatation / 100) * 2.5;
      s.dureeMin = Math.round(nage + (s.kmVelo / VITESSE_VELO) * 60 + (s.kmCourse * facile * 1.08) / 60 + 15);
      s.consigne = 'Objectif : terminer. Nage au calme, retiens-toi à vélo, et la course à pied se fera.';
      s.etapes = ['1,9 km de natation', '90 km de vélo en aisance', '21,1 km de course, marche autorisée aux ravitaillements', `Durée indicative : environ ${formatDuree(arrondi(s.dureeMin, 15))}`];
      break;
    }
  }
  return s;
}

export const libelleCreneau = (p: Profil): string => CRENEAUX[p.creneau];
