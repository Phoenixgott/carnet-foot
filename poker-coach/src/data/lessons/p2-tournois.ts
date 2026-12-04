/** Leçons « tournois » — propriétaire : agent C2. */
import type { Lesson } from "../../core/types";

export const LESSONS_TOURNOIS: Lesson[] = [
  {
    id: "tournois-phases",
    category: "tournois",
    level: 1,
    title: "Les phases d'un tournoi et ton tapis en BB",
    summary: "Compte ton tapis en grosses blindes : c'est lui qui dicte ta stratégie à chaque phase du tournoi.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "En tournoi, tout le monde commence avec le même nombre de jetons. Les **blindes augmentent** à intervalles réguliers. Si tu ne gagnes pas de coups, ton tapis vaut donc de moins en moins.",
      },
      { type: "h", text: "Compte ton tapis en grosses blindes (BB)" },
      {
        type: "p",
        text: "Le nombre de jetons ne veut rien dire tout seul. Ce qui compte, c'est **combien de grosses blindes** tu as. Divise ton tapis par la grosse blinde.",
      },
      {
        type: "example",
        title: "Calcul rapide",
        text: "Tu as **15 000 jetons** et les blindes sont à 300/600. 15 000 ÷ 600 = **25 BB**. Au niveau suivant (400/800), ce même tapis ne vaut plus que **18,75 BB**, sans que tu aies joué un seul coup.",
      },
      { type: "h", text: "Les grandes phases" },
      {
        type: "table",
        head: ["Phase", "Ce qui se passe", "Ton plan"],
        rows: [
          ["Début", "Tapis profonds, petites blindes", "Joue serré et solide, cherche les gros pots avec tes grosses mains"],
          ["Milieu", "Les antes arrivent, les tapis fondent", "Vole plus souvent les blindes, surtout en fin de parole"],
          ["Bulle", "Il reste une élimination avant les places payées", "Le gros tapis attaque, les tapis moyens évitent les risques inutiles"],
          ["Places payées", "Chaque élimination fait monter les gains", "Continue à jouer pour la gagne, pas seulement pour monter d'une place"],
          ["Table finale", "Gros écarts de prix entre les places", "Adapte-toi aux tapis de chacun (voir la leçon dédiée)"],
        ],
      },
      {
        type: "p",
        text: "L'**ante** est une petite mise forcée qui s'ajoute aux blindes (sur beaucoup de tournois, c'est la grosse blinde qui la paie pour toute la table). Il y a plus de jetons au milieu dès le début du coup : voler les blindes rapporte plus, donc tu dois jouer un peu plus de mains.",
      },
      {
        type: "table",
        head: ["Ton tapis", "Style de jeu conseillé"],
        rows: [
          ["Plus de 40 BB", "Jeu « normal » : relances classiques, jeu après le flop"],
          ["25 à 40 BB", "Moins de mains spéculatives (petites paires, connecteurs), plus de relances pour voler"],
          ["15 à 25 BB", "Relance ou tapis ; sur-relance à tapis possible contre les voleurs"],
          ["Moins de 15 BB", "Surtout **tapis ou passe**"],
          ["Moins de 8 BB", "Urgence : fais tapis avec beaucoup de mains avant qu'il ne soit trop tard"],
        ],
      },
      {
        type: "tip",
        text: "Avant chaque coup, regarde deux chiffres : **ton tapis en BB** et **celui de ton adversaire**. Le plus petit des deux, le **tapis effectif**, est celui qui compte vraiment : c'est le maximum que vous pouvez vous prendre dans le coup.",
      },
      {
        type: "warning",
        text: "Jouer serré ne veut pas dire ne rien faire. Si tu ne voles jamais de blindes, la hausse des blindes te fera passer en zone de danger sans avoir rien tenté.",
      },
    ],
    keyPoints: [
      "Ton tapis se mesure en **grosses blindes**, pas en jetons.",
      "Les blindes montent : sans gain, ton tapis en BB fond à chaque niveau.",
      "Le **tapis effectif** (le plus petit des deux) guide tes décisions.",
      "Sous environ 15 BB, passe en mode **tapis ou passe**.",
    ],
    quiz: [
      {
        question: "Tu as 12 000 jetons, les blindes sont à 200/400. Combien de BB as-tu ?",
        choices: ["12 BB", "30 BB", "60 BB", "120 BB"],
        answer: 1,
        explanation: "12 000 ÷ 400 = 30 BB. On divise toujours par la grosse blinde.",
      },
      {
        question: "Tu as 50 BB, ton adversaire 20 BB. Quel est le tapis effectif ?",
        choices: ["50 BB", "35 BB", "20 BB", "70 BB"],
        answer: 2,
        explanation: "Le tapis effectif est le plus petit des deux : dans ce coup, tu ne peux pas gagner ou perdre plus de 20 BB contre lui.",
      },
      {
        question: "Pourquoi l'arrivée des antes pousse-t-elle à jouer plus de mains ?",
        choices: [
          "Parce que les cartes deviennent meilleures",
          "Parce qu'il y a plus de jetons à gagner au milieu avant même de jouer",
          "Parce que les autres jouent forcément plus serré",
          "Parce que le tournoi va bientôt finir",
        ],
        answer: 1,
        explanation: "Avec les antes, le pot de départ est plus gros. Voler les blindes rapporte plus, donc tenter plus souvent devient rentable.",
      },
    ],
  },
  {
    id: "tournois-petit-tapis",
    category: "tournois",
    level: 2,
    title: "Jouer à petit tapis : tapis ou passe",
    summary: "Sous environ 15 BB, faire tapis ou passer est la façon la plus simple et la plus solide de jouer.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Quand ton tapis descend sous **environ 15 BB**, tu n'as plus assez de jetons pour relancer puis jouer après le flop. Une relance normale engage déjà une grosse part de ton tapis.",
      },
      { type: "h", text: "Pourquoi faire tapis plutôt que relancer ?" },
      {
        type: "list",
        items: [
          "**Tu mets la pression** : l'adversaire doit risquer gros pour te payer. Il passe souvent, et tu gagnes les blindes et les antes sans voir le flop.",
          "**Tu ne te fais jamais sortir du coup** : si tu relances petit et qu'on te sur-relance, tu dois souvent passer après avoir perdu une partie de tes jetons.",
          "**Tu évites les décisions difficiles** après le flop avec un petit tapis.",
          "**Tu vois les 5 cartes** quand on te paie : ta main a toujours sa chance jusqu'au bout.",
        ],
      },
      { type: "h", text: "Ce qui fait varier ta décision" },
      {
        type: "list",
        items: [
          "**Ta position** : plus il reste de joueurs derrière toi, plus il te faut une main forte. Au bouton ou en petite blinde, tu peux faire tapis avec beaucoup de mains.",
          "**Ton tapis** : plus il est petit, plus tu dois être large. À 5 BB, en petite blinde quand tout le monde a passé, tu fais tapis avec une grande majorité de mains.",
          "**Les joueurs derrière toi** : un gros tapis qui paie souvent mérite plus de prudence qu'un joueur serré.",
          "**Les antes** : elles grossissent le pot, donc tu peux faire tapis un peu plus large.",
        ],
      },
      {
        type: "example",
        title: "Au bouton avec 10 BB",
        text: "Tout le monde passe jusqu'à toi. Tu as **as-sept dépareillé** et 10 BB. C'est un **tapis** clair : un as est une main forte quand il ne reste que trois joueurs, et tu gagnes souvent les blindes tout de suite.",
        cards: "As7d",
      },
      {
        type: "example",
        title: "Premier de parole avec 10 BB",
        text: "Tu as **valet-huit dépareillé** et il reste huit joueurs derrière toi. **Passe** : l'un d'eux aura souvent une meilleure main et te paiera.",
        cards: "Jc8h",
      },
      {
        type: "example",
        title: "En petite blinde avec 8 BB",
        text: "Tout le monde passe, il ne reste que la grosse blinde. Avec **roi-cinq dépareillé**, fais **tapis** : face à un seul joueur, cette main est au-dessus de la moyenne.",
        cards: "Kd5s",
      },
      {
        type: "tip",
        text: "Pour connaître les mains exactes, ouvre l'outil **Tapis ou passe** de l'app. Choisis ta position et ton tapis : il te montre avec quelles mains faire tapis, et avec lesquelles payer un tapis. Entraîne-toi **hors des tables**, puis joue de mémoire.",
      },
      {
        type: "p",
        text: "Attention : il faut une main **plus forte pour payer un tapis que pour le faire**. Celui qui fait tapis le premier peut gagner de deux façons : l'adversaire passe, ou il gagne à l'abattage. Celui qui paie n'a plus que la deuxième.",
      },
      {
        type: "warning",
        text: "N'attends pas une grosse paire en regardant ton tapis fondre. Plus tu attends, moins ton tapis fait peur et moins les autres passent. Saisis les bonnes occasions tant que ton tapis pèse encore.",
      },
    ],
    keyPoints: [
      "Sous environ **15 BB**, joue surtout **tapis ou passe**.",
      "Plus tu es proche du bouton, plus ta liste de mains pour faire tapis s'élargit.",
      "Il faut une main **plus forte pour payer** un tapis que pour le faire.",
      "L'outil **Tapis ou passe** de l'app donne les mains exactes : étudie-le hors des tables.",
    ],
    quiz: [
      {
        question: "Tu as 9 BB au bouton, tout le monde a passé, et tu as as-quatre dépareillé. Que fais-tu ?",
        choices: ["Je passe", "Je relance à 2 BB", "Je fais tapis", "Je paie juste la grosse blinde (limp)"],
        answer: 2,
        explanation: "Avec 9 BB au bouton, un as est une main de tapis. Relancer petit te mettrait en difficulté si on te sur-relance.",
      },
      {
        question: "Pourquoi faut-il une main plus forte pour payer un tapis que pour le faire ?",
        choices: [
          "Parce que payer coûte plus cher",
          "Parce qu'en payant, tu ne peux plus gagner en faisant passer l'adversaire",
          "Parce que les règles l'imposent",
          "Ce n'est pas vrai",
        ],
        answer: 1,
        explanation: "Celui qui fait tapis gagne aussi quand l'adversaire passe. Celui qui paie ne gagne que s'il a la meilleure main à la fin.",
      },
      {
        question: "Où peux-tu faire tapis avec le plus de mains ?",
        choices: ["Premier de parole", "Au milieu de la table", "En petite blinde quand tout le monde a passé", "C'est pareil partout"],
        answer: 2,
        explanation: "En petite blinde, il ne reste qu'un joueur derrière toi : la grosse blinde. Elle aura rarement une main assez forte pour payer.",
      },
    ],
  },
  {
    id: "tournois-bulle-icm",
    category: "tournois",
    level: 2,
    title: "La bulle et l'ICM expliqués simplement",
    summary: "Près des places payées, perdre ton tapis coûte plus cher que le doubler ne rapporte.",
    minutes: 7,
    blocks: [
      {
        type: "p",
        text: "La **bulle**, c'est le moment où il ne reste plus qu'une élimination avant les places payées. Exemple : 100 places payées et 101 joueurs restants. Le joueur éliminé à ce moment repart **sans rien**.",
      },
      { type: "h", text: "L'idée clé : un jeton perdu vaut plus qu'un jeton gagné" },
      {
        type: "p",
        text: "En cash game, un jeton vaut toujours son prix en euros. En tournoi, non. Si tu doubles ton tapis, tu ne doubles pas tes gains espérés. Mais si tu perds ton tapis, tu perds **tout**. L'**ICM** est un modèle qui calcule ce que vaut ton tapis en argent, selon les tapis de chacun et les prix.",
      },
      {
        type: "example",
        title: "Sit & go, 3 joueurs restants",
        text: "Prix : 50 € au 1er, 30 € au 2e, 20 € au 3e. Les trois joueurs ont le même tapis : chacun « vaut » environ **33,33 €**. Si tu gagnes un tapis contre un adversaire, il finit 3e et tu as les deux tiers des jetons : tu vaux environ **43,33 €** (+10 €). Si tu perds, tu finis 3e : **20 €** (−13,33 €). Tu risques plus que ce que tu peux gagner.",
      },
      {
        type: "p",
        text: "Résultat : ici, il te faut environ **57 % de chances de gagner** pour que payer un tapis soit rentable (sans compter les blindes), contre 50 % en cash game. Des mains « correctes » deviennent des mains à jeter.",
      },
      { type: "h", text: "Comment jouer la bulle" },
      {
        type: "table",
        head: ["Ton tapis", "Ton plan à la bulle"],
        rows: [
          ["Gros tapis", "Attaque : relance souvent, surtout contre les tapis moyens qui ont peur de sauter"],
          ["Tapis moyen", "Évite les gros coups contre plus gros que toi ; continue à voler les petits tapis"],
          ["Petit tapis", "Fais tapis le premier avec les bonnes mains ; paie rarement"],
          ["Tout petit tapis", "Regarde les autres petits tapis : si l'un d'eux va sauter avant toi, passer un peu plus peut te faire entrer dans les places payées"],
        ],
      },
      {
        type: "tip",
        text: "Beaucoup de joueurs ont peur de la bulle et passent trop. Si tu as un tapis correct, **relance plus souvent** : tu gagneras beaucoup de blindes sans combat.",
      },
      {
        type: "warning",
        text: "En tournoi multi-tables, la plus petite place payée rapporte souvent peu par rapport au premier prix. Ne joue pas **seulement** pour entrer dans l'argent : l'essentiel des gains se trouve en haut du classement.",
      },
      { type: "h", text: "Où l'ICM compte le plus" },
      {
        type: "list",
        items: [
          "**Sit & go** : peu de places payées et de gros écarts entre elles.",
          "**Table finale** : chaque place gagnée rapporte nettement plus.",
          "**Satellites** : toutes les places qualifiantes valent la même chose, l'ICM y est extrême (voir la leçon sur les formats).",
          "**Début de tournoi** : l'ICM compte très peu, joue pour accumuler des jetons.",
        ],
      },
    ],
    keyPoints: [
      "À la bulle, **perdre ton tapis coûte plus cher** que le doubler ne rapporte.",
      "Pour payer un tapis près des places payées, il te faut **plus de 50 %** de chances de gagner.",
      "Avec un gros tapis, **attaque** les joueurs qui ont peur de sauter.",
      "Ne joue pas que pour la plus petite place payée : les gros prix sont en haut.",
    ],
    quiz: [
      {
        question: "Qu'est-ce que la bulle ?",
        choices: [
          "La première main du tournoi",
          "Le moment où il reste une élimination avant les places payées",
          "La pause entre deux niveaux",
          "Le tapis du plus gros joueur",
        ],
        answer: 1,
        explanation: "À la bulle, le prochain éliminé ne touche rien, alors que tous les autres seront payés.",
      },
      {
        question: "Sit & go, 3 joueurs restants, prix 50/30/20 €, tapis égaux. Pourquoi payer un tapis à 50/50 est-il une mauvaise affaire ?",
        choices: [
          "Parce que le donneur favorise les gros tapis",
          "Parce que tu risques environ 13 € pour en gagner environ 10",
          "Parce qu'à 3 joueurs on ne doit jamais payer",
          "Parce que les jetons valent plus en fin de tournoi",
        ],
        answer: 1,
        explanation: "Tu passes de 33,33 € à 43,33 € si tu gagnes (+10 €), mais à 20 € si tu perds (−13,33 €). À 50/50, tu perds de l'argent en moyenne.",
      },
      {
        question: "Tu as le plus gros tapis à la bulle. Quelle stratégie est la plus logique ?",
        choices: [
          "Ne plus jouer aucune main",
          "Attaquer souvent les tapis moyens qui ont peur de sauter",
          "Payer tous les tapis",
          "Faire tapis à chaque main",
        ],
        answer: 1,
        explanation: "Les tapis moyens ne peuvent pas se permettre de payer sans très grosse main. Tes relances passent souvent.",
      },
      {
        question: "Quand l'ICM compte-t-il le moins ?",
        choices: ["En début de tournoi", "À la bulle", "En table finale", "En fin de satellite"],
        answer: 0,
        explanation: "Loin des places payées, un jeton gagné vaut presque autant qu'un jeton perdu : on joue pour accumuler.",
      },
    ],
  },
  {
    id: "tournois-table-finale",
    category: "tournois",
    level: 3,
    title: "Bien jouer la table finale",
    summary: "Gros écarts de prix, moins de joueurs et tapis très différents : la table finale demande d'adapter ton jeu à chaque coup.",
    minutes: 7,
    blocks: [
      {
        type: "p",
        text: "Tu es à la table finale : bravo ! Ici, chaque élimination fait monter tes gains, et l'écart entre les places peut être important. Trois choses changent : la **pression des prix**, le **nombre de joueurs** et les **écarts de tapis**.",
      },
      { type: "h", text: "1. Regarde la table avant tes cartes" },
      {
        type: "steps",
        items: [
          "Repère les **petits tapis** : qui risque de sauter bientôt ?",
          "Repère les **gros tapis** : qui peut t'éliminer, et qui peux-tu éliminer ?",
          "Regarde le **tableau des prix** : de combien monte le gain à chaque place ?",
          "Ensuite seulement, décide quoi faire de ta main.",
        ],
      },
      { type: "h", text: "2. Le tapis moyen est sous pression" },
      {
        type: "p",
        text: "Quand un tout petit tapis est sur le point de sauter, les tapis moyens ont intérêt à **éviter les gros coups**. Laisse le petit tapis sauter : tu monteras d'une place sans rien risquer. Paie un tapis seulement avec une main nettement plus forte que d'habitude.",
      },
      {
        type: "example",
        title: "Payer ou pas ?",
        text: "Il reste 6 joueurs. Tu as 20 BB, un joueur n'a plus que 2 BB. Le plus gros tapis fait tapis depuis le cutoff, tu as **as-valet dépareillé**. En cash game, payer serait correct. Ici, **passer** se défend très bien : si tu perds, tu sautes avant le petit tapis et tu perds plusieurs places de gains.",
        cards: "AhJc",
      },
      { type: "h", text: "3. Moins de joueurs, plus de mains jouées" },
      {
        type: "p",
        text: "À 6, 5 ou 4 joueurs, les blindes reviennent plus vite et il y a moins d'adversaires pour avoir une grosse main. Les mains moyennes prennent de la valeur : **ouvre plus large** qu'à une table pleine, surtout au bouton et en petite blinde.",
      },
      { type: "h", text: "4. Le tête-à-tête final" },
      {
        type: "p",
        text: "À deux, tu paies une blinde à chaque coup. Joue **beaucoup de mains** : n'importe quel as, la plupart des rois, les paires, les cartes qui se suivent. L'agressivité gagne beaucoup de petits pots, et ce sont eux qui font souvent la différence.",
      },
      {
        type: "tip",
        text: "Le gros tapis a un énorme avantage : il peut mettre la pression en mettant moins son tournoi en danger. Si c'est toi, **relance souvent** contre les tapis moyens. Si ce n'est pas toi, évite de l'affronter sans grosse main.",
      },
      {
        type: "warning",
        text: "Ne te contente pas de « monter d'une place ». Une place de plus rapporte un peu ; gagner le tournoi rapporte beaucoup plus. Quand l'occasion est bonne, prends ton risque.",
      },
    ],
    keyPoints: [
      "Avant chaque coup, regarde **les tapis et les prix**.",
      "Tapis moyen : **évite les gros coups** quand un petit tapis va sauter.",
      "Moins il y a de joueurs, **plus tu ouvres large**.",
      "En tête-à-tête, joue beaucoup de mains et sois agressif.",
    ],
    quiz: [
      {
        question: "À la table finale, un joueur n'a plus que 2 BB. Tu as un tapis moyen. Quelle attitude est la plus sage ?",
        choices: [
          "Attaquer le plus gros tapis",
          "Éviter les gros coups risqués en attendant qu'il saute",
          "Faire tapis à chaque coup",
          "Payer tous les tapis",
        ],
        answer: 1,
        explanation: "Si le petit tapis saute avant toi, tu gagnes une place sans rien risquer. Un gros coup perdu te ferait sauter avant lui.",
      },
      {
        question: "Pourquoi ouvrir plus de mains à 5 joueurs qu'à 9 ?",
        choices: [
          "Parce que les cartes sont différentes",
          "Parce que les blindes reviennent plus vite et qu'il y a moins d'adversaires pour avoir une grosse main",
          "Parce que c'est la règle",
          "Parce que l'ICM n'existe plus",
        ],
        answer: 1,
        explanation: "Moins de joueurs = moins de chances qu'un adversaire ait une grosse main, et des blindes à payer plus souvent.",
      },
      {
        question: "En tête-à-tête, que faut-il faire ?",
        choices: ["Attendre les paires", "Jouer beaucoup de mains avec agressivité", "Toujours suivre", "Toujours faire tapis"],
        answer: 1,
        explanation: "À deux, tu paies une blinde à chaque coup : attendre te ruine. Joue beaucoup de mains, avec agressivité.",
      },
    ],
  },
  {
    id: "tournois-formats",
    category: "tournois",
    level: 1,
    title: "Les formats de tournoi et comment choisir",
    summary: "Freezeout, re-entry, bounty, satellites, sit & go : chaque format a ses règles, son budget et sa part de hasard.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Tous les tournois ne se jouent pas pareil. Avant de t'inscrire, lis le **format** : il change ta stratégie et ton budget.",
      },
      {
        type: "table",
        head: ["Format", "Principe", "À savoir"],
        rows: [
          ["Freezeout", "Une seule entrée : éliminé, c'est fini", "Le plus simple pour débuter"],
          ["Re-entry", "Tu peux te réinscrire après une élimination, pendant l'inscription tardive", "Le coût réel peut être **plusieurs fois** le prix d'entrée"],
          ["Bounty (KO)", "Une prime pour chaque joueur que tu élimines", "Paie un peu plus large quand tu couvres un joueur"],
          ["PKO (KO progressif)", "Le plus souvent, la moitié de la prime gagnée est pour toi, l'autre moitié s'ajoute à ta propre prime", "En fin de tournoi, les gros tapis ont de grosses primes sur la tête"],
          ["Satellite", "Les prix sont des **tickets** pour un tournoi plus cher", "Toutes les places qualifiantes se valent"],
          ["Sit & go", "Démarre dès que toutes les places sont prises", "Court, peu de places payées, l'ICM compte beaucoup"],
          ["Sit & go à prix tiré au sort", "3 joueurs, blindes très rapides, prix aléatoire", "Très forte part de hasard"],
        ],
      },
      { type: "h", text: "Satellites : une stratégie à part" },
      {
        type: "p",
        text: "Dans un satellite, finir premier ou dernier qualifié rapporte **le même ticket**. Quand tu es presque sûr d'être qualifié, passe même avec de très bonnes mains : tu n'as rien à gagner à risquer ton tapis.",
      },
      {
        type: "example",
        title: "Fin de satellite",
        text: "Il reste 11 joueurs pour 10 tickets. Ton tapis est confortable et un joueur n'a plus que 1 BB. Un gros tapis fait tapis devant toi et tu as **une paire de dames**. **Passe** : si tu perds, tu peux sauter ; si tu gagnes, ton ticket n'est pas meilleur. Laisse le petit tapis sauter.",
        cards: "QsQd",
      },
      { type: "h", text: "Bounty : la prime change les calculs" },
      {
        type: "p",
        text: "Quand tu peux éliminer un joueur, sa prime s'ajoute à ce que tu gagnes. Tu peux donc **payer un peu plus large** contre un joueur que tu couvres. Quand c'est lui qui te couvre, il n'y a pas de prime à gagner pour toi dans ce coup : joue normalement.",
      },
      { type: "h", text: "Comment choisir" },
      {
        type: "list",
        items: [
          "**Tu débutes** : freezeouts et sit & go à petit prix, avec des niveaux de blindes assez longs.",
          "**Tu as peu de temps** : sit & go ou tournois rapides, mais accepte plus de hasard.",
          "**Ton budget est serré** : évite les re-entry, ou fixe-toi **une seule entrée** à l'avance.",
          "**Tu rêves d'un gros événement** : passe par les satellites, sans dépasser ton budget.",
        ],
      },
      {
        type: "tip",
        text: "Avant de t'inscrire, regarde trois choses : la **durée des niveaux**, le **tapis de départ** en BB et le **nombre de places payées**. Des niveaux longs et un gros tapis de départ laissent plus de place à la compétence.",
      },
      {
        type: "warning",
        text: "Les formats très rapides à prix tiré au sort sont **les plus aléatoires**. Ils peuvent être amusants, mais les séries de pertes y sont longues. Prévois un budget plus large et ne les vois pas comme un moyen de gagner vite.",
      },
    ],
    keyPoints: [
      "Lis le format avant de t'inscrire : il change ta stratégie.",
      "En **re-entry**, décide à l'avance de ton nombre maximum d'entrées.",
      "En **satellite**, une fois presque qualifié, ne prends plus de risque.",
      "En **bounty**, paie un peu plus large contre un joueur que tu couvres.",
      "Les formats rapides sont les plus aléatoires.",
    ],
    quiz: [
      {
        question: "Satellite à 10 tickets, il reste 11 joueurs et tu es à l'abri. Un gros tapis fait tapis devant toi, tu as une paire de dames. Que fais-tu ?",
        choices: [
          "Je paie, c'est une grosse main",
          "Je passe : je n'ai rien à gagner à risquer mon ticket",
          "Je sur-relance",
          "Ça dépend de la couleur des cartes",
        ],
        answer: 1,
        explanation: "Tous les tickets se valent. Gagner ce coup ne t'apporte presque rien, le perdre peut te coûter ta qualification.",
      },
      {
        question: "Qu'est-ce qu'un tournoi re-entry ?",
        choices: [
          "Un tournoi sans élimination",
          "Un tournoi où l'on peut se réinscrire après avoir été éliminé, pendant une période donnée",
          "Un tournoi réservé aux anciens gagnants",
          "Un tournoi où l'on rachète des jetons à chaque pause",
        ],
        answer: 1,
        explanation: "En re-entry, tu peux repayer l'inscription après une élimination, tant que l'inscription tardive est ouverte. Attention au budget.",
      },
      {
        question: "En tournoi bounty, quand peux-tu payer un peu plus large ?",
        choices: [
          "Quand l'adversaire te couvre",
          "Quand tu couvres l'adversaire et peux gagner sa prime",
          "Jamais",
          "Seulement au premier niveau",
        ],
        answer: 1,
        explanation: "Si tu le couvres, gagner le coup l'élimine et te rapporte sa prime en plus du pot.",
      },
    ],
  },
];
