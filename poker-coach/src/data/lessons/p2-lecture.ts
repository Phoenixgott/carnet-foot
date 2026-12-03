/** Leçons « lecture » (lire ses adversaires) — propriétaire : agent C2. */
import type { Lesson } from "../../core/types";

export const LESSONS_LECTURE: Lesson[] = [
  {
    id: "lecture-types-joueurs",
    category: "lecture",
    level: 1,
    title: "Les types de joueurs et comment les exploiter",
    summary: "Classe chaque adversaire dans une grande famille pour savoir quand miser pour la valeur, quand bluffer et quand te méfier.",
    minutes: 7,
    blocks: [
      {
        type: "p",
        text: "Pour décrire un joueur, deux questions suffisent. **Joue-t-il beaucoup de mains** (large) ou peu (serré) ? **Mise-t-il et relance-t-il souvent** (agressif) ou **se contente-t-il de suivre** (passif) ?",
      },
      {
        type: "table",
        head: ["Type", "Comment le reconnaître", "Comment l'exploiter"],
        rows: [
          ["Serré-passif", "Joue peu de mains, relance rarement", "Vole ses blindes. Quand il relance ou mise gros, crois-le et passe sans grosse main"],
          ["Serré-agressif", "Joue peu de mains, mais les joue fort", "Le plus solide : évite les gros pots contre lui sans très bonne main, cherche plutôt des adversaires plus faibles"],
          ["Large-agressif", "Joue beaucoup de mains et mise souvent", "Laisse-le miser quand tu as une bonne main, paie un peu plus large, bluffe moins"],
          ["« Calling station »", "Paie presque tout, relance rarement", "Ne bluffe jamais. Mise **gros** pour la valeur dès que tu as une bonne main"],
          ["Maniaque", "Relance et mise sans arrêt, fait souvent tapis", "Resserre-toi, attends une bonne main et laisse-le mettre ses jetons"],
          ["Joueur récréatif", "Joue pour s'amuser : trop de mains, entre en payant juste la grosse blinde, paie trop", "Mise pour la valeur, bluffe peu, relance pour l'isoler quand il limpe"],
        ],
      },
      { type: "h", text: "Les repérer sans logiciel" },
      {
        type: "list",
        items: [
          "**Compte les mains qu'il joue** : un joueur qui voit le flop presque à chaque coup est large.",
          "**Regarde les cartes montrées** à l'abattage : avec quoi a-t-il payé, misé, relancé ?",
          "**Écoute ses mises** : prend-il l'initiative, ou se contente-t-il de suivre ?",
          "**Note ce que tu vois** (voir la leçon sur les notes).",
        ],
      },
      {
        type: "example",
        title: "Contre une calling station",
        text: "Tu as **roi-valet** sur un tableau R-8-4-2-9 : tu as la paire de rois. Ton adversaire a payé au flop et au tournant. Contre une calling station, **mise encore à la rivière**, et pas petit : elle paiera souvent avec une paire plus faible.",
        cards: "KhJd | Kc8s4d2h9c",
      },
      {
        type: "tip",
        text: "Ne te trompe pas de cible. Le serré-agressif est souvent le meilleur joueur de la table. Tes gains viennent surtout des **joueurs qui font des erreurs** : récréatifs, calling stations, maniaques.",
      },
      {
        type: "warning",
        text: "Un classement n'est qu'un point de départ. Après une dizaine de mains, tu en sais encore peu. Reste prêt à changer d'avis dès que tu vois de nouvelles cartes.",
      },
    ],
    keyPoints: [
      "Deux axes : **large ou serré**, **agressif ou passif**.",
      "Contre une calling station : **jamais de bluff**, de grosses mises pour la valeur.",
      "Contre un serré-passif : vole ses blindes, crois ses grosses mises.",
      "Contre un maniaque : resserre-toi et laisse-le miser.",
      "Tes gains viennent surtout des joueurs qui font des erreurs.",
    ],
    quiz: [
      {
        question: "Un joueur paie presque toutes les mises mais ne relance presque jamais. Que faut-il éviter contre lui ?",
        choices: ["Miser pour la valeur", "Bluffer", "Jouer en position", "Relancer avant le flop"],
        answer: 1,
        explanation: "Un bluff ne marche que si l'adversaire passe. Une calling station passe très rarement.",
      },
      {
        question: "Un joueur très serré, qui ne relance presque jamais, fait une grosse relance au tournant. Tu as une paire moyenne. Que fais-tu le plus souvent ?",
        choices: ["Je paie, il bluffe sûrement", "Je relance", "Je passe : il a très souvent une grosse main", "Je fais tapis"],
        answer: 2,
        explanation: "Quand un joueur passif devient agressif, c'est presque toujours parce qu'il a une grosse main.",
      },
      {
        question: "Contre un maniaque qui relance sans arrêt, quelle approche est la meilleure ?",
        choices: [
          "Bluffer plus que lui",
          "Te resserrer et le laisser miser quand tu as une bonne main",
          "Payer avec n'importe quelle main",
          "Ne jamais jouer de coup contre lui",
        ],
        answer: 1,
        explanation: "Il mise beaucoup avec des mains faibles : attends une bonne main et laisse-le mettre les jetons au milieu.",
      },
    ],
  },
  {
    id: "lecture-tailles-mise",
    category: "lecture",
    level: 2,
    title: "Lire les tailles de mise",
    summary: "La taille d'une mise te donne des indices sur la main adverse et fixe le prix que tu dois payer.",
    minutes: 7,
    blocks: [
      {
        type: "p",
        text: "Chaque mise envoie deux messages : **ce qu'elle te coûte** (le prix pour suivre) et **ce qu'elle raconte** (la force probable de la main). Apprends à lire les deux.",
      },
      { type: "h", text: "Le prix : quelle équité pour suivre ?" },
      {
        type: "table",
        head: ["Mise adverse", "Équité minimale pour suivre", "Son bluff est rentable s'il fait passer"],
        rows: [
          ["1/3 du pot", "20 %", "25 % du temps"],
          ["1/2 pot", "25 %", "33 % du temps"],
          ["2/3 du pot", "29 %", "40 % du temps"],
          ["Pot", "33 %", "50 % du temps"],
          ["2 fois le pot", "40 %", "67 % du temps"],
        ],
      },
      {
        type: "p",
        text: "Exemple : le pot fait 10 €, l'adversaire mise 5 €. Tu dois payer 5 € pour un pot final de 20 €. Il te faut donc au moins **5 ÷ 20 = 25 %** de chances de gagner.",
      },
      { type: "h", text: "Ce que racontent les mises (aux petites limites)" },
      {
        type: "list",
        items: [
          "**Grosse mise ou sur-mise** (plus que le pot) d'un joueur passif : très souvent une **main forte**. Aux petites limites, peu de joueurs bluffent gros.",
          "**Petite mise** (un quart ou un tiers du pot) au tournant ou à la rivière : souvent une main moyenne qui veut voir l'abattage pas cher, ou un tirage.",
          "**Mise minimum** d'un joueur récréatif : souvent une main faible ou moyenne, parfois un piège maladroit.",
          "**Relance à la rivière** d'un joueur passif : presque toujours une très grosse main.",
        ],
      },
      {
        type: "example",
        title: "La sur-mise à la rivière",
        text: "Tableau D-9-5-2-A. Un joueur passif, qui a seulement suivi jusque-là, mise **deux fois le pot** à la rivière. Tu as **dame-valet** (une paire de dames). Il te faudrait 40 % de chances de gagner, et ce type de joueur bluffe rarement aussi gros. **Passe**.",
        cards: "QdJs | Qh9c5s2dAc",
      },
      {
        type: "tip",
        text: "Note les tailles de mise de chaque joueur avec les cartes qu'il montre. Beaucoup de joueurs récréatifs misent **gros avec leurs grosses mains** et **petit avec leurs mains moyennes**. Une fois repéré, ce schéma vaut de l'or.",
      },
      {
        type: "warning",
        text: "Ces tendances valent pour beaucoup de joueurs aux petites limites, pas pour tous. Un bon joueur utilise les mêmes tailles avec ses bluffs et ses grosses mains. Demande-toi toujours d'abord **à qui** tu as affaire.",
      },
    ],
    keyPoints: [
      "Équité pour suivre = somme à payer ÷ pot final (mise adverse et ton appel compris).",
      "Demi-pot : il te faut **25 %** ; mise de la taille du pot : **33 %**.",
      "Aux petites limites, une **très grosse mise d'un joueur passif** signale souvent une main forte.",
      "Une relance à la rivière d'un joueur passif, c'est presque toujours du solide.",
      "Adapte chaque lecture au **type de joueur**.",
    ],
    quiz: [
      {
        question: "Le pot fait 20 €, ton adversaire mise 10 €. Quelle équité minimale te faut-il pour suivre ?",
        choices: ["10 %", "25 %", "33 %", "50 %"],
        answer: 1,
        explanation: "Tu paies 10 € pour un pot final de 40 € (20 + 10 + 10) : 10 ÷ 40 = 25 %.",
      },
      {
        question: "Ton adversaire mise la taille du pot. Quelle équité te faut-il pour suivre ?",
        choices: ["20 %", "25 %", "33 %", "50 %"],
        answer: 2,
        explanation: "Pot 10 + mise 10 + ton appel 10 = 30. Tu paies 10 : 10 ÷ 30 ≈ 33 %.",
      },
      {
        question: "Aux petites limites, un joueur très passif relance à la rivière. Que signifie le plus souvent ce geste ?",
        choices: ["Un bluff", "Une main très forte", "Une erreur de clic", "Un tirage raté"],
        answer: 1,
        explanation: "Les joueurs passifs relancent rarement, et encore moins en bluff à la rivière. Crois-les.",
      },
    ],
  },
  {
    id: "lecture-indices-en-ligne",
    category: "lecture",
    level: 2,
    title: "Les indices en ligne : timing et actions automatiques",
    summary: "Sans voir tes adversaires, tu peux observer la vitesse de leurs actions et leurs habitudes de mise.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "En ligne, pas de visage ni de mains qui tremblent. Il reste pourtant des indices : **la vitesse** à laquelle un joueur agit et **les boutons** qu'il semble utiliser. Ils sont moins fiables que les mises : sers-t'en pour départager, pas pour décider seul.",
      },
      { type: "h", text: "Le timing" },
      {
        type: "table",
        head: ["Ce que tu vois", "Ce que ça veut souvent dire"],
        rows: [
          ["Check instantané", "Main faible : il avait peut-être coché « check/passe » à l'avance"],
          ["Suivi instantané", "Main moyenne ou tirage : il n'a pas envisagé de relancer"],
          ["Longue réflexion puis simple suivi", "Vraie hésitation : main moyenne"],
          ["Longue réflexion puis grosse mise ou relance", "Chez beaucoup de joueurs récréatifs, souvent une main forte (ils « font du théâtre »)"],
        ],
      },
      { type: "h", text: "Les actions automatiques" },
      {
        type: "p",
        text: "Les logiciels de poker proposent des cases à cocher avant ton tour, comme « check/passe » ou « suivre ». Un joueur qui agit **à l'instant même** où vient son tour les utilise souvent. Une série de checks instantanés montre souvent qu'il a abandonné le coup.",
      },
      {
        type: "p",
        text: "Les **tailles de mise toutes faites** (boutons demi-pot, pot) sont aussi un indice. Un joueur qui utilise toujours le même bouton, sauf avec ses grosses mains, se trahit dès qu'il tape un montant inhabituel.",
      },
      {
        type: "example",
        title: "Le check instantané",
        text: "Tu relances avant le flop avec **as-roi**, la grosse blinde paie. Le flop tombe 8-6-3. Elle **checke instantanément**, comme elle l'a fait plusieurs fois ce soir sur ce genre de flop. Une mise de continuation a de bonnes chances de la faire passer.",
        cards: "AdKs | 8h6c3d",
      },
      { type: "h", text: "Autres indices" },
      {
        type: "list",
        items: [
          "**Le chat** : un joueur qui s'énerve après un coup perdu risque d'être en tilt. Il jouera souvent plus large et plus agressif.",
          "**Les recaves** : un joueur qui recave sans arrêt après ses pertes cherche souvent à se refaire.",
        ],
      },
      {
        type: "warning",
        text: "Le timing ment souvent : un joueur peut jouer sur plusieurs tables, avoir une connexion lente ou être distrait. **Ne fonde jamais une grosse décision sur le timing seul.**",
      },
      {
        type: "tip",
        text: "Pense aussi à **tes propres indices**. Prends à peu près le même temps pour tes décisions faciles et difficiles, et évite les actions cochées à l'avance quand elles révèlent ta main.",
      },
    ],
    keyPoints: [
      "Le timing est un indice, **jamais une preuve**.",
      "Check ou suivi **instantané** : souvent une main faible ou moyenne.",
      "Longue réflexion puis grosse mise d'un joueur récréatif : souvent une main forte.",
      "Garde un **rythme régulier** pour ne pas donner d'indices toi-même.",
    ],
    quiz: [
      {
        question: "Un adversaire checke à l'instant même où c'est son tour, plusieurs fois de suite. Qu'est-ce que ça suggère souvent ?",
        choices: ["Une main très forte", "Une main faible, avec une action cochée à l'avance", "Forcément un problème de connexion", "Rien du tout"],
        answer: 1,
        explanation: "Un check instantané vient souvent d'une case « check/passe » cochée à l'avance : le joueur n'aime pas sa main.",
      },
      {
        question: "Pourquoi ne pas fonder une grosse décision sur le timing seul ?",
        choices: [
          "Parce que c'est interdit",
          "Parce que le joueur peut jouer plusieurs tables ou avoir une connexion lente",
          "Parce que le timing est toujours trompeur",
          "Parce que les logiciels le cachent",
        ],
        answer: 1,
        explanation: "Beaucoup de choses ralentissent ou accélèrent un joueur sans rapport avec sa main. Les mises restent l'indice principal.",
      },
      {
        question: "Comment éviter de donner toi-même des indices ?",
        choices: [
          "Agir toujours instantanément",
          "Prendre à peu près le même temps pour toutes tes décisions",
          "Parler beaucoup dans le chat",
          "Changer de table à chaque main",
        ],
        answer: 1,
        explanation: "Un rythme régulier ne dit rien à tes adversaires, que ta main soit forte ou faible.",
      },
    ],
  },
  {
    id: "lecture-prendre-notes",
    category: "lecture",
    level: 1,
    title: "Prendre des notes sur les joueurs",
    summary: "Des notes courtes et précises sur ce que tu as vu toi-même t'aident à prendre de meilleures décisions.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Ta mémoire ne suffit pas : après une heure de jeu, tu as oublié qui a montré quoi. Une note de quelques mots peut changer ta décision dans un coup important.",
      },
      { type: "h", text: "Ce qu'il faut noter" },
      {
        type: "list",
        items: [
          "**Les mains montrées à l'abattage** et la façon dont elles ont été jouées : c'est l'information la plus fiable.",
          "**Le type de joueur** : serré-passif, calling station, maniaque…",
          "**Les habitudes de mise** : « mise gros avec ses grosses mains, petit avec ses tirages ».",
          "**Les comportements marquants** : « a fait tapis avec un simple tirage », « ne bluffe jamais à la rivière ».",
        ],
      },
      {
        type: "example",
        title: "Une bonne note",
        text: "« **Récréatif, large-passif.** Limpe beaucoup. A payé trois mises avec une paire de 7 sur un tableau plein de figures. Ne relance qu'avec de très grosses mains. » Courte, précise, utile tout de suite.",
      },
      {
        type: "example",
        title: "Une note inutile",
        text: "« Joueur nul. » Elle ne te dit pas **comment** gagner contre lui. Note plutôt ce qu'il fait.",
      },
      { type: "h", text: "Un code simple" },
      {
        type: "p",
        text: "Utilise toujours les mêmes abréviations : **R** pour récréatif, **CS** pour calling station, **SP** pour serré-passif, **SA** pour serré-agressif, **LA** pour large-agressif, **M** pour maniaque. Si le logiciel propose des couleurs de joueurs, garde la même couleur pour chaque type.",
      },
      {
        type: "tip",
        text: "Sur Unibet, les joueurs peuvent **changer de pseudo de table** et d'avatar. Tes notes ne suivent donc pas toujours la bonne personne. Observe chaque nouvelle table dès les premiers coups, et date tes notes.",
      },
      {
        type: "warning",
        text: "Note uniquement ce que **tu as observé toi-même**. N'utilise jamais de logiciel de suivi des joueurs (tracker, HUD) : Unibet les interdit. Et n'achète ni n'échange de notes ou de données sur les joueurs.",
      },
      {
        type: "steps",
        items: [
          "Après la session, relis tes notes du jour.",
          "Complète celles des joueurs que tu as croisés souvent.",
          "Corrige ou supprime celles qui se sont révélées fausses.",
        ],
      },
    ],
    keyPoints: [
      "Note surtout les **mains montrées** et la façon dont elles ont été jouées.",
      "Une bonne note dit **comment exploiter** le joueur.",
      "Utilise un **code simple**, toujours le même.",
      "Seulement ce que tu as observé toi-même : jamais de logiciel de suivi.",
    ],
    quiz: [
      {
        question: "Quelle note est la plus utile ?",
        choices: [
          "« Joueur nul »",
          "« Paie trois mises avec une petite paire, ne relance qu'avec ses grosses mains »",
          "« Pas sympa dans le chat »",
          "« A gagné un gros pot »",
        ],
        answer: 1,
        explanation: "Elle dit précisément ce que fait le joueur, donc comment le battre : miser pour la valeur, croire ses relances.",
      },
      {
        question: "Quelle information est la plus fiable pour tes notes ?",
        choices: ["Son pseudo", "Les cartes montrées à l'abattage", "Son avatar", "Sa vitesse de jeu"],
        answer: 1,
        explanation: "Les cartes montrées sont un fait : tu sais exactement avec quoi il a joué le coup.",
      },
      {
        question: "Pourquoi tes notes ne suivent-elles pas toujours la bonne personne sur Unibet ?",
        choices: [
          "Parce que les notes sont interdites",
          "Parce que les joueurs peuvent changer de pseudo de table",
          "Parce que les cartes ne sont jamais montrées",
          "Parce que les tables changent de couleur",
        ],
        answer: 1,
        explanation: "Un joueur peut changer de pseudo : observe chaque table à nouveau et date tes notes.",
      },
    ],
  },
];
