/** Leçons « Avant le flop » — propriétaire : agent C1 (réexportées par part1.ts). */
import type { Lesson } from "../../core/types";

export const LESSONS_P1_PREFLOP: Lesson[] = [
  {
    id: "preflop-selection-mains",
    category: "preflop",
    level: 1,
    title: "Quelles mains jouer, et d'où ?",
    summary: "Lire une main de départ, connaître les familles de mains et adapter ta sélection à ta position.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Il existe **1 326** façons de recevoir 2 cartes, mais seulement **169 mains différentes** si on ignore les couleurs exactes. Dans les tableaux, on utilise les lettres anglaises : A = as, K = roi, Q = dame, J = valet, T = 10.",
      },
      {
        type: "table",
        head: ["Type de main", "Notation", "Combinaisons"],
        rows: [
          ["Paire", "AA, 77, 22", "6 chacune"],
          ["Assortie (même couleur)", "AKs, 87s (« s » = suited)", "4 chacune"],
          ["Dépareillée", "AKo, KJo (« o » = offsuit)", "12 chacune"],
        ],
      },
      { type: "h", text: "Les familles de mains" },
      {
        type: "list",
        items: [
          "**Paires hautes** (AA à TT), **AK** et **AQ** : les meilleures mains. Relance de partout.",
          "**Paires moyennes et petites** (99 à 22) : elles gagnent surtout quand elles touchent un brelan.",
          "**Figures assorties** (KQs, QJs, KJs) et **as assortis** (A9s, A5s) : jouables, avec des couleurs et des quintes possibles.",
          "**Connecteurs assortis** (87s, 65s) : mains spéculatives, à jouer plutôt en position.",
          "**Figures dépareillées** (KJo, QTo, JTo) : correctes en fin de parole, dangereuses en début de parole.",
          "**Le reste** (K4o, J6o, 93o…) : à jeter. Les dépareillées faibles ne valent presque rien.",
        ],
      },
      { type: "h", text: "Une sélection qui s'élargit avec la position" },
      {
        type: "p",
        text: "Lecture des listes : « 22+ » = toutes les paires de 22 à AA ; « KTs+ » = KTs, KJs et KQs ; « K5s-K8s » = de K5s à K8s.",
      },
      {
        type: "table",
        head: ["Position", "Mains ouvertes", "Exemple de sélection"],
        rows: [
          ["UTG", "≈ 15 %", "22+, A2s+, KTs+, QTs+, JTs, T9s, AJo+, KQo"],
          ["HJ", "≈ 20 %", "UTG + K9s, Q9s, J9s, 98s, 87s, ATo, KJo, QJo"],
          ["CO", "≈ 26 %", "HJ + K5s-K8s, Q8s, T8s, 76s, 65s, A8o-A9o, KTo, QTo, JTo"],
          ["BTN", "≈ 43 %", "CO + presque tous les assortis, A2o-A7o, K8o-K9o, Q9o, J9o, T9o, 98o"],
          ["SB", "≈ 30 à 35 %", "Si tout le monde s'est couché : à peu près la sélection du CO, un peu élargie"],
        ],
      },
      {
        type: "example",
        title: "Même main, décision différente",
        text: "Avec 9♥ 8♥ (98s) : depuis le HJ, le CO ou le bouton, relance quand personne n'est entré. En UTG, passe : elle est trop faible face à 5 joueurs qui parlent après toi.",
        cards: "9h8h",
      },
      {
        type: "tip",
        text: "Ces listes sont des **repères simplifiés** pour 100 BB à 6 joueurs. Les tableaux préflop de l'app donnent le détail position par position : apprends-les petit à petit, en commençant par UTG et le bouton.",
      },
      {
        type: "warning",
        text: "« Assortie » ne veut pas dire « bonne ». Avec deux cartes de la même couleur, tu ne termines avec une couleur qu'environ **6,4 %** du temps en allant jusqu'à la river. La couleur est un bonus, pas une raison de jouer K4s en UTG.",
      },
    ],
    keyPoints: [
      "169 mains différentes : paire = 6 combinaisons, assortie = 4, dépareillée = 12.",
      "Plus tu parles tard, plus tu ouvres de mains : ≈ 15 % en UTG, ≈ 43 % au bouton.",
      "Paires hautes, AK et AQ se jouent de partout ; les mains spéculatives, plutôt en position.",
      "Les dépareillées faibles (K4o, J6o…) ne valent presque rien.",
    ],
    quiz: [
      {
        question: "Que veut dire « AQs » ?",
        choices: ["As-dame de la même couleur", "As-dame de couleurs différentes", "Une paire d'as avec une dame"],
        answer: 0,
        explanation: "Le « s » (suited) signifie que les deux cartes sont de la même couleur.",
      },
      {
        question: "Combien de combinaisons pour une main dépareillée comme KQo ?",
        choices: ["4", "6", "12", "16"],
        answer: 2,
        explanation: "4 rois × 4 dames = 16 façons de recevoir KQ. 4 sont assorties (KQs), il en reste 12 dépareillées (KQo).",
      },
      {
        question: "Tu as 9♥ 8♥ en UTG à 6 joueurs. Que fais-tu selon les repères ?",
        choices: ["Je relance", "Je passe", "Je paie la grosse blinde"],
        answer: 1,
        explanation: "98s s'ouvre à partir du HJ. En UTG, trop de joueurs parlent après toi.",
      },
      {
        question: "Depuis quelle position peux-tu ouvrir le plus de mains ?",
        choices: ["UTG", "HJ", "Le bouton"],
        answer: 2,
        explanation: "Au bouton, seules les blindes restent à parler et tu auras la position après le flop.",
      },
    ],
  },
  {
    id: "preflop-ouverture",
    category: "preflop",
    level: 1,
    title: "Ouvrir le coup : relance, jamais limp",
    summary: "Quand personne n'est entré, relance ou passe : la bonne taille, et pourquoi payer la grosse blinde coûte cher.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Quand tout le monde s'est couché avant toi, tu as deux bonnes options : **relancer** (on dit « ouvrir ») ou **te coucher**. La troisième, **limper** (juste payer la grosse blinde), est presque toujours une erreur.",
      },
      { type: "h", text: "Quelle taille de relance ?" },
      {
        type: "table",
        head: ["Situation", "Taille", "En 0,02/0,05 €"],
        rows: [
          ["Personne n'est entré (UTG à BTN)", "2 à 2,5 BB", "0,10 € à 0,12 €"],
          ["Ouverture depuis la petite blinde", "3 BB", "0,15 €"],
          ["Un limper devant toi", "3 BB + 1 BB = 4 BB", "0,20 €"],
          ["Deux limpers devant toi", "3 BB + 2 BB = 5 BB", "0,25 €"],
          ["Depuis les blindes face à des limpers", "Ajoute encore 1 BB", "0,25 € face à un limper"],
        ],
      },
      {
        type: "p",
        text: "Pourquoi 2 à 2,5 BB ? Tu risques peu pour voler les blindes, et tu peux utiliser la même taille avec toutes tes mains. Face à des limpers, tu relances plus gros pour jouer à deux plutôt qu'à quatre.",
      },
      { type: "h", text: "Pourquoi ne pas limper ?" },
      {
        type: "list",
        items: [
          "Tu ne peux **pas gagner le pot tout de suite** : en relançant, tu remportes souvent les blindes sans combat.",
          "Tu laisses la grosse blinde voir le flop **gratuitement** et tu invites d'autres joueurs : tu joues à 3 ou 4 avec une main moyenne.",
          "Tu perds l'**initiative** : ta mise au flop fera beaucoup moins peur.",
          "Si quelqu'un relance derrière toi, tu dois payer **hors de position** ou abandonner ce que tu as mis.",
          "Ton jeu devient lisible : limp = main faible, et les bons joueurs t'attaqueront.",
        ],
      },
      {
        type: "example",
        title: "Ouverture standard",
        text: "Tout le monde se couche jusqu'à toi au CO, tu as A♥ V♦. Relance à **0,12 €**. Si les blindes se couchent, tu gagnes 0,07 € sans voir de flop ; sinon, tu joues en position avec l'initiative.",
        cards: "AhJd",
      },
      {
        type: "example",
        title: "Isoler un limper",
        text: "Un joueur UTG limpe à 0,05 €. Au bouton avec R♠ D♠, ne te contente pas de suivre : relance à **0,20 €** (3 BB + 1 BB). Souvent, tu joueras seul contre le limper, en position, avec la meilleure main.",
        cards: "KsQs",
      },
      {
        type: "tip",
        text: "Stratégie simple pour débuter : **relance ou passe**. Derrière des limpers, payer avec une petite paire ou un connecteur assorti peut se défendre en position, mais n'ouvre jamais un coup en limpant.",
      },
      {
        type: "warning",
        text: "Ne change pas ta taille selon ta main (5 BB avec AA, 2 BB avec 76s) : même aux petites limites, certains joueurs le remarquent. Une taille par situation, quelle que soit ta main.",
      },
    ],
    keyPoints: [
      "Premier à entrer dans le coup : relance ou passe, ne limpe pas.",
      "Ouverture standard en ligne : 2 à 2,5 BB (3 BB depuis la petite blinde).",
      "Face à des limpers : 3 BB + 1 BB par limper (+ 1 BB hors de position).",
      "Même taille avec toutes tes mains dans une situation donnée.",
    ],
    quiz: [
      {
        question: "En 0,02/0,05 €, deux joueurs ont limpé. Tu relances au bouton. Quelle taille ?",
        choices: ["0,10 €", "0,15 €", "0,25 €", "0,50 €"],
        answer: 2,
        explanation: "3 BB + 1 BB par limper = 5 BB, soit 0,25 €.",
      },
      {
        question: "Quel est le principal défaut du limp ?",
        choices: [
          "Il coûte trop cher",
          "Tu ne peux pas gagner le pot tout de suite et tu invites les autres à jouer",
          "Il est interdit en ligne",
        ],
        answer: 1,
        explanation: "Le limp abandonne la possibilité de gagner les blindes et crée des pots à plusieurs avec des mains moyennes.",
      },
      {
        question: "Taille d'ouverture standard en ligne au bouton, personne n'est entré ?",
        choices: ["1 BB", "2 à 2,5 BB", "5 BB", "10 BB"],
        answer: 1,
        explanation: "2 à 2,5 BB suffisent pour mettre la pression sur les blindes sans trop risquer.",
      },
      {
        question: "Tu ouvres à 0,12 € et tout le monde se couche. Combien gagnes-tu ?",
        choices: ["0,05 €", "0,07 €", "0,12 €", "0,19 €"],
        answer: 1,
        explanation: "Tu récupères ta relance et gagnes les deux blindes : 0,02 + 0,05 = 0,07 €.",
      },
    ],
  },
  {
    id: "preflop-mains-piege",
    category: "preflop",
    level: 1,
    title: "Les mains piège : KJo, A9o et compagnie",
    summary: "Certaines mains ont l'air belles mais font perdre de gros pots : apprends à reconnaître la domination.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Une main est **dominée** quand l'adversaire a une de tes cartes avec un meilleur accompagnement : KJ contre KQ, A9 contre AJ. Tu dépends alors surtout des 3 cartes qui apparient ton accompagnement, et ton équité tombe à **environ un quart**.",
      },
      {
        type: "table",
        head: ["Ta main", "Contre", "Ton équité"],
        rows: [
          ["KJo", "KQo", "≈ 26 %"],
          ["A9o", "AJo", "≈ 27 %"],
          ["QTo", "KQo", "≈ 27 %"],
          ["KJo", "AKo", "≈ 26 %"],
          ["AQo", "AKo", "≈ 26 %"],
        ],
      },
      {
        type: "p",
        text: "Pire : quand tu touches ta paire, tu ne sais pas si tu es devant. Avec A9 sur un flop A-7-3, tu gagnes un petit pot contre A2 à A8, mais tu perds un gros pot contre AJ, AQ ou AK. Ce sont les **cotes implicites inversées**.",
      },
      { type: "h", text: "Les mains à surveiller" },
      {
        type: "list",
        items: [
          "**Figures dépareillées** : KJo, KTo, QJo, QTo, JTo.",
          "**As faibles dépareillés** : A9o à A2o.",
          "**Rois moyens dépareillés** : K9o, K8o et en dessous.",
        ],
      },
      { type: "h", text: "Quand elles deviennent jouables" },
      {
        type: "list",
        items: [
          "**En fin de parole** (CO, bouton) quand personne n'a relancé : les blindes ont des mains au hasard, la domination est plus rare.",
          "**En position**, contre des joueurs qui jouent beaucoup de mains.",
          "**Pas** en payant une relance d'UTG ou un 3-bet : la sélection adverse est pleine de mains qui te dominent.",
        ],
      },
      {
        type: "example",
        title: "Le piège classique",
        text: "UTG relance, tu paies au HJ avec R♥ V♣. Flop R♦ 8♠ 4♣ : top paire ! Il mise, tu paies ; au turn, il mise encore. Le problème : une relance d'UTG contient AK, KQ, AA, KK… qui te battent toutes. Tu perds souvent un gros pot avec une « belle » main.",
        cards: "KhJc | Kd8s4c",
      },
      {
        type: "example",
        title: "La même main, bien jouée",
        text: "Tout le monde se couche jusqu'à toi au bouton : avec R♥ V♣, relance. Les blindes ont rarement une main qui te domine, et tu auras la position.",
        cards: "KhJc",
      },
      {
        type: "tip",
        text: "Face à une relance, demande-toi : **quelles mains meilleures que la mienne paient ou relancent ?** Si la réponse est « beaucoup », passe. Payer « pour voir » est l'une des erreurs les plus chères des débutants.",
      },
    ],
    keyPoints: [
      "Une main dominée (KJ contre KQ, A9 contre AJ) n'a qu'environ 25 % d'équité.",
      "Toucher ta paire avec un kicker faible fait perdre de gros pots : cotes implicites inversées.",
      "KJo, KTo, QJo, A9o à A2o : jouables en fin de parole sans relance devant, pas face à une relance d'UTG.",
      "Face à une relance, compte les mains meilleures qui t'attendent.",
    ],
    quiz: [
      {
        question: "Quelle est l'équité d'A9o contre AJo avant le flop ?",
        choices: ["≈ 50 %", "≈ 40 %", "≈ 27 %", "≈ 10 %"],
        answer: 2,
        explanation: "Le 9 ne gagne que s'il s'apparie (ou par une quinte, une couleur) sans que le valet ne s'apparie : environ 27 %.",
      },
      {
        question: "UTG relance et tu as KJo au CO. Meilleure décision en général ?",
        choices: ["Payer", "Passer", "Faire tapis"],
        answer: 1,
        explanation: "La sélection d'UTG contient beaucoup de mains qui dominent KJo (AK, KQ, AJ) et de paires hautes.",
      },
      {
        question: "Pourquoi A9o est-il plus jouable au bouton quand tout le monde s'est couché ?",
        choices: [
          "Les blindes ont des mains au hasard, la domination est plus rare, et tu as la position",
          "Parce que le bouton gagne toujours",
          "Parce que les as sont plus forts au bouton",
        ],
        answer: 0,
        explanation: "Face à deux mains au hasard, A9o est souvent devant, et la position t'aide à jouer après le flop.",
      },
      {
        question: "Que sont les cotes implicites inversées ?",
        choices: [
          "Les pots que tu perds quand tu touches ta main mais qu'un adversaire a mieux",
          "Les gains quand l'adversaire bluffe",
          "La commission prélevée par la salle",
        ],
        answer: 0,
        explanation: "Avec une main dominée, toucher te fait souvent perdre plus qu'ignorer le coup.",
      },
    ],
  },
  {
    id: "preflop-3bet",
    category: "preflop",
    level: 2,
    title: "Le 3-bet : relancer une relance",
    summary: "Quand re-relancer avant le flop, avec quelles mains, et de combien.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Avant le flop, la grosse blinde compte comme la première mise. La relance d'ouverture est la deuxième, et la re-relance s'appelle le **3-bet**. Si quelqu'un re-relance encore, c'est un **4-bet**.",
      },
      { type: "h", text: "Deux raisons de 3-bet" },
      {
        type: "list",
        items: [
          "**Pour la valeur** : ta main est meilleure que la plupart de celles qui vont payer. Base : QQ+ et AK (≈ 2,6 % des mains). Face à une ouverture du CO ou du bouton, ajoute JJ, TT, AQ, AJs, KQs.",
          "**En bluff** : ta main n'est pas assez forte pour payer, mais elle a de bonnes qualités. Les meilleurs candidats : **A5s à A2s** (ils bloquent les as adverses et peuvent faire couleur ou quinte), quelques connecteurs assortis (76s, 65s).",
          "Avec les mains moyennes (88, AJo, KQo), **payer** ou **passer** est souvent mieux : un 3-bet ferait coucher les pires mains et payer les meilleures.",
        ],
      },
      { type: "h", text: "Quelle taille ?" },
      {
        type: "table",
        head: ["Ta situation", "Taille du 3-bet", "Face à une ouverture à 2,5 BB"],
        rows: [
          ["En position (tu parles après lui)", "≈ 3 fois l'ouverture", "7,5 à 8 BB"],
          ["Hors de position (depuis les blindes)", "≈ 4 fois l'ouverture", "10 à 11 BB"],
          ["Un joueur a déjà payé l'ouverture", "+ 1 ouverture par joueur", "≈ 10 BB en position, ≈ 13 BB hors de position"],
        ],
      },
      {
        type: "p",
        text: "Hors de position, tu relances plus gros pour que l'adversaire ne puisse pas payer avec trop de mains et profiter de sa position.",
      },
      {
        type: "example",
        title: "3-bet pour la valeur",
        text: "Le CO ouvre à 0,12 €. Au bouton avec A♠ R♦, tu 3-bet à **0,36 €** (3 fois). Tu es devant presque toutes les mains qui paient, et tu joueras en position.",
        cards: "AsKd",
      },
      {
        type: "example",
        title: "3-bet en bluff",
        text: "Le bouton ouvre à 0,12 €, tu es en grosse blinde avec A♥ 4♥. Tu 3-bet à **0,50 €** (environ 4 fois). Ton as réduit ses combinaisons d'AA de 6 à 3, et d'AK de 16 à 12. S'il paie, tu peux encore toucher une couleur à l'as ou une quinte.",
        cards: "Ah4h",
      },
      { type: "h", text: "Face à un 3-bet" },
      {
        type: "list",
        items: [
          "**4-bet** (≈ 2,2 à 2,5 fois le 3-bet) avec AA, KK, et souvent QQ et AK.",
          "**Payer** en position avec des mains qui jouent bien : JJ, TT, AQs, KQs.",
          "**Passer** le reste : AJo, KJo ou les petites mains face à un 3-bet perdent de l'argent sur le long terme.",
        ],
      },
      {
        type: "tip",
        text: "Aux petites limites en ligne, beaucoup de joueurs **paient trop** les 3-bets et bluffent rarement en 4-bet. Adapte-toi : 3-bet un peu plus pour la valeur (JJ, TT, AQ) et un peu moins en bluff. Un 4-bet d'un joueur prudent, c'est très souvent AA ou KK.",
      },
    ],
    keyPoints: [
      "Le 3-bet est une re-relance : pour la valeur (QQ+, AK, plus large contre les positions tardives) ou en bluff (A5s-A2s…).",
      "Taille : ≈ 3 fois l'ouverture en position, ≈ 4 fois hors de position.",
      "Les meilleurs bluffs bloquent les mains fortes adverses et restent jouables s'ils sont payés.",
      "Contre des joueurs qui paient trop : plus de 3-bets pour la valeur, moins de bluffs.",
    ],
    quiz: [
      {
        question: "Le HJ ouvre à 2,5 BB. Tu es au bouton. Quelle taille de 3-bet ?",
        choices: ["5 BB", "7,5 BB", "15 BB", "Tapis"],
        answer: 1,
        explanation: "En position, environ 3 fois l'ouverture : 3 × 2,5 = 7,5 BB.",
      },
      {
        question: "Pourquoi A5s est-il un bon 3-bet en bluff ?",
        choices: [
          "C'est une main très forte",
          "Il bloque des as adverses et peut faire couleur ou quinte s'il est payé",
          "Le 5 est une bonne carte",
        ],
        answer: 1,
        explanation: "L'as rend AA et AK moins probables chez l'adversaire, et la main garde des chances quand elle est payée.",
      },
      {
        question: "Tu as un as en main. Combien de combinaisons d'AA reste-t-il à ton adversaire ?",
        choices: ["6", "4", "3", "1"],
        answer: 2,
        explanation: "Il reste 3 as : on peut en former 3 paires (3 × 2 ÷ 2 = 3).",
      },
      {
        question: "Contre un joueur qui paie presque tous les 3-bets, que faut-il faire ?",
        choices: ["3-bet plus en bluff", "3-bet plus pour la valeur et moins en bluff", "Ne plus jamais 3-bet"],
        answer: 1,
        explanation: "Un joueur qui paie trop rend les bluffs inutiles et les relances de valeur très rentables.",
      },
    ],
  },
  {
    id: "preflop-defendre-bb",
    category: "preflop",
    level: 2,
    title: "Défendre sa grosse blinde",
    summary: "Tu as déjà payé une partie de la relance : quelles mains défendre, et pourquoi pas toutes.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "En grosse blinde, tu as déjà mis 1 BB. Face à une relance, tu paies donc moins cher que les autres et la cote est bonne. Mais tu joueras **hors de position** pendant tout le coup : il faut trouver le bon équilibre.",
      },
      {
        type: "table",
        head: ["Ouverture adverse", "Tu paies", "Pot après ton call", "Équité minimale"],
        rows: [
          ["2 BB", "1 BB", "4,5 BB", "22 %"],
          ["2,5 BB", "1,5 BB", "5,5 BB", "27 %"],
          ["3 BB", "2 BB", "6,5 BB", "31 %"],
        ],
      },
      {
        type: "p",
        text: "Avec l'ouverture à 2,5 BB : tu paies 1,5 BB et le pot final fait 5,5 BB (0,5 de petite blinde + ta blinde + 2,5 + 1,5). Il te faut au moins 1,5 ÷ 5,5 = **27 %** d'équité.",
      },
      {
        type: "warning",
        text: "Ces chiffres sont un minimum théorique. Hors de position, tu ne **réalises** pas toute ton équité : tu te coucheras parfois avec la meilleure main, et tu gagneras moins quand tu touches. Ajoute la commission (rake) des petites limites : défends un peu moins large que la cote brute ne le suggère.",
      },
      { type: "h", text: "Qui défendre, contre qui ?" },
      {
        type: "list",
        items: [
          "**Contre le bouton ou le CO** (qui ouvrent large) : défends beaucoup, environ 40 % de tes mains (en payant ou en 3-bet).",
          "**Contre UTG** (qui ouvre serré) : défends moins, environ 20 à 25 %.",
          "**Bonnes mains à payer** : mains assorties (K8s, Q9s, 97s, 65s), paires, as assortis, figures dépareillées correctes (KTo, QJo).",
          "**À jeter** : dépareillées faibles et non connectées (K3o, Q5o, J4o, 83o). Elles font rarement une bonne main et sont souvent dominées.",
          "**3-bet** (≈ 4 fois l'ouverture) : tes meilleures mains et quelques bluffs (A5s-A2s).",
        ],
      },
      {
        type: "example",
        title: "Défense correcte",
        text: "Le bouton ouvre à 0,12 €, la petite blinde passe. Tu as D♥ 9♥ en grosse blinde : tu paies 0,07 € pour un pot final de 0,26 €, soit 27 % d'équité nécessaire. Main assortie et connectée : un call facile.",
        cards: "Qh9h",
      },
      {
        type: "example",
        title: "Défense ratée",
        text: "UTG ouvre à 0,12 €. Tu as R♣ 3♦. La cote semble correcte, mais ta main est faible contre une sélection serrée (AK, KQ, paires hautes) et tu joueras hors de position. Passe.",
        cards: "Kc3d",
      },
      {
        type: "tip",
        text: "Après avoir payé en grosse blinde, ne lâche pas tous les flops ratés : avec un tirage ou une paire, tu peux souvent payer une petite mise de continuation, et parfois faire un check-raise.",
      },
    ],
    keyPoints: [
      "En grosse blinde, face à une ouverture à 2,5 BB, il te faut environ 27 % d'équité.",
      "Hors de position, tu réalises mal ton équité : ne défends pas n'importe quoi.",
      "Défends large contre le bouton (≈ 40 %), serré contre UTG (≈ 20-25 %).",
      "Préfère les mains assorties et connectées aux dépareillées faibles.",
    ],
    quiz: [
      {
        question: "Le bouton ouvre à 2 BB. En grosse blinde, quelle équité minimale te faut-il pour payer ?",
        choices: ["22 %", "33 %", "50 %", "10 %"],
        answer: 0,
        explanation: "Tu paies 1 BB pour un pot final de 4,5 BB : 1 ÷ 4,5 ≈ 22 %.",
      },
      {
        question: "Pourquoi défendre moins contre UTG que contre le bouton ?",
        choices: [
          "UTG ouvre des mains plus fortes : ta main sera plus souvent dominée",
          "UTG mise toujours plus gros",
          "Ce n'est pas vrai",
        ],
        answer: 0,
        explanation: "Plus la sélection adverse est forte, moins tes mains moyennes ont d'équité contre elle.",
      },
      {
        question: "Quelle main défendre plutôt face à une ouverture du bouton ?",
        choices: ["K3o", "9♠ 7♠ (97s)", "J2o", "83o"],
        answer: 1,
        explanation: "97s est assortie et connectée : elle fait des quintes et des couleurs, et joue bien après le flop.",
      },
      {
        question: "Pourquoi ne pas défendre toutes les mains qui ont 27 % d'équité ?",
        choices: [
          "Hors de position, on ne réalise pas toute son équité, et il y a la commission",
          "La grosse blinde n'a pas le droit de payer",
          "Parce que 27 %, c'est trop",
        ],
        answer: 0,
        explanation: "L'équité brute suppose qu'on va toujours à l'abattage ; hors de position, ce n'est pas le cas.",
      },
    ],
  },
  {
    id: "preflop-petites-paires",
    category: "preflop",
    level: 2,
    title: "Les petites paires : chasser le brelan",
    summary: "Avec 22 à 66, tu joues surtout pour toucher un brelan : la règle des 15 à 20 fois te dit quand c'est rentable.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Une petite paire (22 à 66) vaut rarement grand-chose sans amélioration : au flop, il y aura souvent des cartes plus hautes. Sa vraie force : quand elle touche un **brelan**, il est très bien caché et peut gagner un gros pot.",
      },
      {
        type: "table",
        head: ["Avec une paire en main", "Probabilité"],
        rows: [
          ["Brelan (ou mieux) au flop", "11,8 % (≈ 1 fois sur 8,5)"],
          ["Flop raté", "88,2 %"],
          ["Cote contre toi", "≈ 7,5 contre 1"],
        ],
      },
      {
        type: "p",
        text: "Si tu paies seulement pour toucher un brelan, tu rates **7,5 fois** pour 1 réussite. Pour être rentable, ce que tu gagnes quand tu touches doit compenser toutes ces pertes : ce sont les **cotes implicites**, l'argent que tu gagneras plus tard dans le coup.",
      },
      { type: "h", text: "La règle des 15 à 20 fois" },
      {
        type: "p",
        text: "Tu ne gagnes pas tout le tapis adverse à chaque brelan. On se donne donc de la marge : paie pour chasser le brelan seulement si le **tapis effectif** (le plus petit des deux) vaut au moins **15 à 20 fois** le montant à payer.",
      },
      {
        type: "table",
        head: ["Situation", "À payer", "Rapport", "Décision"],
        rows: [
          ["Ouverture à 2,5 BB, tapis de 100 BB", "2,5 BB", "40 fois", "Paie (ou relance)"],
          ["Ouverture à 3 BB, adversaire à 30 BB", "3 BB", "10 fois", "Passe"],
          ["3-bet à 9 BB après ton ouverture à 2,5 BB, 100 BB", "6,5 BB", "≈ 15 fois", "Limite : paie seulement en position, contre un joueur qui paie beaucoup"],
        ],
      },
      {
        type: "example",
        title: "Brelan au flop",
        text: "Le CO ouvre à 0,12 €, tu paies au bouton avec 6♣ 6♦. Flop R♠ 6♥ 2♦ : brelan de 6 ! Si ton adversaire a un roi, il peut payer plusieurs mises. C'est pour ce genre de coup que tu as payé.",
        cards: "6c6d | Ks6h2d",
      },
      {
        type: "example",
        title: "Flop raté",
        text: "Même départ, mais le flop est A♥ D♠ 9♣ : trois cartes au-dessus de ta paire. S'il mise, passe sans regret. Ça arrivera presque 9 fois sur 10.",
        cards: "6c6d | AhQs9c",
      },
      {
        type: "tip",
        text: "Tu peux bien sûr **ouvrir** les petites paires en relançant (voir les tableaux préflop). La règle des 15 à 20 fois sert quand tu dois **payer** une relance.",
      },
      {
        type: "warning",
        text: "Un brelan n'est pas invincible : il peut perdre contre une couleur ou une quinte sur un tableau dangereux, ou contre un brelan plus haut. Ne joue pas tout ton tapis les yeux fermés.",
      },
    ],
    keyPoints: [
      "Une paire touche un brelan ou mieux au flop 11,8 % du temps (≈ 1 fois sur 8,5).",
      "Paie pour chasser le brelan si le tapis effectif vaut au moins 15 à 20 fois la mise à payer.",
      "Flop raté avec des cartes plus hautes : abandonne face à une mise.",
      "Les cotes implicites dépendent de l'adversaire : il doit pouvoir payer gros.",
    ],
    quiz: [
      {
        question: "Avec une paire en main, à quelle fréquence touches-tu un brelan ou mieux au flop ?",
        choices: ["≈ 5 %", "≈ 12 %", "≈ 25 %", "≈ 33 %"],
        answer: 1,
        explanation: "11,8 % exactement, soit environ 1 fois sur 8,5.",
      },
      {
        question: "On t'ouvre à 3 BB, l'adversaire n'a que 30 BB. Tu as 44. Que fais-tu pour chasser le brelan ?",
        choices: ["Je paie", "Je passe : le rapport n'est que de 10 fois", "Je fais tapis obligatoirement"],
        answer: 1,
        explanation: "30 ÷ 3 = 10 fois seulement : même quand tu touches, tu ne gagneras pas assez pour compenser.",
      },
      {
        question: "Qu'appelle-t-on les cotes implicites ?",
        choices: [
          "L'argent que tu espères gagner plus tard dans le coup si tu touches",
          "La commission de la salle",
          "La probabilité de recevoir une paire",
        ],
        answer: 0,
        explanation: "Elles s'ajoutent à l'argent déjà au milieu pour juger si un call est rentable.",
      },
      {
        question: "Tu as 55, le flop est A♠ R♦ 9♥ et ton adversaire mise. Que fais-tu le plus souvent ?",
        choices: ["Je relance pour savoir où j'en suis", "Je passe", "Je paie jusqu'à la river"],
        answer: 1,
        explanation: "Ton plan était de toucher un brelan. C'est raté, et ta paire est sous trois cartes.",
      },
    ],
  },
];
