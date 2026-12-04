/** Leçons « Les maths utiles » — propriétaire : agent C1 (réexportées par part1.ts). */
import type { Lesson } from "../../core/types";

export const LESSONS_P1_MATHS: Lesson[] = [
  {
    id: "maths-outs",
    category: "maths",
    level: 1,
    title: "Compter ses outs : la règle des 2 et 4",
    summary: "Compte les cartes qui t'améliorent et transforme-les en pourcentage en quelques secondes.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Un **out** est une carte qui, si elle tombe, te donne (probablement) la meilleure main. Compter ses outs est la première étape de presque toutes les décisions avec un tirage.",
      },
      {
        type: "example",
        title: "Tirage couleur",
        text: "4 cœurs visibles : 2 en main, 2 au tableau. Il y a 13 cœurs en tout : il en reste **9**. Tu as 9 outs.",
        cards: "Ah5h | Kh9h3c",
      },
      {
        type: "example",
        title: "Quinte par les deux bouts",
        text: "V-10-9-8 : une dame ou un 7 complète la quinte. 4 dames + 4 sept = **8 outs**.",
        cards: "JhTh | 9c8d2s",
      },
      {
        type: "example",
        title: "Quinte par le ventre",
        text: "V-9-8-7 : il manque le 10 au milieu. 4 dix = **4 outs**.",
        cards: "9c8c | Jd7s2h",
      },
      { type: "h", text: "La règle des 2 et 4" },
      {
        type: "steps",
        items: [
          "Au **flop**, si tu vas voir le turn **et** la river (par exemple si quelqu'un est à tapis) : multiplie tes outs par **4**.",
          "Pour **une seule carte** (du flop au turn, ou du turn à la river) : multiplie tes outs par **2**.",
          "Au-delà de 8 outs, la règle du 4 exagère : retire (outs − 8). Avec 15 outs : 15 × 4 = 60, moins 7 = **53 %** (valeur exacte : 54,1 %).",
        ],
      },
      {
        type: "table",
        head: ["Outs", "1 carte", "2 cartes", "Règle 2 et 4"],
        rows: [
          ["2 (paire → brelan)", "4,3 %", "8,4 %", "4 % / 8 %"],
          ["4 (quinte ventre)", "8,5 %", "16,5 %", "8 % / 16 %"],
          ["6 (deux cartes hautes)", "12,8 %", "24,1 %", "12 % / 24 %"],
          ["8 (quinte deux bouts)", "17,0 %", "31,5 %", "16 % / 32 %"],
          ["9 (couleur)", "19,1 %", "35,0 %", "18 % / 35 %"],
          ["12 (couleur + carte haute)", "25,5 %", "45,0 %", "24 % / 44 %"],
          ["15 (couleur + quinte)", "31,9 %", "54,1 %", "30 % / 53 %"],
        ],
      },
      {
        type: "p",
        text: "« 1 carte » = du flop au turn (47 cartes inconnues). Du turn à la river, c'est un peu plus (46 cartes inconnues) : 19,6 % pour une couleur au lieu de 19,1 %.",
      },
      { type: "h", text: "Les outs « sales »" },
      {
        type: "list",
        items: [
          "Une carte qui te complète mais **donne mieux à l'adversaire** n'est pas un vrai out (ta carte de quinte qui apporte une couleur possible à l'adversaire, par exemple).",
          "Ne compte pas deux fois la même carte : avec couleur + quinte, les cartes de quinte **de ta couleur** sont déjà dans tes 9 outs.",
          "Les cartes hautes (as, roi) ne sont des outs que si l'adversaire n'a pas déjà mieux qu'une paire.",
        ],
      },
      {
        type: "tip",
        text: "Retiens au moins trois chiffres, du flop à la river : **couleur 35 %**, **deux bouts 31,5 %**, **ventre 16,5 %**. Pour une seule carte, c'est un peu plus de la moitié.",
      },
    ],
    keyPoints: [
      "Un out est une carte qui te donne (probablement) la meilleure main.",
      "Couleur : 9 outs. Quinte par les deux bouts : 8. Quinte par le ventre : 4.",
      "Règle des 2 et 4 : outs × 2 pour une carte, outs × 4 pour deux cartes (retire outs − 8 au-delà de 8).",
      "Ne compte ni les outs sales, ni deux fois la même carte.",
    ],
    quiz: [
      {
        question: "Tirage couleur au turn. Avec la règle des 2 et 4, quelle chance de toucher à la river ?",
        choices: ["≈ 9 %", "≈ 18 %", "≈ 36 %", "≈ 50 %"],
        answer: 1,
        explanation: "9 outs × 2 = 18 % (valeur exacte : 19,6 %).",
      },
      {
        question: "Combien d'outs pour une quinte par les deux bouts ?",
        choices: ["4", "6", "8", "9"],
        answer: 2,
        explanation: "Deux valeurs complètent la quinte, 4 cartes chacune : 8 outs.",
      },
      {
        question: "Tirage couleur + quinte par les deux bouts : combien d'outs ?",
        choices: ["17", "15", "13", "9"],
        answer: 1,
        explanation: "9 cartes de ta couleur + 8 cartes de quinte, moins les 2 cartes de quinte de ta couleur déjà comptées = 15.",
      },
      {
        question: "Au flop, 8 outs, et tu es sûr de voir turn et river. Ta chance avec la règle du 4 ?",
        choices: ["8 %", "16 %", "32 %", "64 %"],
        answer: 2,
        explanation: "8 × 4 = 32 % (valeur exacte : 31,5 %).",
      },
    ],
  },
  {
    id: "maths-cotes-pot",
    category: "maths",
    level: 1,
    title: "La cote du pot : payer ou pas ?",
    summary: "Compare le prix à payer à ce que tu peux gagner, et tu sauras si un call est rentable.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Ton adversaire mise, tu as un tirage. Faut-il payer ? La **cote du pot** répond : elle compare ce que tu dois payer à ce que tu peux gagner.",
      },
      {
        type: "steps",
        items: [
          "Calcule le pot **final** : pot actuel (avec la mise adverse) + ce que tu paies.",
          "Équité nécessaire = **ce que tu paies ÷ pot final**.",
          "Estime ton équité (outs × 2 ou × 4).",
          "Si ton équité est **supérieure** à l'équité nécessaire, payer est rentable sur le long terme.",
        ],
      },
      {
        type: "example",
        title: "Au turn",
        text: "Pot de 0,20 €. Ton adversaire mise 0,10 € : il y a 0,30 € au milieu. Tu paies 0,10 € pour un pot final de 0,40 € : il te faut **25 %**. Ton tirage couleur touche à la river 19,6 % du temps. 19,6 % < 25 % : payer **perd de l'argent** sur le long terme, sauf cotes implicites.",
        cards: "Ah5h | Kh9h3c8s",
      },
      {
        type: "p",
        text: "On peut aussi parler en « contre 1 » : tu paies 0,10 € pour gagner 0,30 €, c'est **3 contre 1**. Ton tirage, lui, rate 37 fois pour 9 réussites : environ **4,1 contre 1**. Le tirage est plus « cher » que ce que le pot t'offre : passe.",
      },
      {
        type: "table",
        head: ["Mise adverse", "Cote", "Équité nécessaire"],
        rows: [
          ["1/4 du pot", "5 contre 1", "16,7 %"],
          ["1/3 du pot", "4 contre 1", "20 %"],
          ["1/2 du pot", "3 contre 1", "25 %"],
          ["2/3 du pot", "2,5 contre 1", "28,6 %"],
          ["3/4 du pot", "2,3 contre 1", "30 %"],
          ["Taille du pot", "2 contre 1", "33,3 %"],
        ],
      },
      {
        type: "example",
        title: "Tapis au flop",
        text: "Ton adversaire fait tapis : 4 € dans un pot de 4 €. Tu paies 4 € pour un pot final de 12 € : il te faut **33 %**. Avec la couleur max (9 outs) et un as qui peut aussi gagner (3 outs), tu as 12 outs sur deux cartes : environ **45 %**. Contre R-D, ton équité exacte est d'environ 46 %. Paie.",
        cards: "Ah5h | Kh9h3c",
      },
      {
        type: "tip",
        text: "Apprends le tableau par cœur. En jeu, tu reconnais la taille de la mise (« moitié du pot ») et tu sais tout de suite qu'il te faut **25 %**.",
      },
      {
        type: "warning",
        text: "Si l'adversaire peut encore miser au tour suivant, ne compte qu'**une carte** (outs × 2) : tu n'es pas sûr de voir la river au même prix.",
      },
    ],
    keyPoints: [
      "Équité nécessaire = ce que tu paies ÷ pot final (après ton call).",
      "Moitié du pot = 25 %, 2/3 = 28,6 %, taille du pot = 33 %.",
      "Si ton équité dépasse l'équité nécessaire, le call est rentable sur le long terme.",
      "Sans tapis, compte une seule carte à la fois (outs × 2).",
    ],
    quiz: [
      {
        question: "Pot de 0,60 € (mise adverse comprise). Tu dois payer 0,20 €. Équité nécessaire ?",
        choices: ["20 %", "25 %", "33 %", "40 %"],
        answer: 1,
        explanation: "0,20 ÷ (0,60 + 0,20) = 25 %.",
      },
      {
        question: "Ton adversaire mise la taille du pot. Il te faut…",
        choices: ["20 %", "25 %", "33 %", "50 %"],
        answer: 2,
        explanation: "Tu paies 1 pour un pot final de 3 : 33 %.",
      },
      {
        question: "Au turn, quinte par les deux bouts (≈ 17 %), mise de moitié du pot (25 % nécessaires), pas de cotes implicites. Décision ?",
        choices: ["Payer", "Se coucher", "C'est pareil"],
        answer: 1,
        explanation: "17 % < 25 % : le call perd de l'argent sur le long terme.",
      },
      {
        question: "Que veut dire une cote de « 3 contre 1 » ?",
        choices: ["Tu paies 1 pour gagner 3", "Tu as 3 chances sur 4 de gagner", "Tu gagnes 1 fois sur 3"],
        answer: 0,
        explanation: "Le pot t'offre 3 pour chaque unité payée : il te faut alors 1 ÷ (3 + 1) = 25 % d'équité.",
      },
    ],
  },
  {
    id: "maths-cotes-implicites",
    category: "maths",
    level: 2,
    title: "Les cotes implicites : l'argent de demain",
    summary: "Payer un tirage sans la bonne cote peut rester rentable si tu gagnes gros quand tu touches.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "La cote du pot ne regarde que l'argent **déjà** au milieu. Mais quand tu touches ton tirage, tu peux souvent gagner **plus** : une mise payée au tour suivant, voire un tapis. Ce sont les **cotes implicites**.",
      },
      { type: "h", text: "Combien faut-il gagner en plus ?" },
      {
        type: "steps",
        items: [
          "Calcule la cote de ton tirage en « contre 1 » : cartes qui ratent ÷ cartes qui touchent.",
          "Multiplie ce que tu paies par cette cote : c'est ce que tu dois gagner au total.",
          "Retire ce qu'il y a déjà dans le pot : la différence, c'est ce que tu dois gagner **plus tard** quand tu touches.",
        ],
      },
      {
        type: "example",
        title: "Tirage couleur au turn",
        text: "Pot de 10 BB au turn, ton adversaire mise 10 BB. Tu paies 10 BB pour gagner 20 BB : il te faut 33 %, tu n'as que 19,6 %. Ta couleur rate 37 fois pour 9 réussites : **4,1 contre 1**. Tu dois gagner 10 × 4,1 = 41 BB au total ; il y en a 20 au milieu. Il faut donc gagner environ **21 BB de plus** à la river quand tu touches. Paiera-t-il une telle mise quand la couleur arrive ? Parfois. Souvent, non.",
        cards: "8h7h | Kh9h3c2s",
      },
      { type: "h", text: "Quand les cotes implicites sont bonnes" },
      {
        type: "list",
        items: [
          "**Tapis profonds** : il reste beaucoup d'argent à gagner.",
          "**Tirage caché** : une quinte par le ventre ou un brelan avec une petite paire se voient moins qu'une couleur quand le troisième cœur tombe.",
          "**Adversaire qui ne lâche pas** : il paiera avec sa top paire même quand ta main arrive.",
          "**Tirage max** : quand tu touches, tu as la meilleure main, pas la deuxième.",
        ],
      },
      { type: "h", text: "Les cotes implicites inversées" },
      {
        type: "p",
        text: "Parfois, toucher ta main te fait **perdre** plus. C'est le cas des couleurs non max, des quintes par le bas, ou de la top paire avec un petit kicker. Demande-toi : **si je touche, qui me paie avec pire, et qui me relance avec mieux ?**",
      },
      {
        type: "example",
        title: "Tirage non max",
        text: "Avec 7♥ 6♥ sur R♥ 9♥ 3♣, tu as un tirage couleur, mais un adversaire avec A♥ ou D♥ et un autre cœur ferait une couleur plus haute. Quand le quatrième cœur tombe, tu risques de perdre un gros pot.",
        cards: "7h6h | Kh9h3c",
      },
      {
        type: "tip",
        text: "Les cotes implicites complètent la cote du pot, elles ne la remplacent pas. Si tu es **très loin** du compte (payer un tapis avec 4 outs), aucun gain futur ne te sauvera.",
      },
    ],
    keyPoints: [
      "Cotes implicites = l'argent que tu gagneras plus tard si tu touches.",
      "Calcul : ce que tu paies × cote du tirage − pot actuel = ce que tu dois gagner en plus.",
      "Elles sont bonnes avec des tapis profonds, des tirages cachés et max, contre des joueurs qui paient.",
      "Méfie-toi des cotes implicites inversées : couleurs non max, petits kickers.",
    ],
    quiz: [
      {
        question: "Les cotes implicites, c'est…",
        choices: [
          "l'argent que tu espères gagner plus tard dans le coup si tu touches",
          "la commission de la salle",
          "la probabilité de toucher au turn",
        ],
        answer: 0,
        explanation: "Elles s'ajoutent à l'argent déjà au milieu pour juger un call.",
      },
      {
        question: "Quel tirage a les meilleures cotes implicites ?",
        choices: [
          "Une quinte par le ventre bien cachée, avec des tapis profonds",
          "Un tirage couleur au 7, avec des tapis courts",
          "N'importe quel tirage quand l'adversaire est déjà à tapis",
        ],
        answer: 0,
        explanation: "Tapis profonds et main cachée : l'adversaire paiera quand tu touches.",
      },
      {
        question: "Pourquoi un tirage couleur non max a-t-il des cotes implicites inversées ?",
        choices: [
          "Une couleur plus haute peut te battre et te faire perdre un gros pot",
          "Parce que les couleurs sont rares",
          "Parce qu'il n'a que 4 outs",
        ],
        answer: 0,
        explanation: "Quand tu touches, tu es parfois deuxième : c'est là qu'on perd les plus gros pots.",
      },
      {
        question: "Ton adversaire est déjà à tapis. As-tu des cotes implicites ?",
        choices: ["Oui, énormes", "Non : il n'y a plus d'argent à gagner ensuite", "Seulement à la river"],
        answer: 1,
        explanation: "Il n'a plus rien à miser : seule la cote du pot compte.",
      },
    ],
  },
  {
    id: "maths-equite-ev",
    category: "maths",
    level: 2,
    title: "Équité et espérance : penser sur le long terme",
    summary: "Ta part du pot en moyenne et le gain moyen d'une décision : les deux mesures d'un bon choix.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "L'**équité**, c'est la part du pot qui te revient en moyenne si le coup était rejoué des milliers de fois jusqu'à l'abattage. Avec 40 % d'équité dans un pot de 10 €, ta « part » vaut 4 €.",
      },
      {
        type: "table",
        head: ["Avant le flop", "Équité"],
        rows: [
          ["A♠ A♥ contre R♣ R♦", "≈ 81 % contre 19 %"],
          ["A♠ R♦ contre D♥ D♣", "≈ 43 % contre 57 %"],
          ["5♣ 5♦ contre A♠ R♥", "≈ 55 % contre 45 %"],
          ["A♠ R♦ contre A♣ D♥", "≈ 74 % contre 26 %"],
          ["A♠ A♥ contre une main au hasard", "≈ 85 %"],
        ],
      },
      {
        type: "p",
        text: "Même AA contre une main au hasard perd environ **15 %** du temps. Une bonne décision peut perdre, une mauvaise peut gagner : c'est la **variance**.",
      },
      { type: "h", text: "L'espérance (EV)" },
      {
        type: "p",
        text: "L'**espérance** (EV) est le gain moyen d'une décision. On additionne chaque résultat possible multiplié par sa probabilité. Une décision à EV positive gagne de l'argent sur le long terme, même si elle perd souvent.",
      },
      {
        type: "example",
        title: "EV d'un call",
        text: "Au turn, pot de 10 BB (mise adverse comprise), tu paies 4 BB avec un tirage couleur (19,6 %). Si tu touches, tu gagnes les 10 BB du pot ; si tu rates, tu perds tes 4 BB. EV = 0,196 × 10 − 0,804 × 4 = 1,96 − 3,22 = **−1,26 BB**. Chaque fois que tu fais ce call, tu perds 1,26 BB en moyenne (sans compter les cotes implicites).",
        cards: "8h7h | Kh9h3c2s",
      },
      {
        type: "example",
        title: "EV d'un bluff",
        text: "River, pot de 10 BB, tu bluffes 5 BB. S'il se couche 40 % du temps : EV = 0,40 × 10 − 0,60 × 5 = 4 − 3 = **+1 BB**. S'il ne se couche que 25 % du temps : 2,5 − 3,75 = **−1,25 BB**.",
      },
      {
        type: "tip",
        text: "Juge tes décisions, pas tes résultats. Tu as payé un tapis avec 80 % d'équité et perdu ? Bonne décision. Tu as payé avec 20 % et gagné ? Mauvaise décision, qui a eu de la chance.",
      },
      {
        type: "warning",
        text: "Sur quelques centaines de mains, la chance domine. Il faut des dizaines de milliers de mains pour que tes résultats reflètent vraiment ton niveau. Ne change pas ta façon de jouer après une mauvaise série.",
      },
    ],
    keyPoints: [
      "Équité = ta part moyenne du pot ; EV = gain moyen d'une décision.",
      "EV d'un call = équité × pot − (1 − équité) × mise à payer.",
      "Une décision à EV positive peut perdre souvent : c'est la variance.",
      "Juge la qualité de tes décisions, pas le résultat d'un coup.",
    ],
    quiz: [
      {
        question: "Avant le flop, A♠ R♦ contre D♥ D♣ : qui est favori ?",
        choices: ["AK, nettement", "QQ, légèrement (≈ 57 %)", "C'est exactement 50/50"],
        answer: 1,
        explanation: "La paire est légèrement favorite contre deux cartes plus hautes : c'est le fameux « pile ou face ».",
      },
      {
        question: "Pot de 10 BB, tu bluffes 10 BB et il se couche 50 % du temps. EV ?",
        choices: ["+5 BB", "0", "−5 BB", "+10 BB"],
        answer: 1,
        explanation: "0,5 × 10 − 0,5 × 10 = 0 : ni gain ni perte en moyenne.",
      },
      {
        question: "Tu fais tapis avec 80 % d'équité et tu perds. C'était…",
        choices: ["une mauvaise décision", "une bonne décision, malchanceuse", "impossible"],
        answer: 1,
        explanation: "Tu perds 1 fois sur 5 : sur le long terme, cette décision gagne de l'argent.",
      },
      {
        question: "Avec 30 % d'équité dans un pot final de 20 €, quelle est ta « part » moyenne ?",
        choices: ["3 €", "6 €", "14 €", "20 €"],
        answer: 1,
        explanation: "0,30 × 20 € = 6 €.",
      },
    ],
  },
  {
    id: "maths-mdf",
    category: "maths",
    level: 3,
    title: "Fréquence de défense et rapport bluff/valeur",
    summary: "Combien de fois défendre face à une mise, et combien de bluffs mettre dans tes propres mises.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Si tu te couches trop souvent, ton adversaire peut miser avec **n'importe quoi** et gagner. La **fréquence minimale de défense** (MDF) dit quelle part de tes mains garder (payer ou relancer) pour que ses bluffs ne soient pas automatiquement rentables.",
      },
      {
        type: "p",
        text: "Formule : **MDF = pot ÷ (pot + mise)**, avec le pot compté avant sa mise. Pot de 10, mise de 5 : 10 ÷ 15 = **67 %**.",
      },
      {
        type: "table",
        head: ["Mise", "MDF", "Bluffs (équilibre)", "Valeur : bluff"],
        rows: [
          ["1/3 du pot", "75 %", "20 %", "4 : 1"],
          ["1/2 du pot", "67 %", "25 %", "3 : 1"],
          ["2/3 du pot", "60 %", "29 %", "2,5 : 1"],
          ["3/4 du pot", "57 %", "30 %", "2,3 : 1"],
          ["Pot", "50 %", "33 %", "2 : 1"],
          ["2 fois le pot", "33 %", "40 %", "1,5 : 1"],
        ],
      },
      {
        type: "p",
        text: "Colonne « bluffs » : à la river, la part de bluffs dans tes mises qui rend l'adversaire **indifférent** entre payer et se coucher. C'est exactement l'équité dont il a besoin pour payer : mise ÷ (pot + 2 × mise).",
      },
      {
        type: "example",
        title: "Rapport bluff/valeur à la river",
        text: "Pot de 10 BB, tu mises 10 BB. Équilibre : 1 bluff pour 2 mains de valeur, par exemple 10 combinaisons de valeur et 5 bluffs. S'il paie toujours, il gagne 20 BB contre tes bluffs (1 fois sur 3) et perd 10 BB contre ta valeur (2 fois sur 3) : 6,7 − 6,7 = 0. Payer ou se coucher lui rapporte la même chose.",
      },
      { type: "h", text: "Comment l'utiliser aux petites limites ?" },
      {
        type: "list",
        items: [
          "La MDF est une **défense théorique** contre un adversaire qui bluffe parfaitement. Les joueurs des petites limites bluffent **moins** sur les grosses mises : contre eux, tu peux te coucher plus souvent.",
          "À l'inverse, s'ils se couchent trop face à tes mises, bluffe davantage.",
          "La MDF s'applique à **toute ta sélection** de mains, pas à une main précise : défends avec tes meilleures mains, couche les pires.",
          "Au flop et au turn, tes bluffs ont encore des outs (semi-bluffs) : tu peux en avoir un peu plus qu'à la river.",
        ],
      },
      {
        type: "tip",
        text: "L'essentiel : face à une mise de moitié du pot, défends environ **2 mains sur 3** ; face à une mise du pot, **1 sur 2**. Et quand tu mises le pot à la river, vise environ **1 bluff pour 2 mains de valeur**.",
      },
      {
        type: "warning",
        text: "N'utilise pas la MDF pour justifier un call que tout le reste déconseille. Si ce joueur n'a jamais bluffé de la session, l'observation passe avant la théorie.",
      },
    ],
    keyPoints: [
      "MDF = pot ÷ (pot + mise) : la part de tes mains à défendre pour ne pas être exploité.",
      "À la river, part de bluffs équilibrée = mise ÷ (pot + 2 × mise) : 33 % pour une mise du pot.",
      "Mise du pot = 2 mains de valeur pour 1 bluff ; moitié du pot = 3 pour 1.",
      "Contre des joueurs qui bluffent peu, couche-toi plus que la MDF ; contre ceux qui se couchent trop, bluffe plus.",
    ],
    quiz: [
      {
        question: "Ton adversaire mise la moitié du pot. Quelle est la MDF ?",
        choices: ["33 %", "50 %", "67 %", "75 %"],
        answer: 2,
        explanation: "1 ÷ (1 + 0,5) ≈ 67 % : défends environ 2 mains sur 3.",
      },
      {
        question: "À la river, tu mises la taille du pot. Combien de bluffs pour 10 mains de valeur, à l'équilibre ?",
        choices: ["2", "5", "10", "20"],
        answer: 1,
        explanation: "Mise du pot : 1 bluff pour 2 mains de valeur, donc 5 bluffs pour 10.",
      },
      {
        question: "Tes adversaires bluffent bien moins que la théorie sur les grosses mises de river. Que fais-tu ?",
        choices: [
          "Je paie toujours, la MDF l'exige",
          "Je me couche plus souvent avec mes bluff catchers",
          "Je relance tout",
        ],
        answer: 1,
        explanation: "La MDF protège contre un bluffeur parfait ; contre un joueur qui bluffe peu, payer trop perd de l'argent.",
      },
      {
        question: "La MDF s'applique…",
        choices: ["à l'ensemble de ta sélection de mains", "à ta main exacte", "seulement avant le flop"],
        answer: 0,
        explanation: "C'est une proportion de ta sélection : tu défends tes meilleures mains et couches les pires.",
      },
    ],
  },
  {
    id: "maths-combinatoire",
    category: "maths",
    level: 3,
    title: "Compter les combinaisons",
    summary: "Compte les mains possibles de l'adversaire pour savoir si tu es vraiment derrière.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Ton adversaire relance fort et tu penses « il a un brelan ». Mais combien de brelans peut-il avoir, et combien de mains moins fortes ? La **combinatoire**, c'est compter ces possibilités. Elle réserve souvent des surprises.",
      },
      {
        type: "table",
        head: ["Type de main", "Combinaisons", "Si une carte de ce rang est visible"],
        rows: [
          ["Paire (AA)", "6", "3 (et 1 si deux sont visibles)"],
          ["Assortie (AKs)", "4", "3"],
          ["Dépareillée (AKo)", "12", "9"],
          ["Toutes (AK)", "16", "12"],
        ],
      },
      {
        type: "p",
        text: "« Visible » veut dire : dans ta main ou au tableau. Tes propres cartes enlèvent des combinaisons à l'adversaire : c'est l'effet **bloqueur**.",
      },
      {
        type: "list",
        items: [
          "Il y a **1 326** mains de départ possibles.",
          "Tu reçois AA une fois sur **221**, une paire quelconque une fois sur **17**.",
          "AK (16 combinaisons) est **2,7 fois** plus fréquent que AA (6).",
        ],
      },
      {
        type: "example",
        title: "A-R sur un tableau A-7-2",
        text: "Ton adversaire relance gros au flop. Imaginons qu'il le fasse avec A-A, 7-7, 2-2 et A-D, A-V. Compte : A-A, plus qu'**1** combinaison (deux as sont visibles) ; 7-7, **3** ; 2-2, **3**. Mains qui te battent : **7**. A-D : 2 as restants × 4 dames = **8** ; A-V : **8**. Mains que tu bats : **16**. Tu es devant 16 fois sur 23, environ **70 %** du temps.",
        cards: "AhKc | As7d2c",
      },
      {
        type: "example",
        title: "L'effet bloqueur",
        text: "Trois cœurs au tableau. Avec A♥ D♣, tu n'as pas de couleur, juste hauteur as. Mais ton A♥ **bloque** la couleur max : l'adversaire ne peut jamais l'avoir. Si tu bluffes en représentant la couleur, il ne pourra jamais payer avec la meilleure main possible.",
        cards: "AhQc | Kh9h4h7s2c",
      },
      {
        type: "tip",
        text: "Pas besoin d'être précis à la combinaison près en jeu. Retiens les réflexes : **paire = 6** (3 si une carte est visible), **main non appariée = 16** (12 si une carte est visible). Les mains non appariées sont presque toujours plus nombreuses que les paires.",
      },
      {
        type: "warning",
        text: "Ce calcul ne vaut que si tu as bien estimé les mains de l'adversaire : un joueur prudent ne relance peut-être jamais avec A-V. La combinatoire affine ta lecture, elle ne la remplace pas.",
      },
    ],
    keyPoints: [
      "1 326 mains possibles : paire = 6 combinaisons, assortie = 4, dépareillée = 12.",
      "Chaque carte visible (ta main, le tableau) enlève des combinaisons à l'adversaire.",
      "Les mains non appariées (16) sont bien plus nombreuses que les paires (6) : les brelans sont rares.",
      "Tenir la carte clé (l'as de la couleur) bloque les meilleures mains adverses.",
    ],
    quiz: [
      {
        question: "Combien de combinaisons d'AK existe-t-il quand aucune carte n'est visible ?",
        choices: ["4", "6", "12", "16"],
        answer: 3,
        explanation: "4 as × 4 rois = 16 combinaisons (4 assorties, 12 dépareillées).",
      },
      {
        question: "Le tableau contient un 9. Combien de combinaisons de 9-9 reste-t-il à l'adversaire ?",
        choices: ["6", "3", "1", "0"],
        answer: 1,
        explanation: "Il reste 3 neuf : 3 façons d'en former une paire.",
      },
      {
        question: "Tu as un roi, il y a un as au tableau. Combien de combinaisons d'AK pour l'adversaire ?",
        choices: ["16", "12", "9", "6"],
        answer: 2,
        explanation: "3 as restants × 3 rois restants = 9.",
      },
      {
        question: "Pourquoi un adversaire a-t-il plus souvent une top paire qu'un brelan ?",
        choices: [
          "Les mains non appariées ont beaucoup plus de combinaisons que les paires",
          "Les brelans sont interdits",
          "Les joueurs ne jouent jamais les paires",
        ],
        answer: 0,
        explanation: "16 combinaisons par main non appariée contre 6 par paire, et une paire ne touche son brelan que 11,8 % du temps.",
      },
    ],
  },
];
