import { CONFIG } from '../config';
import {
  KM, allureMarathon, alluresDuPlan, formatAllure, formatChrono, formatDuree, formatVitesse, passagesHalf, vitessesVelo,
} from './allures';
import { type InfoSemaine, NB_C } from './calendrier';
import { ajouterJours } from './dates';
import { BLOCS_PAR_DEFAUT, type Blocs, recetteDe } from './marathon';
import { composerNage, continuNatation } from './natation';
import type { Cle, Intensite, Profil, Seance, Sport, TypeSeance } from './types';

export const NOMS_TYPES: Record<TypeSeance, string> = {
  footing: 'Footing tranquille', fractionne: 'Course avec accélérations', allure_semi: 'Course à bon rythme', allure_marathon: 'Course au rythme du marathon', longue: 'Longue sortie à pied',
  natation: 'Natation', natation_series: 'Natation en plusieurs fois', eau_libre: 'Natation en plein air', velo_facile: 'Vélo tranquille', velo_intensite: 'Vélo plus sportif',
  velo_long: 'Longue sortie à vélo', brick: 'Vélo puis course à pied',
  marathon: CONFIG.marathon.nom, half: CONFIG.half.nom,
};

const SPORTS: Record<TypeSeance, Sport> = {
  footing: 'course', fractionne: 'course', allure_semi: 'course', allure_marathon: 'course', longue: 'course',
  natation: 'natation', natation_series: 'natation', eau_libre: 'natation',
  velo_facile: 'velo', velo_intensite: 'velo', velo_long: 'velo', brick: 'brick',
  marathon: 'course', half: 'brick',
};

const INTENSITES: Record<TypeSeance, Intensite> = {
  footing: 'facile', fractionne: 'intense', allure_semi: 'intense', allure_marathon: 'intense', longue: 'moderee',
  natation: 'facile', natation_series: 'facile', eau_libre: 'facile',
  velo_facile: 'facile', velo_intensite: 'intense', velo_long: 'moderee', brick: 'moderee',
  marathon: 'course', half: 'course',
};

export const sportDe = (t: TypeSeance): Sport => SPORTS[t];
export const estIntense = (t: TypeSeance): boolean => INTENSITES[t] === 'intense';
export const estJourJ = (t: TypeSeance): boolean => INTENSITES[t] === 'course';

/** Séances qui laissent des traces : on évite de les coller. */
export const estExigeante = (t: TypeSeance): boolean => INTENSITES[t] !== 'facile';

export interface Dose {
  /** Durée totale de la séance (min). */
  minutes?: number;
  /** Partie course d'un enchaînement (min). */
  brickMin?: number;
}

export interface ContexteSeance { info: InfoSemaine; profil: Profil; objectifMin: number; sansIntensite: boolean }

export const arrondi = (x: number, pas: number): number => Math.round(x / pas) * pas;
export const plancher = (x: number, pas: number): number => Math.floor(x / pas + 1e-9) * pas;

const CRENEAUX = { matin: 'le matin', midi: 'à midi', soir: 'le soir' } as const;

/**
 * Répartit une course en blocs : début facile, blocs au rythme voulu, fin facile. La durée totale est celle prévue ;
 * on retire des répétitions si la séance est trop courte, pour garder au moins `partFacile` de course tranquille.
 */
function repartir(total: number, bloc: Blocs, partFacile: number): { avant: number; apres: number; nb: number; min: number } {
  const duree = (nb: number, min: number) => nb * min + (nb - 1) * bloc.recup;
  let { nb, min } = bloc;
  const max = total * (1 - partFacile);
  while (nb > 1 && duree(nb, min) > max) nb--;
  while (min > 1 && duree(nb, min) > max) min--;
  const facile = total - duree(nb, min);
  const apres = Math.min(10, Math.floor(facile / 3));
  return { avant: facile - apres, apres, nb, min };
}

