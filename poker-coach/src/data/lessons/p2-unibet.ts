/**
 * Leçons « unibet » — propriétaire : agent C2.
 * Faits vérifiés fin 2026 (pages unibet.fr, règlement poker Unibet, service-public.fr, Joueurs Info Service).
 * Ce qui change souvent (rake, montants, promotions) reste volontairement général.
 */
import type { Lesson } from "../../core/types";

export const LESSONS_UNIBET: Lesson[] = [
  {
    id: "unibet-demarrer",
    category: "unibet",
    level: 1,
    title: "Bien démarrer sur Unibet Poker",
    summary: "Les formats proposés par Unibet Poker en France, comment choisir tes premières tables et les réglages à faire dès le début.",
    minutes: 7,
    blocks: [
      {
        type: "p",
        text: "**Unibet Poker** est une salle **agréée par l'ANJ** (Autorité nationale des jeux) : elle a le droit de proposer du poker en ligne en France. Elle a **son propre logiciel**, disponible aussi en application mobile. Il faut avoir **18 ans** et un compte vérifié pour jouer.",
      },
      { type: "h", text: "Les formats proposés" },
      {
        type: "table",
        head: ["Format", "Ce que c'est"],
        rows: [
          ["Cash game", "Texas Hold'em No Limit et Omaha Pot Limit, tables ouvertes à toute heure. Tu t'assois et tu repars quand tu veux"],
          ["Banzai", "Cash game de Texas Hold'em où chacun entre avec **10 grosses blindes** seulement, à 5 joueurs maximum"],
          ["Power Spin", "Sit & go rapide à **3 joueurs**, dont le prix est **tiré au sort** avant le début"],
          ["Tournois (MTT)", "À heure fixe : classiques, **PKO** (bounty progressif), tournois en deux jours (« Flight ») et freerolls"],
          ["Satellites", "Pour gagner une place dans des tournois en direct (circuits Unibet Open, Deepstack Open, Grand Prix)"],
        ],
      },
      {
        type: "p",
        text: "La salle prélève une **commission (rake)** sur les pots et les inscriptions ; elle dépend de la limite et du format. L'offre (formats, horaires, promotions) change souvent : vérifie toujours le **lobby** et la page poker du site.",
      },
      { type: "h", text: "Choisir tes premières tables" },
      {
        type: "steps",
        items: [
          "**Commence par les plus petites limites** proposées, même si ta bankroll permet plus.",
          "**Une seule table** au début : tu verras mieux ce que font tes adversaires.",
          "Privilégie le **cash game Texas Hold'em No Limit** et les **tournois à petit prix** : ce sont les formats que tu travailles dans cette app.",
          "Garde **Power Spin** et **Banzai** pour plus tard, ou en petite quantité : ils sont rapides et très aléatoires.",
        ],
      },
      {
        type: "tip",
        text: "Les tables **Banzai** se jouent avec 10 BB : c'est le terrain du **tapis ou passe**. Si tu veux t'y essayer, étudie d'abord l'outil **Tapis ou passe** de l'app, hors des tables.",
      },
      { type: "h", text: "Les réglages à faire dès le début" },
      {
        type: "list",
        items: [
          "**Tes limites de jeu** (dépôt et mise) : elles sont obligatoires. Règle-les sur ton vrai budget (voir la leçon sur le jeu responsable).",
          "**Ton pseudo de table et ton avatar** : Unibet permet d'en changer. Choisis un pseudo neutre, sans information personnelle.",
          "**L'affichage** : si le logiciel le propose, affiche les montants en grosses blindes, c'est plus simple pour suivre ton tapis.",
          "**Les sons et notifications** : garde ceux qui t'avertissent que c'est à toi de jouer, coupe le reste.",
        ],
      },
      { type: "h", text: "Fidélité et promotions" },
      {
        type: "p",
        text: "Unibet récompense le jeu en argent réel avec un **programme de fidélité** (des points à échanger contre des tickets ou des bonus), des **missions** et des **challenges** (classements). Les tickets ne se convertissent pas en euros et ont une date limite. Les conditions changent souvent : lis-les sur le site avant d'en tenir compte.",
      },
      {
        type: "warning",
        text: "Ne joue jamais plus, ni plus haut, **pour une promotion**. Un bonus ne compense pas une limite trop élevée pour ta bankroll.",
      },
    ],
    keyPoints: [
      "Unibet Poker est **agréé par l'ANJ** et a son propre logiciel.",
      "Commence aux **plus petites limites**, sur **une seule table**.",
      "Banzai (10 BB) et Power Spin sont **rapides et très aléatoires**.",
      "Règle tes **limites de jeu** dès l'inscription.",
      "Rake, formats et promotions changent : **vérifie sur le site**.",
    ],
    quiz: [
      {
        question: "Sur une table Banzai, avec combien de grosses blindes entres-tu ?",
        choices: ["10", "50", "100", "200"],
        answer: 0,
        explanation: "En Banzai, chacun s'assoit avec 10 grosses blindes : on joue surtout tapis ou passe.",
      },
      {
        question: "Qu'est-ce qu'un Power Spin ?",
        choices: [
          "Un cash game à 9 joueurs",
          "Un sit & go rapide à 3 joueurs avec un prix tiré au sort",
          "Un tournoi en direct",
          "Un programme de fidélité",
        ],
        answer: 1,
        explanation: "Trois joueurs, des blindes rapides et un prix tiré au sort : amusant, mais très aléatoire.",
      },
      {
        question: "Pour tes premières sessions, quel choix est le plus sage ?",
        choices: [
          "Plusieurs tables à la limite la plus haute possible",
          "Une seule table aux plus petites limites",
          "Uniquement des Power Spin",
          "Jouer coûte que coûte pour finir une mission",
        ],
        answer: 1,
        explanation: "Une table et une petite limite : tu observes mieux, tu risques peu, et tu apprends plus vite.",
      },
    ],
  },
  {
    id: "unibet-regles",
    category: "unibet",
    level: 1,
    title: "Sur Unibet : ce qui est autorisé et interdit",
    summary: "Pas d'aide pendant le jeu, pas de robot, un seul compte, pas de collusion : les règles à connaître pour garder ton compte et tes gains.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Le règlement poker d'Unibet est clair sur plusieurs points. Les enfreindre peut te coûter **ton compte et tes gains**. Voici l'essentiel, en mots simples.",
      },
      { type: "h", text: "Ce qui est interdit" },
      {
        type: "list",
        items: [
          "**Les logiciels d'aide à la décision pendant une partie** : tout outil qui te conseille, décide à ta place ou calcule la meilleure action pendant que tu joues.",
          "**Les robots** (programmes qui jouent à ta place) et les **machines virtuelles**.",
          "**Les trackers et HUD** (logiciels qui enregistrent les mains et affichent des statistiques sur les joueurs) : Unibet ne les autorise pas.",
          "**Plusieurs comptes** : une personne, un seul compte. Et ce compte n'est utilisé que par toi.",
          "**La collusion** : s'entendre avec d'autres joueurs de la table, par exemple en partageant des infos sur vos cartes ou sur la façon de jouer.",
        ],
      },
      { type: "h", text: "Ce qui est autorisé" },
      {
        type: "list",
        items: [
          "**Étudier hors des tables** : leçons, livres, vidéos, et cette app.",
          "**Revoir tes coups après la session** et les analyser avec la calculatrice de l'app.",
          "**Prendre des notes** sur ce que tu as observé toi-même.",
          "**Parler stratégie** avec d'autres joueurs, en dehors de toute partie en cours.",
        ],
      },
      {
        type: "warning",
        text: "**Poker Coach compris** : n'ouvre jamais l'app pendant une main pour savoir quoi faire. Utilisée pendant une partie, elle deviendrait une aide à la décision interdite. L'app sert à t'entraîner **avant et après** tes sessions.",
      },
      { type: "h", text: "Les situations piégeuses" },
      {
        type: "list",
        items: [
          "Un ami est à ta table : **joue normalement** contre lui, ou change de table. Vous ménager ou échanger des infos peut être vu comme de la collusion.",
          "Quelqu'un te propose de jouer sur ton compte, ou de te prêter le sien : **refuse**.",
          "Quelqu'un veut te conseiller pendant une main (à côté de toi, par message ou au téléphone) : **refuse**, tu joues seul ton compte.",
        ],
      },
      { type: "h", text: "Ce que tu risques" },
      {
        type: "p",
        text: "Unibet peut détecter les logiciels qui tournent sur ton appareil. En cas de triche avérée ou de soupçon sérieux, le règlement prévoit notamment : **exclusion des tables**, arrêt des parties en cours, **refus de payer les gains**, **blocage ou fermeture du compte**. En cas de comptes multiples, **tous les comptes sont fermés**. Les gains liés à une collusion peuvent être retenus, puis reversés aux joueurs lésés.",
      },
      {
        type: "tip",
        text: "Un doute sur un outil ou une situation ? **Pose la question au service client d'Unibet avant.** Et si tu soupçonnes de la triche à ta table, signale-la-leur.",
      },
    ],
    keyPoints: [
      "Aucune aide à la décision pendant une partie, **Poker Coach compris**.",
      "Pas de robot, pas de tracker, pas de HUD.",
      "**Un seul compte**, utilisé seulement par toi.",
      "Pas de collusion : pas d'échange d'infos, pas de jeu arrangé entre amis.",
      "Sanctions possibles : gains refusés, compte bloqué ou fermé.",
    ],
    quiz: [
      {
        question: "Pendant une main sur Unibet, tu ouvres Poker Coach pour calculer ton équité. Est-ce autorisé ?",
        choices: [
          "Oui, ce n'est qu'une calculatrice",
          "Non, c'est une aide à la décision pendant la partie",
          "Oui, en tournoi seulement",
          "Oui, si c'est sur un autre appareil",
        ],
        answer: 1,
        explanation: "Tout outil qui t'aide à décider pendant une partie est interdit, même sur un autre appareil. Fais tes calculs après la session.",
      },
      {
        question: "Un ami est assis à ta table. Que fais-tu ?",
        choices: [
          "On se montre nos cartes par message",
          "On évite de miser l'un contre l'autre",
          "Je joue normalement contre lui, ou je change de table",
          "Je lui prête mon compte",
        ],
        answer: 2,
        explanation: "S'échanger des infos ou se ménager peut être vu comme de la collusion. Joue normalement, ou change de table.",
      },
      {
        question: "Que se passe-t-il si tu ouvres plusieurs comptes ?",
        choices: ["Rien", "Unibet ferme tous tes comptes", "Tu reçois un bonus", "Seul le plus récent est fermé"],
        answer: 1,
        explanation: "Le règlement prévoit la fermeture de l'ensemble des comptes d'un joueur qui en a plusieurs.",
      },
      {
        question: "Laquelle de ces pratiques est autorisée ?",
        choices: [
          "Un HUD qui affiche les statistiques des joueurs",
          "Un robot qui joue la nuit",
          "Revoir tes mains après la session avec l'app",
          "Jouer sur le compte d'un ami",
        ],
        answer: 2,
        explanation: "Étudier après la session est autorisé et recommandé. Les trois autres pratiques sont interdites.",
      },
    ],
  },
  {
    id: "unibet-recreatifs",
    category: "unibet",
    level: 2,
    title: "Stratégie contre les joueurs récréatifs",
    summary: "Contre les joueurs occasionnels, gagne plus avec tes bonnes mains, bluffe moins et isole ceux qui limpent.",
    minutes: 7,
    blocks: [
      {
        type: "p",
        text: "Unibet dit avoir pensé sa salle pour les **joueurs occasionnels** : pas de HUD, des pseudos que l'on peut changer. On peut donc s'attendre à croiser **beaucoup de joueurs récréatifs**, surtout aux petites limites. Mais chaque table est différente : observe avant de conclure.",
      },
      { type: "h", text: "Le portrait du joueur récréatif" },
      {
        type: "list",
        items: [
          "Il joue **trop de mains** et entre souvent en payant juste la grosse blinde (**limp**).",
          "Il **paie trop** : il veut voir s'il a gagné.",
          "Souvent, il **bluffe rarement gros**, mais mise fort avec ses grosses mains.",
          "Il réagit à ses émotions : après un gros pot perdu, il peut partir en tilt.",
        ],
      },
      { type: "h", text: "Les 4 ajustements qui comptent" },
      {
        type: "steps",
        items: [
          "**Mise pour la valeur, et plus gros.** Avec une bonne main, mise sur les trois tours. Contre un joueur qui paie trop, une mise des trois quarts du pot rapporte plus qu'une petite mise.",
          "**Bluffe moins.** Un bluff ne marche que si l'adversaire passe. Garde tes bluffs pour les joueurs capables de passer.",
          "**Isole les limpers.** Quand un joueur limpe devant toi, relance avec tes bonnes mains, à environ **4 BB + 1 BB par limper** (un peu plus hors position). Tu joues alors le coup seul contre lui, souvent en position.",
          "**Crois les grosses mises et les relances.** Quand un joueur passif se réveille au tournant ou à la rivière, il a très souvent une grosse main. Passe tes mains moyennes.",
        ],
      },
      {
        type: "example",
        title: "Isoler un limper",
        text: "Un joueur récréatif limpe. Tu es au bouton avec **as-valet dépareillé**. Relance à environ **5 BB** (4 BB + 1 BB pour le limper). Tu as souvent la meilleure main, tu joues en position, et il paiera souvent avec plus faible.",
        cards: "AdJc",
      },
      {
        type: "example",
        title: "La valeur fine",
        text: "Tu as **as-dix** sur un tableau A-7-3-5-V : une paire d'as. Un joueur récréatif a payé au flop et au tournant. À la rivière, **mise environ deux tiers du pot** : il paie souvent avec un as plus faible ou une paire de 7.",
        cards: "AhTc | Ad7s3c5hJd",
      },
      {
        type: "table",
        head: ["Situation", "Contre un bon joueur", "Contre un récréatif"],
        rows: [
          ["Tu as une bonne main", "Mises normales", "Mises plus grosses, sur plus de tours"],
          ["Tu as raté le flop", "Mise de continuation fréquente", "Mise moins souvent, surtout à plusieurs"],
          ["Il limpe devant toi", "Rare", "Relance tes bonnes mains pour l'isoler"],
          ["Il relance fort à la rivière", "Peut être un bluff", "Presque toujours une grosse main"],
        ],
      },
      {
        type: "tip",
        text: "Reste **poli** dans le chat. Un joueur qui passe un bon moment reste à la table. Critiquer son jeu le fait partir… ou le fait mieux jouer.",
      },
      {
        type: "warning",
        text: "« Récréatif » ne veut pas dire « perdant à chaque coup ». Sur une soirée, un joueur qui paie tout peut te prendre beaucoup de jetons. Ces ajustements paient **sur la durée**, pas à chaque main.",
      },
    ],
    keyPoints: [
      "Contre un récréatif : **plus de mises pour la valeur**, et plus grosses.",
      "**Moins de bluffs** : il veut voir tes cartes.",
      "**Isole les limpers** : environ 4 BB + 1 BB par limper.",
      "Une grosse mise ou une relance d'un joueur passif, c'est le plus souvent une **main forte**.",
      "Observe chaque table : tous les joueurs ne sont pas récréatifs.",
    ],
    quiz: [
      {
        question: "Un joueur récréatif limpe, tu es au bouton avec as-valet. Que fais-tu ?",
        choices: ["Je limpe aussi", "Je relance à environ 5 BB pour l'isoler", "Je passe", "Je fais tapis"],
        answer: 1,
        explanation: "4 BB + 1 BB pour le limper : tu joues seul contre lui, en position, avec souvent la meilleure main.",
      },
      {
        question: "Contre un joueur qui paie presque tout, quel coup rapporte le moins ?",
        choices: ["La mise pour la valeur", "Le bluff", "La relance avec une grosse main", "La mise sur trois tours avec une bonne main"],
        answer: 1,
        explanation: "Un bluff a besoin que l'adversaire passe. Contre quelqu'un qui paie tout, il perd de l'argent.",
      },
      {
        question: "Un joueur passif, qui a seulement suivi jusqu'ici, relance fort à la rivière. Tu as une paire moyenne. Que fais-tu le plus souvent ?",
        choices: ["Je paie, il bluffe", "Je passe", "Je relance", "Je fais tapis"],
        answer: 1,
        explanation: "Chez un joueur passif, une relance à la rivière signale presque toujours une très grosse main.",
      },
    ],
  },
  {
    id: "unibet-jeu-responsable",
    category: "unibet",
    level: 1,
    title: "Utiliser les outils de jeu responsable",
    summary: "Limites de dépôt et de mise, auto-exclusion, interdiction de jeux, aide gratuite : les outils pour que le poker reste un loisir.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "En France, les sites agréés par l'ANJ doivent te proposer des **outils de protection**. Sur Unibet, certains sont **obligatoires** dès l'inscription. Bien réglés, ils te protègent les jours où tu es moins lucide.",
      },
      { type: "h", text: "Les limites de jeu" },
      {
        type: "table",
        head: ["Outil", "Ce qu'il fait", "Bon à savoir"],
        rows: [
          ["Limite de dépôt", "Plafonne ce que tu peux verser sur ton compte sur 7 jours glissants", "Obligatoire avant ton premier dépôt"],
          ["Limite de mise", "Plafonne ce que tu peux miser sur 7 jours", "À régler, elle aussi, sur ton budget"],
          ["Modifier une limite", "La baisser est immédiat", "L'augmenter prend **48 heures** : le temps de réfléchir à froid"],
        ],
      },
      { type: "h", text: "Faire une pause : l'auto-exclusion" },
      {
        type: "p",
        text: "Tu peux t'**exclure temporairement**, de **1 jour à 12 mois**. Pendant ce temps, tu peux encore te connecter, mais tu ne peux **ni miser ni déposer**, sur tous les jeux d'Unibet. Une fois lancée, la date de fin **ne peut pas être modifiée**.",
      },
      { type: "h", text: "L'interdiction volontaire de jeux (ANJ)" },
      {
        type: "p",
        text: "Pour une coupure plus forte, tu peux demander à l'ANJ une **interdiction volontaire de jeux**. Elle dure **au moins 3 ans**, se renouvelle automatiquement si tu ne demandes pas sa levée, et s'applique à **tous les sites de jeux agréés** en France ainsi qu'aux casinos et clubs de jeux. La demande se fait en ligne, sur le site de l'ANJ.",
      },
      { type: "h", text: "Les signes qui doivent t'alerter" },
      {
        type: "list",
        items: [
          "Tu joues **plus longtemps** ou **plus cher** que prévu.",
          "Tu **redéposes** pour te refaire.",
          "Tu **caches** tes dépenses à tes proches, ou tu empruntes pour jouer.",
          "Tu es irritable quand tu ne peux pas jouer, ou tu penses au poker tout le temps.",
        ],
      },
      {
        type: "warning",
        text: "Si tu te reconnais, parles-en sans attendre : **Joueurs Info Service, 09 74 75 13 13**, 7 jours sur 7 de 8 h à 2 h. L'appel est **anonyme et non surtaxé**. Les jeux d'argent sont interdits aux moins de 18 ans.",
      },
      {
        type: "steps",
        items: [
          "Calcule ton budget poker de la semaine.",
          "Règle ta limite de dépôt et ta limite de mise sur ce montant.",
          "Enregistre le numéro de Joueurs Info Service dans ton téléphone.",
        ],
      },
      {
        type: "tip",
        text: "Règle tes limites **un jour calme**, jamais juste après une session. Et vérifie de temps en temps dans ton espace client (rubrique jeu responsable) qu'elles correspondent toujours à ton budget : les menus et les règles peuvent évoluer.",
      },
    ],
    keyPoints: [
      "Limite de dépôt **obligatoire** avant le premier dépôt, sur 7 jours.",
      "Baisser une limite : immédiat. L'augmenter : **48 heures**.",
      "Auto-exclusion de **1 jour à 12 mois** ; interdiction ANJ : **3 ans minimum**.",
      "Aide anonyme et gratuite : **Joueurs Info Service, 09 74 75 13 13**.",
    ],
    quiz: [
      {
        question: "Tu augmentes ta limite de dépôt sur Unibet. Quand la hausse s'applique-t-elle ?",
        choices: ["Immédiatement", "Après 48 heures", "Après un mois", "Jamais"],
        answer: 1,
        explanation: "Une hausse attend 48 heures, une baisse est immédiate. Le délai protège des décisions prises à chaud.",
      },
      {
        question: "Pendant une auto-exclusion temporaire, que peux-tu faire ?",
        choices: [
          "Miser, mais pas déposer",
          "Te connecter, mais ni miser ni déposer",
          "Jouer seulement au poker",
          "Raccourcir l'exclusion quand tu veux",
        ],
        answer: 1,
        explanation: "Ton compte reste accessible, mais aucune mise ni aucun dépôt n'est possible jusqu'à la date de fin, qui ne peut pas être modifiée.",
      },
      {
        question: "Combien de temps dure au minimum l'interdiction volontaire de jeux de l'ANJ ?",
        choices: ["1 semaine", "6 mois", "3 ans", "10 ans"],
        answer: 2,
        explanation: "Elle dure au moins 3 ans et se renouvelle automatiquement si tu ne demandes pas sa levée.",
      },
      {
        question: "Quel numéro appeler pour parler de ton jeu, de façon anonyme ?",
        choices: ["Le 15", "Joueurs Info Service : 09 74 75 13 13", "Uniquement le service client d'Unibet", "Le 17"],
        answer: 1,
        explanation: "Joueurs Info Service répond 7 jours sur 7, de 8 h à 2 h. L'appel est anonyme et non surtaxé.",
      },
    ],
  },
];
