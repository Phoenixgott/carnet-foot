/** Leçons « bankroll » — propriétaire : agent C2. */
import type { Lesson } from "../../core/types";

export const LESSONS_BANKROLL: Lesson[] = [
  {
    id: "bankroll-regles",
    category: "bankroll",
    level: 1,
    title: "Les règles de base de la bankroll",
    summary: "Une bankroll suffisante te permet d'encaisser les mauvaises séries sans tout perdre : voici des repères prudents par format.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Ta **bankroll**, c'est l'argent que tu réserves uniquement au poker. Il doit être **séparé** de ton argent de tous les jours, et tu dois pouvoir le perdre **sans conséquence** sur ta vie.",
      },
      { type: "h", text: "Pourquoi une bankroll ?" },
      {
        type: "p",
        text: "Même en jouant bien, tu traverses des séries de pertes (voir la leçon sur la variance). Si tu joues trop haut pour ton argent, une seule mauvaise série suffit à tout vider. La bankroll fixe **la limite que tu peux te permettre**.",
      },
      {
        type: "p",
        text: "Une **cave**, c'est ce que tu mets sur la table en cash game, en général **100 grosses blindes**. Une **inscription** (ou buy-in), c'est le prix d'entrée d'un tournoi ou d'un sit & go.",
      },
      { type: "h", text: "Des repères prudents" },
      {
        type: "table",
        head: ["Format", "Repère prudent", "Exemple"],
        rows: [
          ["Cash game", "30 à 50 caves", "Tables à 0,01/0,02 € (cave de 2 €) : 60 à 100 €"],
          ["Sit & go classiques", "50 à 100 inscriptions", "Sit & go à 2 € : 100 à 200 €"],
          ["Tournois multi-tables", "100 inscriptions ou plus", "Tournois à 1 € : 100 € ou plus"],
          ["Sit & go à prix tiré au sort", "100 inscriptions ou plus", "Parties à 1 € : 100 € ou plus"],
        ],
      },
      {
        type: "example",
        title: "Que dit le calcul ?",
        text: "Dans un modèle simple, un joueur **gagnant** de cash game (5 BB pour 100 mains, écart-type de 100 BB) a environ **13 %** de risque de tout perdre avec 20 caves, **5 %** avec 30 caves et **moins de 1 %** avec 50 caves. Pour un joueur perdant, **aucune bankroll ne suffit**.",
      },
      {
        type: "tip",
        text: "Ces chiffres sont des **repères prudents**, pas des lois. Plus tu débutes, ou plus le format est aléatoire, plus tu dois garder de marge. L'onglet **Bankroll** de l'app t'aide à suivre tes sessions.",
      },
      {
        type: "warning",
        text: "Ne mets jamais dans ta bankroll de l'argent dont tu as besoin : loyer, courses, factures. Ne la recharge pas pour te refaire après une perte. Et les **bonus ou tickets** ne remplacent pas une vraie bankroll.",
      },
    ],
    keyPoints: [
      "La bankroll est **séparée** de ton argent de tous les jours.",
      "Cash game : **30 à 50 caves** ; sit & go : **50 à 100** inscriptions ; tournois : **100 ou plus**.",
      "Plus le format est aléatoire, plus il faut de marge.",
      "Aucune bankroll ne protège un joueur perdant : progresser reste la priorité.",
    ],
    quiz: [
      {
        question: "Tu as 80 € de bankroll pour le cash game. Avec le repère de 30 à 50 caves, quelle cave choisir ?",
        choices: ["Environ 2 €", "10 €", "20 €", "80 €"],
        answer: 0,
        explanation: "80 € ÷ 2 € = 40 caves : c'est dans le repère. Une cave de 10 € ne te laisserait que 8 caves.",
      },
      {
        question: "Combien d'inscriptions conseille-t-on, de façon prudente, pour les tournois multi-tables ?",
        choices: ["10", "30", "100 ou plus", "Aucune règle"],
        answer: 2,
        explanation: "En tournoi, les gains sont rares et concentrés en haut du classement : il faut une grosse marge.",
      },
      {
        question: "Pourquoi faut-il plus de marge pour les formats rapides à prix tiré au sort ?",
        choices: [
          "Parce qu'ils sont plus chers",
          "Parce que les résultats y varient beaucoup plus",
          "Parce qu'il y a moins de joueurs",
          "Ce n'est pas nécessaire",
        ],
        answer: 1,
        explanation: "Plus le hasard pèse, plus les séries de pertes sont longues : il faut plus d'inscriptions de réserve.",
      },
    ],
  },
  {
    id: "bankroll-monter-descendre",
    category: "bankroll",
    level: 2,
    title: "Quand monter ou descendre de limite",
    summary: "Fixe à l'avance tes seuils pour monter et pour descendre : ce sont tes règles qui décident, pas tes émotions.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Monter de limite trop tôt est l'une des façons les plus rapides de vider une bankroll. Descendre au bon moment n'a rien de honteux : c'est ce que font les joueurs qui durent.",
      },
      { type: "h", text: "Écris tes seuils à l'avance" },
      {
        type: "steps",
        items: [
          "**Seuil pour monter** : par exemple, quand ta bankroll atteint **40 caves de la limite au-dessus**.",
          "**Seuil pour descendre** : par exemple, quand elle retombe sous **25 caves de ta limite actuelle**.",
          "**Condition de jeu** : tu montes seulement si tu joues bien à ta limite actuelle, sur **plusieurs milliers de mains**, pas après une bonne soirée.",
          "**Applique sans discuter**, même quand c'est frustrant.",
        ],
      },
      {
        type: "example",
        title: "De la cave à 2 € à la cave à 5 €",
        text: "Tu joues aux tables à cave de 2 €. La limite au-dessus a une cave de 5 €. Avec tes règles, tu montes quand ta bankroll atteint **200 €** (40 × 5 €). Si elle retombe sous **125 €** (25 × 5 €), tu reviens aux tables à 2 €.",
      },
      { type: "h", text: "Tenter sa chance, de façon contrôlée" },
      {
        type: "p",
        text: "Tu peux aussi faire un **essai** à la limite au-dessus : réserve par exemple **3 à 5 caves** pour cette tentative. Si tu les perds, tu redescends sans drame et tu reconstruis.",
      },
      { type: "h", text: "Les autres raisons de descendre" },
      {
        type: "list",
        items: [
          "Tu es **en tilt** ou tu as perdu confiance.",
          "Les adversaires sont **nettement plus forts** et tu ne sais pas comment les battre.",
          "Tu joues pour **te refaire** au lieu de jouer tes meilleures décisions.",
          "Tu es **fatigué** et tu fais plus d'erreurs.",
        ],
      },
      {
        type: "tip",
        text: "Monter de limite ne doit jamais servir à **récupérer une perte**. Si tu as envie de monter juste après une mauvaise série, c'est un signe de tilt.",
      },
      {
        type: "warning",
        text: "Une limite plus haute, ce sont aussi des pertes plus grosses en euros. Vérifie que tes **limites de dépôt et de mise** (obligatoires sur les sites agréés en France) restent fixées sur ton vrai budget.",
      },
    ],
    keyPoints: [
      "Fixe tes seuils **avant** de jouer, par écrit.",
      "Monte quand tu as **assez de caves de la limite au-dessus** et que tu joues bien à la tienne.",
      "Descends dès que ton seuil est franchi, sans honte.",
      "Ne monte **jamais** pour te refaire.",
    ],
    quiz: [
      {
        question: "Ta règle : monter à 40 caves de la limite au-dessus. La cave au-dessus coûte 5 €. À partir de quelle bankroll montes-tu ?",
        choices: ["40 €", "100 €", "200 €", "500 €"],
        answer: 2,
        explanation: "40 caves × 5 € = 200 €.",
      },
      {
        question: "Tu viens de perdre 4 caves et tu as envie de monter de limite pour te refaire. Que fais-tu ?",
        choices: ["Je monte, c'est le moment", "Je ne monte pas : c'est un signe de tilt", "Je monte de deux limites", "Je recave deux fois"],
        answer: 1,
        explanation: "Monter pour se refaire, c'est jouer trop haut au pire moment. Respecte tes seuils.",
      },
      {
        question: "Pourquoi descendre de limite n'est-il pas un échec ?",
        choices: [
          "Parce que ça protège ta bankroll et te permet de continuer à jouer",
          "Parce que les gains y sont garantis",
          "Parce qu'il n'y a pas de commission",
          "Parce que tous les joueurs y sont débutants",
        ],
        answer: 0,
        explanation: "Descendre limite les dégâts pendant une mauvaise série. Tu remonteras quand tes seuils le permettront.",
      },
    ],
  },
  {
    id: "bankroll-budget",
    category: "bankroll",
    level: 1,
    title: "Fixer un budget et des limites de perte",
    summary: "Décide à l'avance combien tu peux consacrer au poker, par mois et par session, et ne dépasse jamais ces montants.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Pour la plupart des joueurs, le poker est un **loisir**. Comme pour un concert ou un restaurant, il lui faut un **budget**. Ce budget, c'est de l'argent que tu acceptes de perdre entièrement.",
      },
      { type: "h", text: "Construis ton budget en 4 étapes" },
      {
        type: "steps",
        items: [
          "**Calcule ce qui te reste** chaque mois après les dépenses obligatoires et l'épargne.",
          "**Choisis une petite part** de ce reste pour le poker. Si tu hésites, prends moins.",
          "**Découpe-la par semaine** : ce montant devient ta **limite de dépôt**.",
          "**Fixe une limite de perte par session** (par exemple 2 à 3 caves) et une **durée maximale**.",
        ],
      },
      {
        type: "example",
        title: "Exemple",
        text: "Ton budget poker est d'environ **40 € par mois**. Tu règles ta limite de dépôt à **10 € sur 7 jours**. En session, tu t'arrêtes après **2 caves perdues** ou au bout d'**1 h 30**. Même un soir de tilt, tu ne peux pas déposer plus que prévu.",
      },
      { type: "h", text: "Les règles d'or" },
      {
        type: "list",
        items: [
          "**Ne dépose jamais** pour te refaire après une perte.",
          "**N'emprunte jamais** pour jouer, et ne touche pas à l'argent des factures.",
          "**Retire une partie de tes gains** de temps en temps : un gain retiré est un gain réel.",
          "**Garde une trace** de chaque dépôt et retrait dans l'onglet Bankroll de l'app.",
        ],
      },
      {
        type: "tip",
        text: "En France, la limite de dépôt est **obligatoire** sur les sites agréés : tu dois la fixer avant ton premier dépôt. Règle-la sur **ton vrai budget**, pas sur un montant au hasard. Sur Unibet, la baisser est immédiat ; la remonter prend **48 heures**.",
      },
      {
        type: "warning",
        text: "Signes d'alerte : tu dépasses ton budget, tu caches tes dépenses, tu penses au poker tout le temps, tu joues pour rembourser. Parles-en à **Joueurs Info Service** au **09 74 75 13 13** (7 jours sur 7, de 8 h à 2 h, appel anonyme et non surtaxé).",
      },
    ],
    keyPoints: [
      "Le poker se joue avec un **budget loisir** que tu acceptes de perdre.",
      "Règle ta **limite de dépôt** sur ton vrai budget de la semaine.",
      "Fixe une **limite de perte** et une **durée** pour chaque session.",
      "Ne dépose jamais pour te refaire, n'emprunte jamais pour jouer.",
    ],
    quiz: [
      {
        question: "Ton budget poker est d'environ 40 € par mois. Quelle limite de dépôt sur 7 jours est cohérente ?",
        choices: ["10 €", "40 €", "100 €", "Aucune limite"],
        answer: 0,
        explanation: "40 € par mois font environ 10 € par semaine. Une limite plus haute ne protège pas ton budget.",
      },
      {
        question: "Tu as atteint ta limite de perte de la session. Que fais-tu ?",
        choices: ["Je dépose encore un peu", "J'arrête la session", "Je passe à une limite plus haute", "J'emprunte à un ami"],
        answer: 1,
        explanation: "La limite de perte n'a de sens que si tu la respectes. La session est finie.",
      },
      {
        question: "Sur Unibet, que se passe-t-il quand tu augmentes ta limite de dépôt ?",
        choices: ["C'est immédiat", "La hausse s'applique après 48 heures", "C'est impossible", "Il faut écrire à l'ANJ"],
        answer: 1,
        explanation: "Une baisse est immédiate, une hausse attend 48 heures : ce délai te laisse le temps de réfléchir à froid.",
      },
    ],
  },
];