/** Fabrique une séance complète (textes compris) à partir de son type et de sa dose. Chaque étape a son temps et son allure. */
export function creerSeance(cle: Cle, type: TypeSeance, dose: Dose, c: ContexteSeance, jour = 0): Seance {
  const { info, profil } = c;
  const a = alluresDuPlan(c.objectifMin);
  const v = vitessesVelo(profil);
  const n = info.numPhase;
  const f = (s: number) => `${formatAllure(s)}/km`;
  const temps = (min: number, s: number) => `${formatDuree(min)} à ${f(s)}`;

  const s: Seance = {
    id: `S${String(info.numero).padStart(2, '0')}-${cle}`,
    cle, type, sport: SPORTS[type], jour, date: ajouterJours(info.debut, jour),
    dureeMin: 0, kmCourse: 0, kmVelo: 0, mNatation: 0, allure: null, cible: null,
    titre: NOMS_TYPES[type], consigne: '', etapes: [], intensite: INTENSITES[type],
  };
  const viser = (allure: number, marge = 5) => {
    s.allure = [Math.round(allure - marge), Math.round(allure + marge)];
    s.cible = f(allure);
  };

  // Le temps fait foi ; la distance s'en déduit, allure par allure.
  s.dureeMin = dose.minutes ?? (s.sport === 'course' ? 40 : 45);
  if (s.sport === 'course' && !estJourJ(type)) {
    s.kmCourse = Math.max(1, arrondi((s.dureeMin * 60) / a.facile, 0.5));
    viser(a.facile, 15);
  }
  const enBlocs = (bloc: Blocs, partFacile: number) => {
    const r = repartir(s.dureeMin, bloc, partFacile);
    s.etapes = [
      temps(r.avant, a.facile),
      `${r.nb > 1 ? `${r.nb} × ` : ''}${r.min} min à ${f(a[bloc.allure])}${r.nb > 1 ? `, récupération ${bloc.recup} min à ${f(a.recup)}` : ''}`,
      temps(r.apres, a.facile),
    ];
    s.kmCourse = Math.max(1, arrondi(((r.avant + r.apres) / a.facile + (r.nb * r.min) / a[bloc.allure] + ((r.nb - 1) * bloc.recup) / a.recup) * 60, 0.5));
  };
  const recette = info.phase === 'A' ? recetteDe(info) : null;
  const blocsQualite = (recette?.qualite.type === type && recette.qualite.blocs) || BLOCS_PAR_DEFAUT[type];

  switch (type) {
    case 'footing': {
      if (info.phase === 'B') {
        viser(a.recup, 15);
        s.kmCourse = Math.max(1, arrondi((s.dureeMin * 60) / a.recup, 0.5));
        s.etapes = [temps(s.dureeMin, a.recup)];
        s.consigne = 'Très lentement. Si les jambes sont encore raides, remplace par 30 min de marche.';
        break;
      }
      s.consigne = 'Tranquille du début à la fin, sans accélérer sur les derniers kilomètres.';
      s.etapes = [temps(s.dureeMin, a.facile)];
      if (info.type === 'course' && !c.sansIntensite) {
        s.consigne = 'Court et souple : il s\'agit seulement de garder du rythme.';
        if (cle === 'qualite' && recette?.qualite.blocs) enBlocs(recette.qualite.blocs, 0.5);
        else s.etapes = [temps(Math.max(5, s.dureeMin - 5), a.facile), `Pour finir : 4 × 20 s à ${f(a.semi)}, 55 s à ${f(a.recup)} entre chaque`];
      } else if (info.phase === 'A' && cle === 'qualite' && !c.sansIntensite && s.dureeMin >= 25) {
        s.etapes = [temps(s.dureeMin - 7, a.facile), `6 × 20 s à ${f(a.vite)}, 50 s à ${f(a.recup)} entre chaque`];
        s.consigne = 'Les accélérations sont courtes et sans forcer. Elles préparent la semaine suivante.';
      }
      break;
    }
    case 'fractionne':
    case 'allure_semi':
    case 'allure_marathon': {
      viser(a[blocsQualite!.allure]);
      s.consigne = type === 'fractionne' ? 'Cours à la même vitesse à chaque fois. Si tu n\'y arrives plus, arrête là et rentre tranquillement.'
        : type === 'allure_semi' ? 'Un rythme soutenu mais régulier : tu peux dire quelques mots, pas tenir une conversation.'
          : 'C\'est le rythme du grand jour : ni plus vite, ni plus lentement. Apprends à le sentir.';
      enBlocs(blocsQualite!, 0.4);
      break;
    }
    case 'longue': {
      s.etapes = [temps(s.dureeMin, a.facile)];
      s.consigne = s.dureeMin >= 75
        ? 'Garde le même rythme. Bois et mange un peu toutes les 30 min, avec ce que tu prendras le jour de la course.'
        : 'Garde le même rythme du début à la fin.';
      if (recette?.blocsLongue && !c.sansIntensite) {
        enBlocs(recette.blocsLongue, 0.5);
        s.consigne = s.dureeMin >= 75
          ? 'Le rythme du marathon arrive à la fin, quand les jambes sont déjà fatiguées : c\'est voulu. Bois et mange un peu toutes les 30 min.'
          : 'Un dernier rappel du rythme du marathon. Rentre avec l\'envie de continuer.';
      }
      break;
    }
    case 'natation':
    case 'natation_series':
    case 'eau_libre': {
      const doux = info.phase !== 'C' || info.type === 'course';
      const d = composerNage(type === 'natation_series' ? 'series' : doux ? 'doux' : 'continu', continuNatation(info.numero, profil), s.dureeMin, profil);
      s.mNatation = d.metres;
      s.etapes = d.etapes;
      s.cible = `${formatAllure(d.allure)}/100 m`;
      s.consigne = type === 'eau_libre'
        ? 'Jamais seul : zone surveillée ou accompagnateur, bouée et combinaison. Lève la tête toutes les 8 à 10 respirations. Si ce n\'est pas possible, fais la séance en piscine.'
        : info.phase === 'A' ? 'Nage tranquillement : l\'eau porte ton corps et repose tes jambes. À sauter sans regret si tu manques de temps.'
          : doux ? 'Nage douce, pour détendre les jambes.'
            : type === 'natation_series' ? 'Nage à la même vitesse à chaque fois. Souffle longuement dans l\'eau.'
              : 'Pars lentement, pour finir aussi vite que tu as commencé.';
      if (!profil.natation.piscine && type !== 'eau_libre') s.consigne = 'Il te faut un accès à une piscine ou à un plan d\'eau surveillé : cette séance prépare les 1,9 km du triathlon.';
      break;
    }
    case 'velo_facile':
    case 'velo_intensite':
    case 'velo_long':
    case 'brick': {
      const course = type === 'brick' ? (dose.brickMin ?? 15) : 0;
      const velo = Math.max(15, s.dureeMin - course);
      s.dureeMin = velo + course;
      const roule = type === 'velo_long' || type === 'brick' ? v.endurance : v.facile;
      const enVelo = (min: number, vit: number) => `${formatDuree(min)} à ${formatVitesse(vit)}`;
      const bloc = type === 'velo_intensite'
        ? { nb: n >= 7 ? 4 : 3, min: n >= 9 ? 12 : n >= 6 ? 10 : 8, vit: v.soutenue, repos: 4, bord: 15 }
        : roule === v.endurance && info.phase === 'C' && info.type !== 'allegee' && !c.sansIntensite && n >= 5
          ? info.type === 'affutage' ? { nb: 2, min: 10, vit: v.half, repos: 5, bord: 20 } : { nb: n >= 7 && n !== NB_C - 2 ? 3 : 2, min: n === NB_C - 2 ? 30 : n >= 9 ? 20 : n === 5 ? 15 : 18, vit: v.half, repos: 10, bord: 30 }
          : null;
      const duree = () => (bloc ? bloc.nb * bloc.min + (bloc.nb - 1) * bloc.repos : 0);
      if (bloc) while (bloc.nb > 1 && duree() + bloc.bord > velo) bloc.nb--;
      if (bloc && duree() + 10 <= velo) {
        const reste = velo - duree();
        const fin = Math.min(15, Math.floor(reste / 3));
        s.kmVelo = Math.round(((velo - bloc.nb * bloc.min) * roule + bloc.nb * bloc.min * bloc.vit) / 60);
        s.etapes = [
          enVelo(reste - fin, roule),
          `${bloc.nb > 1 ? `${bloc.nb} × ` : ''}${bloc.min} min à ${formatVitesse(bloc.vit)}${bloc.nb > 1 ? `, ${bloc.repos} min à ${formatVitesse(roule)} entre les blocs` : ''}`,
          enVelo(fin, roule),
        ];
        s.cible = formatVitesse(type === 'velo_intensite' ? bloc.vit : roule);
      } else {
        s.kmVelo = Math.round((velo * roule) / 60);
        s.etapes = [`${enVelo(velo, roule)}, soit ${s.kmVelo} km`];
        s.cible = formatVitesse(roule);
      }
      s.consigne = type === 'velo_facile'
        ? `Tout en souplesse, sur terrain plat si possible.${info.phase === 'A' ? ' Tu dois pouvoir parler tout le long.' : ''}`
        : type === 'velo_intensite' ? 'Garde le même effort à chaque fois. En côte ou face au vent, tu iras moins vite : c\'est normal.'
          : 'Mange un peu toutes les 30 min et bois à chaque quart d\'heure, comme le jour de la course.';
      if (type === 'brick') {
        s.kmCourse = Math.max(1, arrondi((course * 60) / a.facile, 0.5));
        s.allure = [a.facile - 15, a.facile + 15];
        s.etapes.push('Transition : enchaîne en moins de 5 min', `Course : ${temps(course, a.facile)}`);
        s.cible = `${s.cible}, puis ${f(a.facile)}`;
        s.consigne += ' À pied, les jambes sont lourdes les 10 premières minutes : retiens-toi.';
      }
      if (profil.velo.materiel === 'aucun') s.consigne += ' Il te faut un vélo pour cette séance ; sinon, change son type.';
      if (profil.velo.materiel === 'home_trainer' && velo > 75) s.consigne += ' Sur home trainer, tu peux raccourcir de 15 %.';
      break;
    }
    case 'marathon': {
      s.kmCourse = CONFIG.marathon.km;
      s.dureeMin = c.objectifMin;
      const am = allureMarathon(c.objectifMin);
      // Départ prudent, compensé entre le 5e et le 30e km.
      const depart = am + 8;
      const ensuite = (am * CONFIG.marathon.km - depart * 5) / (CONFIG.marathon.km - 5);
      const passage = (km: number) => formatChrono(depart * 5 + ensuite * (km - 5));
      viser(am);
      s.consigne = 'Petit déjeuner déjà testé, 3 h avant. Quelques gorgées à chaque ravitaillement.';
      s.etapes = [
        `Du départ au 5e km : ${f(depart)}, passage en ${formatChrono(depart * 5)}`,
        `Ensuite, jusqu'à l'arrivée : ${f(ensuite)}`,
        `10 km en ${passage(10)}, semi en ${passage(KM.semi)}`,
        `30 km en ${passage(30)}, 40 km en ${passage(40)}`,
        `Arrivée en ${formatChrono(c.objectifMin * 60)}`,
      ];
      break;
    }
    case 'half': {
      s.mNatation = CONFIG.half.natationM; s.kmVelo = CONFIG.half.veloKm; s.kmCourse = CONFIG.half.courseKm;
      const etapes = passagesHalf(profil, c.objectifMin);
      s.dureeMin = Math.round(etapes.at(-1)!.cumul);
      s.consigne = 'Objectif : terminer. Retiens-toi à vélo, et marche aux ravitaillements si besoin.';
      s.etapes = etapes.map((e) => `${e.nom} : ${e.allure ? `${e.allure}, ` : ''}${formatDuree(e.minutes)}${e.limite ? ` (limite ${formatDuree(e.limite)} depuis le départ)` : ''}`);
      s.etapes.push(`Arrivée prévue en ${formatDuree(s.dureeMin)} environ`);
      break;
    }
  }
  return s;
}

export const libelleCreneau = (p: Profil): string => CRENEAUX[p.creneau];

export const nb = (x: number): string => x.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** « 8,5 km, 57 min, à 6:40/km » : dans les listes et dans les rappels. */
export const detailSeance = (s: Seance): string => {
  const morceaux = [estJourJ(s.type) ? null : formatDuree(s.dureeMin)];
  if (s.sport === 'course') morceaux.unshift(`${nb(s.kmCourse)} km`);
  if (s.sport === 'natation') morceaux.unshift(`${s.mNatation.toLocaleString('fr-FR')} m`);
  if (s.sport === 'velo' || s.sport === 'brick') morceaux.unshift(`${s.kmVelo} km de vélo${s.sport === 'brick' ? ` + ${nb(s.kmCourse)} km à pied` : ''}`);
  if (!estJourJ(s.type) && s.cible) morceaux.push(`à ${s.cible}`);
  return morceaux.filter(Boolean).join(', ');
};
