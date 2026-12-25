/** Le programme expliqué avec des mots simples : pourquoi cette semaine, pourquoi cette séance, pourquoi le vélo ou la piscine. */
import { type InfoSemaine, NB_C, REPERES_C, infoSemaine } from './calendrier';
import { recetteDe } from './marathon';
import type { Seance, TypeSeance } from './types';

export interface But { titre: string; texte: string }

/** Rang = nombre de semaines avant le marathon. */
const VERS_ROME: But[] = [
  { titre: 'La semaine de Rome', texte: 'Deux petites courses pour garder les jambes en éveil, puis le grand jour.' },
  { titre: 'On se repose', texte: 'Moitié moins de course. Avoir l\'impression de ne pas en faire assez, c\'est normal : c\'est voulu.' },
  { titre: 'La répétition générale', texte: 'On commence à réduire. Dimanche, tu cours longtemps au rythme de Rome, avec les chaussures et la nourriture du grand jour.' },
  { titre: 'La plus grosse semaine', texte: 'C\'est la semaine de ta plus longue course avant Rome. Ensuite, tu auras trois semaines pour bien récupérer.' },
  { titre: 'Le rythme de Rome', texte: 'Tu cours de plus en plus longtemps au rythme du marathon, quand les jambes sont déjà fatiguées.' },
  { titre: 'Une semaine plus légère', texte: 'Environ un quart de course en moins. C\'est pendant le repos que le corps devient plus fort : ne rajoute rien.' },
  { titre: 'On apprend à durer', texte: 'La longue course s\'allonge encore. On va doucement : c\'est le temps passé à courir qui compte.' },
  { titre: 'On allonge doucement', texte: 'Un peu plus que la semaine d\'avant. Tu goûtes pour la première fois au rythme de Rome.' },
  { titre: 'On pose les bases', texte: 'On installe les habitudes : une longue course, une course un peu plus rapide, une course tranquille. Rien ne doit te paraître dur.' },
];

function versLeDer(i: InfoSemaine): But {
  const n = i.numPhase;
  if (i.type === 'course') return { titre: 'La semaine du triathlon', texte: 'Trois petites séances très faciles, puis le grand jour.' };
  if (i.type === 'affutage') return { titre: 'On se repose', texte: 'Moitié moins de sport. Ton corps est prêt : il a seulement besoin de fraîcheur.' };
  if (i.type === 'allegee') return { titre: 'Une semaine plus légère', texte: 'Environ un quart de sport en moins. C\'est pendant le repos que le corps devient plus fort : ne rajoute rien.' };
  if (n === REPERES_C.intensiteA) return { titre: 'La répétition générale', texte: 'Tu roules à la vitesse du triathlon, puis tu cours un peu plus longtemps que d\'habitude.' };
  if (n === REPERES_C.picVelo) return { titre: 'La plus grosse semaine', texte: 'Ta longue sortie à vélo approche la distance du triathlon. Mange et bois comme le jour de la course.' };
  if (n === REPERES_C.natationComplete) return { titre: 'Toute la distance à la nage', texte: 'Pour la première fois, tu nages sans t\'arrêter les 1 900 mètres du triathlon.' };
  if (n === REPERES_C.brick) return { titre: 'Courir après le vélo', texte: 'Pour la première fois, tu cours juste en descendant du vélo. Les jambes sont bizarres : c\'est ce qu\'on veut apprendre.' };
  if (n >= REPERES_C.intensiteDe) return { titre: 'Plus fort à vélo', texte: 'Le vélo dure la moitié du triathlon. Une sortie par semaine est un peu plus sportive, le reste est tranquille.' };
  return n === 1 ? { titre: 'On reprend, tout est facile', texte: `Le triathlon est dans ${NB_C} semaines. On remet en route les trois sports sans forcer.` }
    : { titre: 'On retrouve les trois sports', texte: 'Un peu plus de vélo et de natation chaque semaine. La course à pied revient petit à petit.' };
}

export function butDeLaSemaine(n: number): But {
  const i = infoSemaine(n);
  if (i.phase === 'A') return i.avant < VERS_ROME.length ? VERS_ROME[i.avant]! : i.type === 'allegee' ? VERS_ROME[5]! : VERS_ROME[8]!;
  if (i.phase === 'C') return versLeDer(i);
  return i.numPhase === 1
    ? { titre: 'Repos après le marathon', texte: 'Pas de course à pied cette semaine. Après un marathon, le repos répare mieux que les footings.' }
    : { titre: 'On recommence tout doucement', texte: 'Deux petites courses très lentes. La préparation du triathlon commence juste après.' };
}

/** Quand la semaine ne contient ni vélo ni piscine alors que l'athlète pourrait en faire. */
export function sansCroisee(n: number): string | null {
  const i = infoSemaine(n);
  return i.phase === 'A' && !recetteDe(i).croisee
    ? 'Ni vélo ni piscine cette semaine. Ils aident moins que la course à pied : quand on se repose avant Rome, c\'est eux qu\'on enlève en premier.' : null;
}

