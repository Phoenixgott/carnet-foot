/** Leçons « Après le flop » — propriétaire : agent C1 (réexportées par part1.ts). */
import type { Lesson } from "../../core/types";

export const LESSONS_P1_POSTFLOP: Lesson[] = [
  {
    id: "postflop-cbet-texture",
    category: "postflop",
    level: 2,
    title: "La mise de continuation et la texture du tableau",
    summary: "Après avoir relancé avant le flop, quand miser à nouveau, et de combien, selon le tableau.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Tu as relancé avant le flop, un adversaire a payé. Au flop, si tu mises encore, c'est une **mise de continuation** (« c-bet »). Elle marche souvent, parce que ton adversaire rate le flop la plupart du temps.",
      },
      { type: "h", text: "Lire la texture du tableau" },
      {
        type: "table",
        head: ["Texture", "Exemple", "Ce que ça veut dire"],
        rows: [
          ["**Sec**", "K♠ 7♦ 2♣", "Peu de tirages : la main qui mène au flop mène souvent à la river"],
          ["**Coordonné**", "J♥ 10♥ 9♣", "Beaucoup de quintes, couleurs et doubles paires possibles"],
          ["**Apparié**", "8♠ 8♦ 4♣", "Peu de mains l'ont touché"],
          ["**Monotone**", "Q♥ 8♥ 3♥", "Trois cartes d'une couleur : une couleur est déjà possible"],
        ],
      },
      {
        type: "p",
        text: "Qui a l'avantage ? Le relanceur préflop a plus de mains fortes avec des **cartes hautes** (AA, KK, AK, AQ) : sur R-7-2, c'est lui. Sur 8-7-6, la grosse blinde, qui défend avec beaucoup de petites cartes connectées, a plus de quintes et de doubles paires.",
      },
      {
        type: "table",
        head: ["Situation", "Fréquence de c-bet", "Taille"],
        rows: [
          ["Flop sec et haut, à deux joueurs", "Souvent", "Petite : 25 à 33 % du pot"],
          ["Flop coordonné (V-10-9, 8-7-6)", "Moins souvent", "50 à 75 % du pot, ou check"],
          ["Trois joueurs ou plus", "Rarement : vraie main ou bon tirage", "50 à 75 % du pot"],
        ],
      },
      {
        type: "example",
        title: "C-bet facile",
        text: "Tu ouvres au bouton à 2,5 BB, la grosse blinde paie : pot de 5,5 BB. Flop K♥ 7♣ 2♦ : rien pour toi, mais ce tableau sec favorise ta sélection. Mise **environ 1,8 BB** (un tiers du pot). Elle devra se défendre avec une paire, et elle rate souvent.",
        cards: "AsQd | Kh7c2d",
      },
      {
        type: "example",
        title: "Mieux vaut checker",
        text: "Même situation, flop 10♥ 9♥ 8♣. Avec A♠ K♦, tu n'as ni paire ni vrai tirage, et ce tableau touche beaucoup les mains de la grosse blinde (valets, 7, 9-8, 10-9, tirages). Checke : tu verras le turn gratuitement, avec un as ou un roi comme espoir.",
        cards: "AsKd | Th9h8c",
      },
      {
        type: "tip",
        text: "Pense **plan sur deux rues** : sur quelles cartes du turn vas-tu miser à nouveau ? Les cartes qui t'améliorent, ou qui font peur à l'adversaire (un as, par exemple), sont de bonnes candidates.",
      },
      {
        type: "warning",
        text: "Aux petites limites, beaucoup de joueurs ne se couchent **jamais** avec une paire. Contre eux, c-bet moins souvent en bluff, et mise surtout pour la valeur.",
      },
    ],
    keyPoints: [
      "Tableau sec et haut : c-bet souvent et petit (25-33 % du pot).",
      "Tableau coordonné : c-bet moins souvent, plus gros (50-75 %), ou checke.",
      "Plus il y a d'adversaires, moins tu bluffes.",
      "Prévois ton turn avant de miser au flop.",
    ],
    quiz: [
      {
        question: "Quel flop est le plus « sec » ?",
        choices: ["J♥ 10♥ 9♣", "K♠ 7♦ 2♣", "8♠ 7♠ 6♦"],
        answer: 1,
        explanation: "R-7-2 de trois couleurs différentes n'offre presque aucun tirage.",
      },
      {
        question: "Sur R-7-2 de couleurs différentes, à deux joueurs, quelle taille de c-bet ?",
        choices: ["25 à 33 % du pot", "Le double du pot", "Tapis"],
        answer: 0,
        explanation: "Sur un tableau sec qui te favorise, une petite mise suffit : elle coûte peu et fait coucher beaucoup de mains.",
      },
      {
        question: "Tu as relancé préflop, trois adversaires paient. Flop 9♥ 8♥ 6♣, tu as A♣ K♦. Que fais-tu le plus souvent ?",
        choices: ["C-bet obligatoire", "Check", "Tapis"],
        answer: 1,
        explanation: "À quatre joueurs sur un tableau coordonné, quelqu'un a presque toujours touché : sans main ni tirage, checke.",
      },
      {
        question: "Pourquoi le relanceur préflop a-t-il l'avantage sur un flop R-7-2 ?",
        choices: [
          "Sa sélection contient plus de cartes hautes (AK, KK, AA)",
          "Parce qu'il parle toujours en premier",
          "Parce que les rois sont rouges",
        ],
        answer: 0,
        explanation: "Il a plus de rois forts et de paires hautes que la grosse blinde, qui défend beaucoup de petites mains.",
      },
    ],
  },
  {
    id: "postflop-valeur-bluff",
    category: "postflop",
    level: 2,
    title: "Miser pour la valeur ou bluffer ?",
    summary: "Avant chaque mise, sache pourquoi tu mises : te faire payer par pire, ou faire coucher mieux.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Une mise a toujours un but. Si tu ne sais pas lequel, il vaut souvent mieux checker. Deux questions suffisent :",
      },
      {
        type: "list",
        items: [
          "**Valeur** : des mains **moins bonnes** que la mienne vont-elles payer ?",
          "**Bluff** : des mains **meilleures** que la mienne vont-elles se coucher ?",
        ],
      },
      {
        type: "p",
        text: "Si la réponse est **non aux deux**, ne mise pas : tu ferais coucher les mains que tu bats et payer celles qui te battent.",
      },
      {
        type: "table",
        head: ["Ta main", "Exemple sur K♦ 8♠ 3♥", "Plan habituel"],
        rows: [
          ["Forte", "A-R, brelan de 8", "Mise pour la valeur, souvent sur plusieurs rues"],
          ["Moyenne", "7-7, 8-x, roi avec petit kicker", "Checke ou paie une mise raisonnable"],
          ["Faible", "D-V sans paire, 6-5", "Abandonne, ou bluffe de temps en temps"],
        ],
      },
      {
        type: "example",
        title: "Mise de valeur",
        text: "Top paire, meilleur kicker sur un tableau sec. Mise : R-D, R-V, R-10, les 8 et même certaines paires (D-D, V-V) peuvent payer. C'est exactement ce que tu veux.",
        cards: "AhKc | Kd8s3h",
      },
      {
        type: "example",
        title: "Ni valeur ni bluff",
        text: "Avec 7-7, si tu mises, les mains meilleures (les rois, les 8, A-A) paient et les pires (D-V, A-10) se couchent. Checke et essaie d'aller à l'abattage à moindre coût.",
        cards: "7c7d | Kd8s3h",
      },
      { type: "h", text: "Bien choisir ses bluffs" },
      {
        type: "list",
        items: [
          "Préfère les mains **sans valeur d'abattage** : elles ne gagneraient jamais en checkant.",
          "Préfère les mains qui peuvent **s'améliorer** (tirages) : c'est un semi-bluff.",
          "Préfère les mains qui **bloquent** les meilleures mains adverses (l'as de la couleur quand une couleur est possible, par exemple).",
          "Raconte une histoire **cohérente** : ta mise doit ressembler à une main que tu pourrais avoir.",
        ],
      },
      {
        type: "tip",
        text: "Combien de fois un bluff doit-il marcher ? Mise ÷ (pot + mise). Une mise de moitié du pot doit faire coucher l'adversaire **33 %** du temps ; une mise de la taille du pot, **50 %**.",
      },
      {
        type: "warning",
        text: "Contre une « station » (un joueur qui paie tout), arrête de bluffer et mise **plus souvent et plus gros pour la valeur**. C'est la principale façon de battre les joueurs des petites limites.",
      },
    ],
    keyPoints: [
      "Valeur : des mains moins bonnes paient. Bluff : des mains meilleures se couchent.",
      "Les mains moyennes préfèrent checker et aller à l'abattage à moindre coût.",
      "Les bons bluffs n'ont pas de valeur d'abattage, ont des tirages ou des bloqueurs.",
      "Contre les joueurs qui paient trop : moins de bluffs, plus de valeur.",
    ],
    quiz: [
      {
        question: "Tu mises pour la valeur quand…",
        choices: [
          "des mains moins bonnes que la tienne peuvent payer",
          "des mains meilleures vont se coucher",
          "tu as peur de perdre le pot",
        ],
        answer: 0,
        explanation: "Une mise de valeur gagne de l'argent quand pire paie.",
      },
      {
        question: "Tu as une paire moyenne sur un tableau sec. En général, tu…",
        choices: ["mises gros pour protéger ta main", "checkes ou paies une mise raisonnable", "fais tapis"],
        answer: 1,
        explanation: "Miser ferait coucher les mains plus faibles et payer les plus fortes.",
      },
      {
        question: "Tu bluffes de la moitié du pot. Combien de fois l'adversaire doit-il se coucher pour que ce soit rentable ?",
        choices: ["20 %", "33 %", "50 %", "66 %"],
        answer: 1,
        explanation: "0,5 ÷ (1 + 0,5) = 33 %.",
      },
      {
        question: "Contre un joueur qui paie tout jusqu'à la river, il faut…",
        choices: ["bluffer plus", "bluffer moins et miser plus pour la valeur", "ne plus miser du tout"],
        answer: 1,
        explanation: "Il ne se couche pas : tes bluffs perdent, tes mises de valeur sont payées.",
      },
    ],
  },
  {
    id: "postflop-tirages",
    category: "postflop",
    level: 2,
    title: "Jouer ses tirages et le semi-bluff",
    summary: "Couleur ou quinte à compléter : quand payer, quand miser, et pourquoi le semi-bluff est si fort.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Un **tirage**, c'est une main pas encore faite qui peut le devenir : 4 cartes à la couleur, 4 cartes à la quinte. Les cartes qui complètent ta main sont tes **outs**.",
      },
      {
        type: "table",
        head: ["Tirage", "Outs", "Turn seul", "Turn + river"],
        rows: [
          ["Quinte par le ventre", "4", "8,5 %", "16,5 %"],
          ["Quinte par les deux bouts", "8", "17,0 %", "31,5 %"],
          ["Couleur", "9", "19,1 %", "35,0 %"],
          ["Couleur + quinte par les deux bouts", "15", "31,9 %", "54,1 %"],
        ],
      },
      {
        type: "p",
        text: "La colonne « turn + river » ne vaut que si tu vois **les deux cartes** : c'est le cas si quelqu'un est à tapis, pas forcément si l'adversaire peut encore miser au turn.",
      },
      { type: "h", text: "Deux façons de jouer un tirage" },
      {
        type: "list",
        items: [
          "**Passive** : tu checkes et paies en espérant toucher. Rentable seulement si la cote du pot (ou les cotes implicites) le permet.",
          "**Agressive, le semi-bluff** : tu mises ou relances avec ton tirage. Tu gagnes si l'adversaire se couche tout de suite, **ou** si tu touches ensuite. Deux chances au lieu d'une.",
        ],
      },
      {
        type: "example",
        title: "Le tirage monstre",
        text: "Avec 9♥ 8♥ sur 10♥ 7♥ 2♣ : tirage couleur (9 outs) et quinte par les deux bouts (valet ou 6, soit 6 outs de plus qui ne sont pas des cœurs). Total : **15 outs**. Contre A-10, tu as environ **57 %** d'équité : tu es favori ! Miser ou relancer est souvent le meilleur choix.",
        cards: "9h8h | Th7h2c",
      },
      {
        type: "example",
        title: "Semi-bluff avec la couleur max",
        text: "Avec A♥ 5♥ sur K♥ 9♥ 3♣, tu as le tirage à la couleur max, plus un as qui peut parfois gagner. Contre R-D, ton équité est d'environ **46 %** si vous allez à l'abattage. Une relance peut le faire coucher ; s'il paie, tu as presque une chance sur deux.",
        cards: "Ah5h | Kh9h3c",
      },
      { type: "h", text: "Attention aux mauvais tirages" },
      {
        type: "list",
        items: [
          "**Couleur non max** : avec une petite couleur, une couleur plus haute peut te battre.",
          "**Quinte par le bas** : tu complètes, mais un adversaire avec une carte plus haute fait une meilleure quinte.",
          "**Tableau apparié** : un full ou un carré est possible, tes tirages valent moins.",
          "**Tirage arrière** (3 cartes à la couleur au flop) : il faut deux bonnes cartes de suite, environ **4 %**. Un petit bonus, pas une raison de payer.",
        ],
      },
      {
        type: "tip",
        text: "Le semi-bluff marche mieux quand tu as l'**initiative** ou la position, et contre des adversaires capables de se coucher. Contre une station, paie quand la cote est bonne… et mise gros quand tu touches.",
      },
    ],
    keyPoints: [
      "Couleur : 9 outs (35 % jusqu'à la river). Deux bouts : 8 outs (31,5 %). Ventre : 4 outs (16,5 %).",
      "Le semi-bluff donne deux façons de gagner : l'adversaire se couche, ou tu touches.",
      "Avec 15 outs, tu es souvent favori, même contre une paire.",
      "Méfie-toi des tirages non max et des tableaux appariés.",
    ],
    quiz: [
      {
        question: "Combien d'outs pour un tirage couleur au flop ?",
        choices: ["4", "8", "9", "13"],
        answer: 2,
        explanation: "13 cartes par couleur, 4 déjà visibles (2 en main, 2 au tableau) : il en reste 9.",
      },
      {
        question: "Quel est l'avantage du semi-bluff sur le simple call ?",
        choices: ["Il donne deux façons de gagner", "Il ne coûte jamais rien", "Il garantit de toucher"],
        answer: 0,
        explanation: "L'adversaire peut se coucher tout de suite, et sinon tu peux encore toucher ton tirage.",
      },
      {
        question: "Tirage quinte par les deux bouts au flop : chance de toucher en voyant turn et river ?",
        choices: ["≈ 8 %", "≈ 17 %", "≈ 31 %", "≈ 50 %"],
        answer: 2,
        explanation: "8 outs sur deux cartes : 31,5 %.",
      },
      {
        question: "Tu as un tirage couleur à cœur. Le cœur qui tombe double une carte du tableau. Que crains-tu ?",
        choices: ["Une quinte", "Un full ou un carré", "Rien du tout"],
        answer: 1,
        explanation: "Un tableau apparié permet le full : ta couleur peut ne plus suffire.",
      },
    ],
  },
  {
    id: "postflop-controle-pot",
    category: "postflop",
    level: 2,
    title: "Le contrôle du pot : petite main, petit pot",
    summary: "Avec une main moyenne, garde le pot petit pour aller à l'abattage sans perdre gros.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Beaucoup de pots se jouent avec des mains **moyennes** : top paire avec un petit kicker, deuxième paire. Elles battent les bluffs et les mains plus faibles, mais perdent contre tout ce qui mise fort. Le but : **arriver à l'abattage sans gonfler le pot**.",
      },
      {
        type: "p",
        text: "Règle simple : **gros pot = grosse main**. La taille du pot que tu acceptes de jouer doit correspondre à la force de ta main.",
      },
      {
        type: "table",
        head: ["Ta main", "Rues de valeur", "Plan habituel"],
        rows: [
          ["Brelan, quinte, couleur, double paire forte", "3", "Mise flop, turn et river"],
          ["Top paire bon kicker, overpair", "2", "Mise deux fois, checke une fois"],
          ["Top paire petit kicker, deuxième paire", "1", "Une petite mise, ou check-call"],
          ["Petite paire, hauteur as", "0", "Checke, abattage le moins cher possible"],
        ],
      },
      { type: "h", text: "Les outils du contrôle du pot" },
      {
        type: "list",
        items: [
          "**Checker derrière** en position (souvent au turn) : tu vois la carte suivante gratuitement.",
          "**Payer plutôt que relancer** : une relance avec une main moyenne fait coucher les pires et payer les meilleures.",
          "**Miser petit** pour être payé par des mains plus faibles sans faire exploser le pot.",
          "**Checker-payer** hors de position plutôt que miser et te faire relancer.",
        ],
      },
      {
        type: "example",
        title: "Check au turn en position",
        text: "Tu ouvres au bouton avec A♦ J♣, la grosse blinde paie. Flop J♠ 8♥ 4♣ : top paire, meilleur kicker ; tu mises, elle paie. Turn K♦ : une carte qui améliore ses rois. Checke derrière : le pot reste petit et tu vois la river gratuitement. À la river, tu pourras miser pour la valeur ou payer une mise raisonnable.",
        cards: "AdJc | Js8h4cKd",
      },
      {
        type: "example",
        title: "Erreur classique",
        text: "Avec K♥ 9♣ sur K♦ 7♠ 3♥, tu mises et l'adversaire relance. Si tu relances encore, seules les mains meilleures (R-D, R-V, A-R, 7-7, 3-3) continuent. Contre A-R, tu n'as qu'environ **12 %**. Paie ou passe selon l'adversaire, mais ne gonfle pas le pot.",
        cards: "Kh9c | Kd7s3h",
      },
      {
        type: "tip",
        text: "En position, checker derrière au turn avec une main moyenne te protège aussi du **check-raise** : on ne peut pas te relancer si tu ne mises pas.",
      },
      {
        type: "warning",
        text: "Contrôler le pot ne veut pas dire être passif avec tout. Avec une main forte sur un tableau plein de tirages, mise pour faire payer les tirages : ne leur donne pas de carte gratuite.",
      },
    ],
    keyPoints: [
      "Gros pot = grosse main ; petit pot = main moyenne.",
      "Top paire bon kicker vaut souvent 2 rues de valeur, pas 3.",
      "En position, checker derrière au turn garde le pot petit et évite le check-raise.",
      "Avec une main moyenne, payer vaut souvent mieux que relancer.",
    ],
    quiz: [
      {
        question: "Avec top paire et petit kicker, combien de rues de valeur peux-tu espérer en général ?",
        choices: ["3", "Environ 1", "Aucune, il faut se coucher"],
        answer: 1,
        explanation: "Au-delà d'une mise, ce sont surtout des mains meilleures qui continuent.",
      },
      {
        question: "Pourquoi éviter de relancer avec une main moyenne ?",
        choices: [
          "Les mains plus faibles se couchent et les plus fortes continuent",
          "C'est interdit",
          "Ça fait toujours gagner plus",
        ],
        answer: 0,
        explanation: "La relance isole ta main contre celles qui la battent.",
      },
      {
        question: "Au bouton avec une deuxième paire, la grosse blinde checke au turn. Option de contrôle du pot ?",
        choices: ["Faire tapis", "Checker derrière", "Se coucher"],
        answer: 1,
        explanation: "Tu vois la river gratuitement et tu ne risques pas de te faire check-raiser.",
      },
      {
        question: "Avec un brelan sur un tableau plein de tirages, que faire ?",
        choices: ["Checker pour contrôler le pot", "Miser pour faire payer les tirages", "Se coucher"],
        answer: 1,
        explanation: "Ta main est forte mais vulnérable : fais payer les tirages pendant que tu es devant.",
      },
    ],
  },
  {
    id: "postflop-tailles-mise",
    category: "postflop",
    level: 2,
    title: "Choisir la taille de ses mises",
    summary: "Petite, moyenne ou grosse : chaque taille de mise a un but, un coût et un message.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "On exprime les mises **en pourcentage du pot** : la logique est la même à 0,05 € ou à 5 € de grosse blinde. Pot de 1 €, mise de 0,50 € = **mise de moitié du pot** (50 %).",
      },
      {
        type: "table",
        head: ["Taille", "Ton bluff doit marcher", "Équité pour payer", "Usage typique"],
        rows: [
          ["25-33 % du pot", "20-25 %", "17-20 %", "C-bet sur tableau sec, valeur fine"],
          ["50 %", "33 %", "25 %", "Usage général"],
          ["66-75 %", "40-43 %", "29-30 %", "Tableaux coordonnés, grosses mains, semi-bluffs"],
          ["100 % (pot)", "50 %", "33 %", "River : très forte main ou bluff"],
          ["150 % (overbet)", "60 %", "≈ 38 %", "Avancé : quand tes mains sont bien plus fortes"],
        ],
      },
      {
        type: "p",
        text: "« Ton bluff doit marcher » : la part de couchés nécessaire, soit mise ÷ (pot + mise). « Équité pour payer » : ce qu'il faut à l'adversaire pour suivre, soit mise ÷ (pot + 2 × mise).",
      },
      { type: "h", text: "Comment choisir ?" },
      {
        type: "list",
        items: [
          "**Quelles mains veux-tu faire payer ?** Des mains faibles (deuxième paire, hauteur as) : mise petit. Des tirages ou des mains fortes : mise gros.",
          "**Quelles mains veux-tu faire coucher ?** Une petite mise ne fait pas coucher les tirages : ils ont la cote pour payer.",
          "**Combien reste-t-il dans les tapis ?** Pour mettre tout le tapis en trois mises, il faut des mises assez grosses dès le flop.",
        ],
      },
      {
        type: "example",
        title: "La croissance du pot",
        text: "Pot de 6 BB au flop, tapis de 97 BB. Si tu mises **2/3 du pot** à chaque rue et qu'il paie : 4 BB au flop, 9,3 BB au turn, 21,8 BB à la river. Tu n'as investi qu'environ **35 BB**. Avec des mises **de la taille du pot** (6, 18, 54 BB), tu investis 78 BB. Pour jouer tout le tapis avec une très grosse main, vise gros tôt.",
      },
      {
        type: "example",
        title: "Taille selon le tableau",
        text: "Avec Q♠ Q♦ sur J♥ 9♥ 4♣, beaucoup de tirages existent (cœurs, 10-8, D-10). Mise **2/3 à 3/4 du pot** pour qu'ils paient cher. Sur un K♣ 7♦ 2♠ sec avec A-R, un tiers du pot suffit.",
        cards: "QsQd | Jh9h4c",
      },
      {
        type: "tip",
        text: "Dans une même situation, utilise la **même taille** avec tes mains fortes et tes bluffs. Si tu mises gros seulement avec tes monstres, même un joueur moyen finira par le remarquer.",
      },
      {
        type: "warning",
        text: "Aux petites limites, beaucoup de joueurs paient « pour voir » quelle que soit la taille. Contre eux, n'aie pas peur de miser **plus gros pour la valeur**.",
      },
    ],
    keyPoints: [
      "Exprime tes mises en pourcentage du pot.",
      "Plus la mise est grosse, plus ton bluff doit marcher souvent (50 % pour une mise du pot).",
      "Petite mise : valeur fine et tableaux secs. Grosse mise : tableaux coordonnés, grosses mains.",
      "Le pot grossit vite : pense aux tapis restants dès le flop.",
    ],
    quiz: [
      {
        question: "Pot de 0,40 €, tu mises 0,20 €. Quelle taille ?",
        choices: ["25 %", "50 %", "75 %", "100 %"],
        answer: 1,
        explanation: "0,20 ÷ 0,40 = la moitié du pot.",
      },
      {
        question: "Tu bluffes de la taille du pot. À quelle fréquence l'adversaire doit-il se coucher pour que ce soit rentable ?",
        choices: ["25 %", "33 %", "50 %", "66 %"],
        answer: 2,
        explanation: "Mise ÷ (pot + mise) = 1 ÷ 2 = 50 %.",
      },
      {
        question: "Tableau J♥ 9♥ 4♣, tu as une paire de dames. Quelle taille ?",
        choices: ["Un quart du pot", "2/3 à 3/4 du pot", "Pas de mise"],
        answer: 1,
        explanation: "Tableau coordonné : fais payer cher les nombreux tirages.",
      },
      {
        question: "Pourquoi utiliser la même taille avec tes bluffs et tes mains fortes ?",
        choices: ["Pour que l'adversaire ne devine pas ta main à ta mise", "Parce que c'est la règle", "Pour perdre moins"],
        answer: 0,
        explanation: "Une taille qui change selon ta force est une information gratuite pour l'adversaire.",
      },
    ],
  },
  {
    id: "postflop-check-raise",
    category: "postflop",
    level: 3,
    title: "Le check-raise : contre-attaquer hors de position",
    summary: "Checker puis relancer la mise adverse : une arme puissante pour la valeur et le semi-bluff.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Le **check-raise**, c'est checker, laisser l'adversaire miser, puis **relancer**. C'est l'arme principale du joueur hors de position, surtout en grosse blinde face à une mise de continuation.",
      },
      { type: "h", text: "Avec quelles mains ?" },
      {
        type: "list",
        items: [
          "**Valeur** : brelans, doubles paires, quintes. Tu gonfles le pot pendant que l'adversaire a encore des mains pour payer.",
          "**Semi-bluff** : gros tirages, surtout couleur + quinte, ou tirage couleur avec une carte haute. Ils ont de l'équité même quand ils sont payés.",
          "**Pas** avec les mains moyennes (top paire petit kicker, deuxième paire) : paie plutôt. Le check-raise ferait coucher les pires et payer les meilleures.",
        ],
      },
      {
        type: "p",
        text: "Taille : relance environ **3 fois la mise** adverse. Pot de 5,5 BB, le bouton mise 2 BB : check-raise à environ 6 à 7 BB. Sur un tableau très coordonné, tu peux relancer un peu plus gros.",
      },
      {
        type: "example",
        title: "Check-raise pour la valeur",
        text: "Tu défends ta grosse blinde avec 9♣ 9♦ contre le bouton. Flop 9♠ 6♥ 2♣ : brelan. Checke ; le bouton mise 2 BB ; relance à **6,5 BB**. Il pourra payer avec ses paires hautes et ses tirages comme 8-7.",
        cards: "9c9d | 9s6h2c",
      },
      {
        type: "example",
        title: "Check-raise en semi-bluff",
        text: "Grosse blinde avec 7♠ 6♠, flop 8♠ 5♦ 2♠ : tirage couleur + quinte par les deux bouts (4 ou 9), soit **15 outs**. Contre A-R, tu as environ **70 %** d'équité, et même contre un brelan de 8, environ 40 %. Le check-raise est parfait : il peut se coucher, et sinon tu as beaucoup de chances.",
        cards: "7s6s | 8s5d2s",
      },
      { type: "h", text: "Quand on te check-raise" },
      {
        type: "p",
        text: "Aux petites limites, un check-raise au flop montre souvent une main forte, et un check-raise au turn ou à la river **presque toujours**. Avec top paire, lâcher la main est souvent la bonne décision, même si ça fait mal.",
      },
      {
        type: "tip",
        text: "Pour que ton check-raise reste crédible, mélange valeur et semi-bluffs. Si tu ne le fais qu'avec des brelans, les joueurs attentifs se coucheront à chaque fois.",
      },
      {
        type: "warning",
        text: "Le check-raise « pour savoir où j'en suis » est une erreur : seules les mains meilleures continueront. Check-raise pour la valeur ou en semi-bluff, jamais « pour voir ».",
      },
    ],
    keyPoints: [
      "Le check-raise est l'arme du joueur hors de position face à une mise de continuation.",
      "Check-raise pour la valeur (brelans, doubles paires) et en semi-bluff (gros tirages).",
      "Taille : environ 3 fois la mise adverse.",
      "Aux petites limites, respecte un check-raise au turn ou à la river.",
    ],
    quiz: [
      {
        question: "Quelle main est un bon check-raise en semi-bluff sur 8♠ 5♦ 2♠ ?",
        choices: ["7♠ 6♠", "A♥ 3♦", "K♣ Q♦"],
        answer: 0,
        explanation: "7♠ 6♠ a 15 outs (couleur + quinte par les deux bouts) : beaucoup d'équité même s'il est payé.",
      },
      {
        question: "Le bouton mise 3 BB dans un pot de 6 BB. Quelle taille de check-raise ?",
        choices: ["3,5 BB", "Environ 9 BB", "50 BB"],
        answer: 1,
        explanation: "Environ 3 fois la mise : 3 × 3 = 9 BB.",
      },
      {
        question: "Pourquoi ne pas check-raise avec une deuxième paire ?",
        choices: [
          "Les mains plus faibles se coucheraient et les meilleures paieraient",
          "C'est trop agressif pour la grosse blinde",
          "On ne peut pas relancer hors de position",
        ],
        answer: 0,
        explanation: "Une main moyenne ne gagne rien à gonfler le pot : paie plutôt.",
      },
      {
        question: "Aux petites limites, un adversaire te check-raise à la river. Le plus souvent, il a…",
        choices: ["un bluff", "une main forte", "une main moyenne"],
        answer: 1,
        explanation: "Ce coup est rarement un bluff à ces limites : avec une main moyenne, couche-toi souvent.",
      },
    ],
  },
  {
    id: "postflop-riviere",
    category: "postflop",
    level: 3,
    title: "La river : valeur fine et bluff catcher",
    summary: "Plus de carte à venir : chaque décision devient une question de qui paie et qui bluffe.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "À la river, plus aucune carte ne peut changer les mains. Contre chaque main adverse, tu gagnes à 100 % ou tu perds à 100 %. Il n'y a plus de tirages : seulement des **mains faites** et des **bluffs ratés**.",
      },
      { type: "h", text: "Miser pour la valeur fine" },
      {
        type: "p",
        text: "Une **valeur fine**, c'est miser avec une main moyenne-forte qui reste meilleure que la plupart des mains qui **paient**. Règle : mise si, quand on te paie, tu gagnes **plus d'une fois sur deux**.",
      },
      {
        type: "example",
        title: "Valeur fine",
        text: "Tu as K♠ Q♦ sur K♦ 8♣ 5♥ 3♠ 2♦. Ton adversaire a payé au flop et au turn, puis checke la river. R-V, R-10, R-9, les 8 et des paires moyennes peuvent payer une mise de **moitié du pot**. Tu perds contre A-R, les doubles paires, les brelans et les quintes (A-4, 6-4), mais elles sont moins nombreuses. Mise, mais pas trop gros.",
        cards: "KsQd | Kd8c5h3s2d",
      },
      { type: "h", text: "Le bluff catcher" },
      {
        type: "p",
        text: "Un **bluff catcher** est une main qui ne bat **que des bluffs**. Face à une grosse mise, ce n'est plus une question de force, mais de fréquence : l'adversaire bluffe-t-il assez souvent ?",
      },
      {
        type: "steps",
        items: [
          "Calcule la cote : pot de 20 BB, l'adversaire mise 15 BB. Tu paies 15 BB pour un pot final de 50 BB.",
          "Équité nécessaire : 15 ÷ 50 = **30 %**.",
          "Ta main bat ses bluffs et perd contre ses mains de valeur : il doit bluffer **au moins 30 %** du temps pour que ton call soit rentable.",
          "Demande-toi honnêtement : ce joueur, dans cette situation, bluffe-t-il aussi souvent ?",
        ],
      },
      {
        type: "example",
        title: "Bluff catcher",
        text: "Tu as A♣ Q♦ (top paire, meilleur kicker) sur Q♥ J♥ 7♣ 4♠ 2♥. Le troisième cœur arrive à la river et ton adversaire mise gros. Tu bats R-10 ou 10-9 sans cœur, qui ont raté leur quinte, mais tu perds contre toutes les couleurs. C'est un bluff catcher : à toi de juger s'il bluffe assez.",
        cards: "AcQd | QhJh7c4s2h",
      },
      {
        type: "tip",
        text: "Aux petites limites en ligne, la plupart des joueurs **bluffent trop peu** sur les grosses mises de river, surtout quand un tirage arrive. Contre un inconnu, tu peux te coucher plus souvent que la cote ne le suggère… mais pas toujours, sinon tu deviens facile à exploiter.",
      },
      {
        type: "warning",
        text: "N'essaie pas de faire coucher une « station » avec un gros bluff à la river : elle paie avec n'importe quelle paire. Garde tes bluffs pour les joueurs qui savent se coucher.",
      },
    ],
    keyPoints: [
      "À la river, il n'y a plus de tirages : seulement des mains faites et des bluffs ratés.",
      "Valeur fine : mise si tu gagnes plus d'une fois sur deux quand on te paie.",
      "Un bluff catcher paie si l'adversaire bluffe au moins aussi souvent que la cote l'exige (30 % face à 3/4 du pot).",
      "Aux petites limites, les grosses mises de river sont plus souvent des vraies mains.",
    ],
    quiz: [
      {
        question: "Pot de 20 BB, ton adversaire mise 10 BB à la river. Quelle équité minimale te faut-il pour payer ?",
        choices: ["20 %", "25 %", "33 %", "50 %"],
        answer: 1,
        explanation: "10 ÷ (20 + 10 + 10) = 25 %.",
      },
      {
        question: "Qu'est-ce qu'un bluff catcher ?",
        choices: ["Une main qui ne bat que les bluffs", "La meilleure main possible", "Un tirage"],
        answer: 0,
        explanation: "Il perd contre toute la valeur adverse : seul le taux de bluff de l'adversaire décide.",
      },
      {
        question: "Quand miser pour la valeur fine à la river ?",
        choices: [
          "Quand, si on te paie, tu gagnes plus d'une fois sur deux",
          "Seulement avec la meilleure main possible",
          "Jamais aux petites limites",
        ],
        answer: 0,
        explanation: "Si les mains qui paient sont surtout moins bonnes que la tienne, la mise gagne de l'argent.",
      },
      {
        question: "Contre une station qui paie tout, à la river avec rien, tu…",
        choices: ["bluffes gros", "checkes et abandonnes le pot", "fais tapis"],
        answer: 1,
        explanation: "Elle ne se couche pas : ton bluff perdrait de l'argent.",
      },
    ],
  },
];
