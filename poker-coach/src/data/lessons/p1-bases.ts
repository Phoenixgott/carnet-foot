/** Leçons « Les bases » — propriétaire : agent C1 (réexportées par part1.ts). */
import type { Lesson } from "../../core/types";

export const LESSONS_P1_BASES: Lesson[] = [
  {
    id: "bases-regles",
    category: "bases",
    level: 1,
    title: "Le Texas Hold'em en 5 minutes",
    summary: "Les règles et le déroulement complet d'un coup, des blindes à l'abattage.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Au Texas Hold'em, chaque joueur reçoit **2 cartes cachées** : ses cartes privatives. Ensuite, **5 cartes communes** sont posées face visible au centre : c'est le **tableau**. À la fin, chacun fait la meilleure main possible de **5 cartes**, en prenant n'importe lesquelles parmi ses 2 cartes et les 5 du tableau.",
      },
      {
        type: "p",
        text: "**No Limit** veut dire que tu peux miser tout ton tapis (tous tes jetons) à n'importe quel moment. Le but : gagner le **pot**, c'est-à-dire tout l'argent misé pendant le coup.",
      },
      { type: "h", text: "Avant les cartes : le bouton et les blindes" },
      {
        type: "list",
        items: [
          "Le **bouton** indique le donneur (fictif en ligne). Il avance d'une place vers la gauche à chaque coup.",
          "Le joueur à gauche du bouton pose la **petite blinde** (SB), le suivant la **grosse blinde** (BB). Ce sont des mises obligatoires qui lancent l'action.",
          "Exemple en ligne : une table « 0,02/0,05 € », c'est une petite blinde de 0,02 € et une grosse blinde de 0,05 €. Avec 5 € devant toi, tu as **100 BB** (100 grosses blindes).",
          "On compte souvent en **BB** plutôt qu'en euros : les conseils marchent alors à toutes les limites.",
        ],
      },
      { type: "h", text: "Les 4 tours d'enchères" },
      {
        type: "steps",
        items: [
          "**Préflop** : chacun reçoit 2 cartes. Le joueur à gauche de la grosse blinde parle en premier, la grosse blinde parle en dernier.",
          "**Flop** : 3 cartes communes sont retournées. Nouveau tour d'enchères, en commençant par le premier joueur encore dans le coup à gauche du bouton.",
          "**Turn** : une 4e carte commune. Nouveau tour d'enchères, dans le même ordre.",
          "**River** : la 5e et dernière carte commune. Dernier tour d'enchères.",
          "**Abattage** : s'il reste au moins deux joueurs, on compare les mains. La meilleure main de 5 cartes gagne le pot. En cas d'égalité parfaite, le pot est partagé.",
        ],
      },
      {
        type: "example",
        title: "Un coup complet",
        text: "Tout le monde se couche jusqu'à toi au bouton : tu relances à 0,12 € avec A♥ K♥. La petite blinde se couche, la grosse blinde paie. Flop K♠ 8♥ 3♣ : tu as une **paire de rois**. Elle checke, tu mises 0,10 €, elle paie. Turn J♦, river 2♠ : vous checkez tous les deux. Elle montre K♦ 9♦ : paire de rois aussi, mais ton as bat son 9. Tu gagnes 0,46 €, moins la petite commission de la salle (le rake).",
        cards: "AhKh | Ks8h3cJd2s",
      },
      {
        type: "tip",
        text: "Un coup peut s'arrêter à tout moment : si tout le monde se couche face à une mise, le dernier joueur restant gagne le pot **sans montrer ses cartes**. Beaucoup de pots se gagnent ainsi.",
      },
      {
        type: "warning",
        text: "Les couleurs (pique, cœur, carreau, trèfle) n'ont **aucune valeur** entre elles. Deux mains identiques à la couleur près se partagent le pot.",
      },
    ],
    keyPoints: [
      "2 cartes à toi + 5 cartes communes : la meilleure main de 5 cartes gagne.",
      "4 tours d'enchères (préflop, flop, turn, river), puis l'abattage.",
      "Les blindes sont des mises obligatoires ; on compte les tapis en grosses blindes (BB).",
      "Tu peux gagner un pot sans abattage, si tous les autres se couchent.",
    ],
    quiz: [
      {
        question: "Combien de cartes communes y a-t-il sur le tableau à la fin d'un coup ?",
        choices: ["3", "4", "5", "7"],
        answer: 2,
        explanation: "3 au flop, 1 au turn et 1 à la river : 5 cartes communes.",
      },
      {
        question: "Qui parle en premier avant le flop ?",
        choices: ["La petite blinde", "Le joueur à gauche de la grosse blinde", "Le bouton", "La grosse blinde"],
        answer: 1,
        explanation: "Les blindes ont déjà misé : la parole commence à gauche de la grosse blinde (UTG), et la grosse blinde parle en dernier.",
      },
      {
        question: "Tu joues en 0,02/0,05 € avec 5 € devant toi. Combien de grosses blindes as-tu ?",
        choices: ["20 BB", "50 BB", "100 BB", "250 BB"],
        answer: 2,
        explanation: "5 € ÷ 0,05 € = 100 BB.",
      },
      {
        question: "Peut-on gagner sans utiliser ses propres cartes ?",
        choices: [
          "Non, il faut toujours utiliser ses 2 cartes",
          "Oui, si les 5 cartes du tableau forment ta meilleure main",
          "Seulement en tournoi",
        ],
        answer: 1,
        explanation: "On garde les 5 meilleures cartes parmi les 7. Si le tableau fait mieux que tout, on « joue le tableau » et le pot est souvent partagé.",
      },
    ],
  },
  {
    id: "bases-classement-mains",
    category: "bases",
    level: 1,
    title: "Quelle main bat quelle main ?",
    summary: "Les combinaisons du poker, de la plus forte à la plus faible, et comment départager deux mains proches.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Une main de poker compte toujours **5 cartes**. Voici l'ordre, de la plus forte à la plus faible. Apprends-le par cœur : tout le reste en dépend.",
      },
      {
        type: "table",
        head: ["Main", "Exemple", "Fréquence"],
        rows: [
          ["Quinte flush royale", "A R D V 10 de la même couleur", "0,003 %"],
          ["Quinte flush", "9 8 7 6 5 de la même couleur", "0,03 %"],
          ["Carré", "7 7 7 7 + une carte", "0,17 %"],
          ["Full", "D D D 4 4 (brelan + paire)", "2,6 %"],
          ["Couleur", "5 cartes de la même couleur", "3,0 %"],
          ["Quinte (suite)", "8 7 6 5 4 de couleurs mélangées", "4,6 %"],
          ["Brelan", "9 9 9 + deux cartes", "4,8 %"],
          ["Double paire", "V V 5 5 + une carte", "23,5 %"],
          ["Paire", "A A + trois cartes", "43,8 %"],
          ["Carte haute (hauteur)", "Aucune combinaison", "17,4 %"],
        ],
      },
      {
        type: "p",
        text: "La colonne « Fréquence » indique à quelle fréquence on termine avec cette main en voyant les 7 cartes (2 en main + 5 au tableau). Plus une main est rare, plus elle est forte.",
      },
      {
        type: "example",
        title: "La main parfaite",
        text: "Avec A♥ K♥ et Q♥ J♥ 10♥ au tableau, tu as une **quinte flush royale**. Ne l'attends pas : elle arrive environ 3 fois sur 100 000.",
        cards: "AhKh | QhJhTh3c2d",
      },
      { type: "h", text: "Départager deux mains du même type" },
      {
        type: "list",
        items: [
          "**Paire contre paire** : la paire la plus haute gagne. À paire égale, on compare les autres cartes une par une : c'est le **kicker** (l'accompagnement).",
          "**Double paire** : on compare la paire haute, puis la paire basse, puis la 5e carte.",
          "**Quinte** : la plus haute carte gagne. A-2-3-4-5 (la « roue ») est la plus petite quinte, 10-V-D-R-A la plus grande.",
          "**Couleur** : on compare la plus haute carte de la couleur, puis la suivante, et ainsi de suite.",
          "**Full** : le brelan le plus haut gagne. D D D 2 2 bat V V V A A.",
        ],
      },
      {
        type: "example",
        title: "Le kicker fait la différence",
        text: "Tu as A♥ K♦, ton adversaire A♣ Q♥. Vous avez tous les deux une paire d'as. Ta main : A A R 9 7. La sienne : A A D 9 7. Ton roi bat sa dame : tu gagnes.",
        cards: "AhKd | As9c7d4h2s",
      },
      {
        type: "example",
        title: "On joue le tableau",
        text: "Le tableau forme une quinte de 5 à 9. Ni toi (K♣ 2♦) ni ton adversaire (A♠ 3♦) ne faites mieux : vous jouez tous les deux le tableau et partagez le pot. Un joueur avec un 10 aurait gagné avec une quinte au 10.",
        cards: "Kc2d | 9h8s7d6c5h",
      },
      {
        type: "warning",
        text: "Piège classique : 4 cartes de la même couleur ne font **pas** une couleur, et 4 cartes qui se suivent ne font **pas** une quinte. Il en faut 5. Et une couleur bat une quinte.",
      },
    ],
    keyPoints: [
      "Ordre : quinte flush, carré, full, couleur, quinte, brelan, double paire, paire, carte haute.",
      "À combinaison égale, les cartes restantes (le kicker) départagent.",
      "Égalité parfaite = pot partagé : les couleurs ne départagent jamais.",
      "A-2-3-4-5 est une quinte, la plus petite.",
    ],
    quiz: [
      {
        question: "Quelle main est la plus forte ?",
        choices: ["Une quinte", "Une couleur", "Un brelan", "Une double paire"],
        answer: 1,
        explanation: "La couleur bat la quinte, qui bat le brelan, qui bat la double paire.",
      },
      {
        question: "Tableau : K♠ K♦ 8♣ 5♥ 2♠. Tu as A♣ 9♦, ton adversaire Q♥ Q♣. Qui gagne ?",
        choices: ["Toi, grâce à ton as", "Ton adversaire, avec sa double paire", "Partage"],
        answer: 1,
        explanation: "Il a deux paires : rois (du tableau) et dames. Toi, tu n'as qu'une paire de rois avec un as.",
      },
      {
        question: "Quelle est la plus petite quinte possible ?",
        choices: ["2-3-4-5-6", "A-2-3-4-5", "R-A-2-3-4"],
        answer: 1,
        explanation: "L'as peut valoir 1 pour former A-2-3-4-5. En revanche, R-A-2-3-4 n'est pas une quinte : on ne « tourne » pas autour de l'as.",
      },
      {
        question: "Deux joueurs ont une couleur à cœur : l'une hauteur roi, l'autre hauteur as. Qui gagne ?",
        choices: ["La couleur hauteur as", "La couleur hauteur roi", "Partage, ce sont deux couleurs"],
        answer: 0,
        explanation: "Entre deux couleurs, on compare la plus haute carte, puis la suivante si besoin.",
      },
    ],
  },
  {
    id: "bases-actions",
    category: "bases",
    level: 1,
    title: "Checker, miser, relancer : tes options",
    summary: "Ce que tu peux faire quand c'est à toi de parler, et les règles des mises en No Limit.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Quand c'est ton tour, tes options dépendent d'une seule question : **quelqu'un a-t-il déjà misé dans ce tour d'enchères ?**",
      },
      {
        type: "table",
        head: ["Situation", "Actions possibles"],
        rows: [
          ["Personne n'a misé", "**Checker** ou **miser**"],
          ["Quelqu'un a misé", "**Se coucher**, **suivre** ou **relancer**"],
          ["À tout moment", "**Tapis** : miser tous tes jetons"],
        ],
      },
      {
        type: "list",
        items: [
          "**Checker** : tu passes la parole sans miser. Possible seulement si personne n'a misé dans ce tour.",
          "**Miser** : tu mets de l'argent au milieu. Les autres doivent payer, relancer ou se coucher. Mise minimale : une grosse blinde.",
          "**Suivre** (ou payer) : tu mets la même somme que la mise adverse.",
          "**Relancer** : tu augmentes la mise.",
          "**Se coucher** (passer) : tu abandonnes le coup et ce que tu as déjà misé.",
          "**Tapis** (all-in) : tu mises tout. Personne ne peut te forcer à mettre plus que ce que tu as devant toi.",
        ],
      },
      { type: "h", text: "La relance minimale" },
      {
        type: "p",
        text: "En No Limit, une relance doit augmenter la mise d'**au moins le montant de la dernière mise ou relance**. Il n'y a pas de maximum, à part ton tapis.",
      },
      {
        type: "example",
        title: "Calculer une relance minimale",
        text: "En 0,02/0,05 €, au flop, un joueur mise 0,20 €. La relance minimale est à **0,40 €** (0,20 € de plus). Si un autre joueur relance à 0,60 € (0,40 € de plus), la relance suivante doit aller au moins à **1,00 €**.",
      },
      {
        type: "p",
        text: "Avant le flop, la grosse blinde compte comme une mise. Pour jouer, tu dois au moins **suivre** 0,05 € (on dit « limper ») ou **relancer** à 0,10 € minimum. Si personne ne relance, la grosse blinde peut checker : c'est son « option ».",
      },
      {
        type: "example",
        title: "Le pot secondaire",
        text: "Trois joueurs. Léa a 2 € et fait tapis. Marc et toi, avec 5 € chacun, suivez : le **pot principal** fait 6 €, et Léa ne peut gagner que lui. Ensuite, Marc mise ses 3 € restants et tu suis : ces 6 € forment un **pot secondaire**, que seuls Marc et toi pouvez gagner.",
      },
      {
        type: "tip",
        text: "Le **tapis effectif** est le plus petit des tapis en jeu. Si tu as 10 € et ton adversaire 4 €, vous ne pouvez jouer que 4 € l'un contre l'autre. C'est lui qui compte pour tes décisions.",
      },
      {
        type: "warning",
        text: "En ligne, méfie-toi des cases d'action anticipée (« checker/se coucher » cochée d'avance) et vérifie le montant avant de valider. Une erreur de clic coûte autant qu'une erreur de jugement.",
      },
    ],
    keyPoints: [
      "Personne n'a misé : checker ou miser. Quelqu'un a misé : se coucher, suivre ou relancer.",
      "Une relance augmente la mise d'au moins le montant de la dernière mise ou relance.",
      "Tu ne peux jamais perdre plus que ton tapis ; le surplus forme un pot secondaire.",
      "Le tapis effectif (le plus petit des deux) fixe ce qui est vraiment en jeu.",
    ],
    quiz: [
      {
        question: "Un joueur mise 0,30 € au turn. Quelle est la relance minimale ?",
        choices: ["0,35 €", "0,45 €", "0,60 €", "0,90 €"],
        answer: 2,
        explanation: "Il faut augmenter d'au moins 0,30 € : 0,30 + 0,30 = 0,60 €.",
      },
      {
        question: "Au flop, ton adversaire a misé. Peux-tu checker ?",
        choices: ["Oui", "Non : tu dois te coucher, suivre ou relancer"],
        answer: 1,
        explanation: "Checker n'est possible que si personne n'a misé dans ce tour d'enchères.",
      },
      {
        question: "Tu as 3 €, ton adversaire 8 €. Quel est le tapis effectif ?",
        choices: ["3 €", "5 €", "8 €", "11 €"],
        answer: 0,
        explanation: "C'est le plus petit des deux tapis : tu ne peux pas perdre ni gagner plus de 3 € contre lui.",
      },
      {
        question: "Préflop en 0,02/0,05 €, tout le monde a seulement suivi. Que peut faire la grosse blinde ?",
        choices: ["Elle doit miser", "Checker ou relancer", "Seulement se coucher"],
        answer: 1,
        explanation: "Sa blinde compte comme une mise : si personne n'a relancé, elle peut checker (voir le flop sans payer plus) ou relancer.",
      },
    ],
  },
  {
    id: "position",
    category: "bases",
    level: 1,
    title: "La position, ton premier avantage",
    summary: "Parler en dernier te donne de l'information gratuite : joue plus de mains au bouton, moins en début de parole.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "La **position**, c'est ta place par rapport au bouton. Elle décide de l'ordre de parole. Et au poker, **parler en dernier est un gros avantage** : tu vois ce que font les autres avant de décider.",
      },
      {
        type: "table",
        head: ["Position (6 joueurs)", "Ordre préflop", "Ordre après le flop"],
        rows: [
          ["UTG (premier de parole)", "1er", "3e"],
          ["HJ (hijack)", "2e", "4e"],
          ["CO (cutoff)", "3e", "5e"],
          ["BTN (bouton)", "4e", "**6e : toujours dernier**"],
          ["SB (petite blinde)", "5e", "**1re : toujours première**"],
          ["BB (grosse blinde)", "6e", "2e"],
        ],
      },
      {
        type: "p",
        text: "Être **en position** sur un adversaire, c'est parler après lui au flop, au turn et à la river. Le bouton est en position sur tout le monde ; la petite blinde est **hors de position** face à tout le monde.",
      },
      { type: "h", text: "Ce que la position t'apporte" },
      {
        type: "list",
        items: [
          "**De l'information** : tu sais s'il checke ou mise avant d'agir.",
          "**Le contrôle du pot** : avec une main moyenne, tu peux checker derrière et voir la carte suivante gratuitement.",
          "**Des bluffs qui marchent mieux** : quand ton adversaire checke, il montre souvent de la faiblesse.",
          "**Plus de valeur** : avec une grosse main, tu choisis ta mise après avoir vu sa réaction.",
        ],
      },
      {
        type: "p",
        text: "Autre raison de jouer serré en début de parole : quand tu ouvres depuis UTG, **5 joueurs** parlent encore après toi, et l'un d'eux a peut-être une grosse main. Depuis le bouton, il n'en reste que 2 : les blindes. Repère : environ **15 %** des mains ouvertes en UTG, **plus de 40 %** au bouton.",
      },
      {
        type: "example",
        title: "Même main, deux positions",
        text: "Avec K♥ J♣ (KJo) : au bouton, quand tout le monde s'est couché, relance sans hésiter. En UTG, passe : si on te relance, tu seras souvent dominé (par AK, KQ, AJ) et hors de position.",
        cards: "KhJc",
      },
      {
        type: "tip",
        text: "Au bouton, sois actif : c'est la place la plus rentable de la table. Dans les blindes, tu perdras de l'argent sur le long terme, c'est normal (tu paies des mises obligatoires) : le but est d'y **perdre le moins possible**.",
      },
      {
        type: "warning",
        text: "Ne joue pas ta petite blinde « parce que tu as déjà mis 0,02 € ». Cet argent n'est plus à toi. Hors de position pendant tout le coup, la petite blinde est la pire place de la table.",
      },
    ],
    keyPoints: [
      "Après le flop, le bouton parle toujours en dernier, la petite blinde toujours en premier.",
      "Être en position = information, contrôle du pot et bluffs plus efficaces.",
      "Joue serré en début de parole (≈ 15 % des mains en UTG), large au bouton (plus de 40 %).",
      "Les blindes perdent de l'argent sur le long terme : le but est d'y perdre le moins possible.",
    ],
    quiz: [
      {
        question: "Quelle position parle en dernier après le flop ?",
        choices: ["UTG", "Le bouton", "La grosse blinde"],
        answer: 1,
        explanation: "Le bouton parle toujours en dernier après le flop : c'est la meilleure place de la table.",
      },
      {
        question: "Pourquoi jouer moins de mains en UTG qu'au bouton ?",
        choices: [
          "Les blindes coûtent plus cher en UTG",
          "5 joueurs parlent après toi et tu seras souvent hors de position",
          "Ce n'est pas vrai, la position ne compte pas",
        ],
        answer: 1,
        explanation: "Plus il reste de joueurs derrière toi, plus l'un d'eux risque d'avoir une grosse main ; et tu joueras souvent le coup en parlant avant eux.",
      },
      {
        question: "Après le flop, qui parle en premier entre la petite et la grosse blinde ?",
        choices: ["La petite blinde", "La grosse blinde"],
        answer: 0,
        explanation: "Après le flop, la parole commence à gauche du bouton : la petite blinde parle la première.",
      },
      {
        question: "Au bouton avec une main moyenne, ton adversaire checke au turn. Quel avantage as-tu ?",
        choices: [
          "Aucun",
          "Tu peux checker derrière et voir la river gratuitement",
          "Tu dois obligatoirement miser",
        ],
        answer: 1,
        explanation: "En position, tu contrôles la taille du pot : checker derrière t'offre la river gratuitement, et personne ne peut te check-raiser.",
      },
    ],
  },
  {
    id: "bases-serre-agressif",
    category: "bases",
    level: 1,
    title: "Jouer peu, mais jouer fort",
    summary: "Pourquoi le style serré-agressif est le meilleur point de départ pour progresser aux petites limites.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Il y a **deux façons de gagner un pot** : avoir la meilleure main à l'abattage, ou faire coucher tout le monde. Quand tu mises ou relances, tu as les deux. Quand tu te contentes de suivre, tu n'as que la première.",
      },
      {
        type: "table",
        head: ["Style", "Mains jouées", "Façon de jouer"],
        rows: [
          ["Serré-passif (« le roc »)", "Peu", "Suit beaucoup, mise rarement : facile à lire"],
          ["Large-passif (« la station »)", "Beaucoup", "Paie tout jusqu'à la river : perd souvent gros"],
          ["Large-agressif", "Beaucoup", "Mise et relance sans arrêt : très risqué pour un débutant"],
          ["**Serré-agressif**", "Peu (≈ 1 sur 5)", "Relance quand il joue : le plus simple pour progresser"],
        ],
      },
      { type: "h", text: "Pourquoi « serré » ?" },
      {
        type: "list",
        items: [
          "Tes mains de départ sont meilleures que celles des joueurs qui jouent tout : tu pars souvent devant.",
          "Tu évites les mains **dominées** (R-7 contre R-D) : quand tu touches ton roi, tu perds quand même.",
          "Tes décisions après le flop sont plus simples : tu as plus souvent une vraie main.",
        ],
      },
      { type: "h", text: "Pourquoi « agressif » ?" },
      {
        type: "list",
        items: [
          "Deux cartes non appariées ne touchent au moins une paire au flop que **32 %** du temps : environ **2 fois sur 3**, on rate. Ton adversaire aussi : si tu mises, il se couchera souvent.",
          "Avec tes bonnes mains, miser **construit le pot** : tu gagnes plus quand tu es devant.",
          "Tu prends l'**initiative** : c'est toi qui poses les questions, l'adversaire doit trouver les réponses.",
        ],
      },
      {
        type: "example",
        title: "Suivre ou relancer ?",
        text: "Un joueur a limpé (payé 0,05 €), tu es au bouton avec A♥ Q♦. Si tu suis, 3 ou 4 joueurs verront le flop et ta main perdra de sa valeur. Si tu relances à 0,20 € (3 BB + 1 BB par limper), tu joueras souvent à deux, en position, avec la meilleure main et l'initiative.",
        cards: "AhQd",
      },
      {
        type: "tip",
        text: "Repère pour une table à 6 : joue environ **20 à 25 % des mains**, et entre presque toujours dans le coup **en relançant**, pas en payant la grosse blinde.",
      },
      {
        type: "warning",
        text: "Agressif ne veut pas dire « miser tout le temps ». L'agressivité doit être **choisie** : bonnes mains, bonnes positions, bons adversaires. Et même en jouant bien, tu perdras des sessions : c'est la variance.",
      },
    ],
    keyPoints: [
      "Miser ou relancer te donne deux façons de gagner ; suivre, une seule.",
      "Joue peu de mains (≈ 20-25 % à 6 joueurs) et entre dans les coups en relançant.",
      "Deux cartes non appariées ratent le flop environ 2 fois sur 3 : l'agressivité est récompensée.",
      "Le style serré-agressif réduit les erreurs coûteuses ; il ne supprime pas la variance.",
    ],
    quiz: [
      {
        question: "Quelles sont les deux façons de gagner un pot ?",
        choices: [
          "Avoir la meilleure main à l'abattage ou faire coucher tout le monde",
          "Miser le premier ou miser le plus",
          "Avoir un as ou une paire",
        ],
        answer: 0,
        explanation: "Miser ou relancer te donne accès aux deux ; suivre ne te laisse que l'abattage.",
      },
      {
        question: "Avec deux cartes non appariées, à quelle fréquence touches-tu au moins une paire au flop ?",
        choices: ["Environ 1 fois sur 3", "Environ 1 fois sur 2", "Environ 9 fois sur 10"],
        answer: 0,
        explanation: "Environ 32 % du temps. Le reste du temps, tu rates… et ton adversaire aussi, souvent.",
      },
      {
        question: "Quel joueur a un style « large-passif » ?",
        choices: [
          "Il joue peu de mains et relance souvent",
          "Il joue beaucoup de mains et paie presque tout",
          "Il ne joue que les paires",
        ],
        answer: 1,
        explanation: "La « station » joue trop de mains et paie trop : c'est le profil le plus fréquent aux petites limites.",
      },
      {
        question: "Pourquoi éviter K♣ 7♦ face à une relance ?",
        choices: [
          "Quand tu touches ton roi, l'adversaire a souvent un roi avec un meilleur kicker",
          "Parce que le 7 porte malheur",
          "Parce qu'on ne peut jamais faire de quinte avec",
        ],
        answer: 0,
        explanation: "C'est une main dominée : face à AK, KQ ou KJ, toucher ta paire te fait perdre de gros pots.",
      },
    ],
  },
];