function longueVersRome(avant: number, blocs: boolean): string {
  if (avant === 1) return 'Elle est courte exprès. Courir plus maintenant ne te rendrait pas meilleur, seulement plus fatigué.';
  if (avant === 2) return 'C\'est la répétition du grand jour. Tu cours longtemps au rythme de Rome, mais moins longtemps que dimanche dernier : tes jambes commencent à se reposer.';
  if (avant === 3) return 'C\'est ta plus longue course avant Rome. Trois semaines avant, c\'est le bon moment : tu as le temps de récupérer sans perdre ce que tu as gagné.';
  if (avant === 5) return 'Elle est plus courte cette semaine, pour laisser ton corps récupérer.';
  return `C'est la séance la plus importante de la semaine : elle apprend à ton corps à tenir longtemps.${blocs ? ' À la fin, tes jambes sont fatiguées, et c\'est là que tu passes au rythme de Rome.' : ''} Si tu ne dois en faire qu'une, fais celle-là.`;
}

const TRIATHLON: Record<Exclude<TypeSeance, 'marathon' | 'half'>, string> = {
  footing: 'Quelques kilomètres faciles, pour ne pas perdre l\'habitude de courir.',
  fractionne: 'De courtes minutes rapides, pour garder des jambes vives.',
  allure_semi: 'Courir un peu plus vite, par petits morceaux. Ensuite, le reste paraît plus facile.',
  allure_marathon: 'Un rythme régulier, que tu connais bien depuis Rome.',
  longue: 'Elle garde l\'endurance que tu as gagnée pour Rome, sans refaire un marathon.',
  natation: 'Les 1 900 mètres du triathlon se préparent petit à petit. Chaque semaine, tu nages un peu plus loin sans t\'arrêter.',
  natation_series: 'Des petites distances, avec du repos entre chaque. Tu nages mieux et tu te fatigues moins.',
  eau_libre: 'Dans un lac, il n\'y a ni ligne au fond ni bord pour s\'accrocher. Mieux vaut s\'y habituer avant le grand jour.',
  velo_facile: 'Des kilomètres faciles, pour habituer tes jambes au vélo sans les fatiguer.',
  velo_intensite: 'Un peu plus fort, par petits morceaux. Ensuite, la vitesse du triathlon paraît plus facile.',
  velo_long: 'Le vélo dure la moitié du triathlon : c\'est la sortie la plus importante de la semaine.',
  brick: 'Courir juste après le vélo surprend toujours. Plus tu l\'essaies, mieux ça se passe le jour du triathlon.',
};

/** Pourquoi cette séance, cette semaine-là. */
export function pourquoi(s: Seance): string {
  const i = infoSemaine(Number(s.id.slice(1, 3)));
  if (s.type === 'marathon' || s.type === 'half') return 'Tout ce que tu as fait jusqu\'ici mène à ce jour. Pars doucement, et profite.';
  if (i.phase === 'C') return TRIATHLON[s.type];
  if (i.phase === 'B') {
    return s.sport === 'course' ? 'On réveille les jambes, très lentement. Il n\'y a rien à gagner à se presser.'
      : 'Bouger un peu, sans choc, aide à récupérer. Si tu préfères te reposer, repose-toi.';
  }
  const { avant } = i;
  switch (s.type) {
    case 'longue': return longueVersRome(avant, s.etapes.length > 1);
    case 'allure_semi': return 'Tu cours un peu plus vite que le rythme de Rome, par petits morceaux. Ensuite, le rythme de Rome te paraît plus facile.';
    case 'fractionne': return 'Des minutes rapides et courtes, pour garder des jambes vives. Pour courir un marathon en 4 h 15, tenir longtemps compte plus que courir vite : il y en a donc très peu.';
    case 'allure_marathon': return avant === 1 ? 'Un petit rappel du rythme de Rome, pour l\'avoir bien en tête.'
      : 'Cette semaine, la longue course est très longue. On reste donc au rythme de Rome, sans aller plus vite.';
    case 'velo_facile': return `C'est comme un footing tranquille, mais sans les chocs : ton cœur travaille, tes jambes ne tapent pas sur la route.${s.jour === 2 ? ' Il est placé au milieu de la semaine, loin de la longue course.' : ''}${avant === 3 ? ' Il est court, parce que la course de dimanche est la plus longue.' : ''}`;
    case 'natation': return `${s.jour === 0 && i.numPhase > 1 ? 'Hier, tu as couru longtemps. ' : ''}Dans l'eau, ton corps est porté : tes jambes se reposent tout en bougeant. Et tu gardes l'habitude de nager pour le triathlon.`;
    default:
      if (avant === 0) return 'Juste de quoi garder les jambes en éveil. Ce n\'est plus le moment de s\'entraîner.';
      if (s.cle === 'qualite') return 'Rien de dur cette semaine. Les petites accélérations gardent seulement les jambes en éveil.';
      return 'Courir lentement construit l\'endurance sans te fatiguer. C\'est pour ça que presque tout le programme se court à cette vitesse.';
  }
}
