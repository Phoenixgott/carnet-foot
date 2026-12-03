/** Leçons « mental » — propriétaire : agent C2. */
import type { Lesson } from "../../core/types";

export const LESSONS_MENTAL: Lesson[] = [
  {
    id: "mental-tilt",
    category: "mental",
    level: 1,
    title: "Le tilt : le reconnaître et l'arrêter",
    summary: "Le tilt, c'est quand tes émotions décident à ta place : apprends à le repérer tôt et à t'arrêter.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Le **tilt**, c'est jouer moins bien à cause de tes émotions. Tout le monde y passe, même les professionnels. La différence : eux le repèrent vite et s'arrêtent.",
      },
      { type: "h", text: "Les principaux types de tilt" },
      {
        type: "table",
        head: ["Type", "D'où il vient", "Ce que tu fais"],
        rows: [
          ["Tilt d'injustice", "Un « bad beat » : tu perds alors que tu étais loin devant", "Tu joues pour « récupérer ce qu'on t'a volé »"],
          ["Tilt de revanche", "Un joueur t'a bluffé ou nargué", "Tu cherches à le battre à tout prix"],
          ["Tilt de perte", "Tu es en négatif sur la session", "Tu forces le jeu ou tu montes de limite pour te refaire"],
          ["Tilt de gain", "Tu gagnes beaucoup", "Tu te crois invincible et tu joues trop de mains"],
          ["Tilt de fatigue ou d'ennui", "Longue session, pas de cartes", "Tu joues des mains juste pour t'occuper"],
        ],
      },
      { type: "h", text: "Les signes d'alerte" },
      {
        type: "list",
        items: [
          "Tu joues **plus de mains** que d'habitude.",
          "Tu paies « pour voir » alors que tu sais que tu es derrière.",
          "Tu veux **monter de limite** ou **recaver** tout de suite.",
          "Ton cœur bat vite, tu serres la mâchoire, tu tapes sur la table ou tu insultes l'écran.",
          "Tu penses à ce que tu as perdu plutôt qu'au coup en cours.",
        ],
      },
      {
        type: "example",
        title: "Le bad beat classique",
        text: "Tu as **une paire d'as**, ton adversaire **une paire de rois**, tout part à tapis avant le flop. Tu gagnes environ **82 %** du temps. Un roi tombe au flop : tu perds. Tu as pourtant pris **la bonne décision** : ce coup se perd environ 1 fois sur 5. Il n'y a rien à « récupérer ».",
        cards: "AsAh | Kd9c4h",
      },
      { type: "h", text: "Que faire ?" },
      {
        type: "steps",
        items: [
          "**Fixe une règle avant de jouer** : par exemple, j'arrête après 3 caves perdues ou au premier signe de tilt.",
          "**Au premier signe, fais une pause** de 10 minutes loin de l'écran : marche, bois de l'eau, respire lentement.",
          "**Si ça ne passe pas, arrête la session.** Les tables seront encore là demain.",
          "**Après coup, écris** le coup qui t'a fait partir en tilt et analyse-le à froid avec la calculatrice de l'app.",
        ],
      },
      {
        type: "tip",
        text: "Une phrase à te répéter : « **Je contrôle mes décisions, pas les cartes.** » Ton objectif de session est de bien jouer, pas de gagner ce soir.",
      },
      {
        type: "warning",
        text: "Si tu rejoues souvent pour te refaire, ou si tu dépenses plus que prévu, ce n'est plus seulement du tilt. Parles-en : **Joueurs Info Service, 09 74 75 13 13** (appel anonyme et non surtaxé).",
      },
    ],
    keyPoints: [
      "Le tilt, c'est laisser tes **émotions décider** à ta place.",
      "Connais tes signes : plus de mains jouées, envie de te refaire, envie de monter de limite.",
      "Fixe une **règle d'arrêt** avant de commencer.",
      "Au premier signe : **pause**. Si ça ne passe pas : **stop**.",
    ],
    quiz: [
      {
        question: "Tu viens de perdre deux gros coups et tu as envie de monter de limite pour te refaire. De quoi s'agit-il ?",
        choices: ["D'une bonne stratégie", "D'un tilt de perte", "D'une gestion de bankroll prudente", "D'un tilt de gain"],
        answer: 1,
        explanation: "Vouloir se refaire vite, surtout en montant de limite, est le signe typique du tilt de perte.",
      },
      {
        question: "Quelle est la meilleure réaction au premier signe de tilt ?",
        choices: [
          "Jouer plus vite pour se changer les idées",
          "Faire une pause loin de l'écran, et arrêter si ça ne passe pas",
          "Recaver tout de suite",
          "Se défouler dans le chat",
        ],
        answer: 1,
        explanation: "Une pause coupe la spirale. Si l'émotion reste, la meilleure décision de la soirée est d'arrêter.",
      },
      {
        question: "Tu as perdu avec une paire d'as contre une paire de rois, à tapis avant le flop. As-tu mal joué ?",
        choices: [
          "Oui, il fallait passer",
          "Non, c'était la bonne décision : ce coup se perd environ 1 fois sur 5",
          "Oui, il fallait miser moins",
          "On ne peut pas savoir",
        ],
        answer: 1,
        explanation: "Tu étais favori à environ 82 %. Perdre ce coup fait partie du jeu, la décision était excellente.",
      },
    ],
  },
  {
    id: "mental-variance",
    category: "mental",
    level: 2,
    title: "La variance : les mauvaises séries sont normales",
    summary: "Le hasard fait varier tes résultats bien plus que tu ne le crois : des chiffres concrets pour garder la tête froide.",
    minutes: 7,
    blocks: [
      {
        type: "p",
        text: "La **variance**, c'est l'écart entre tes résultats réels et ce que « méritent » tes décisions. Sur une soirée, une semaine, et même un mois, elle peut être énorme.",
      },
      { type: "h", text: "Quelques chiffres sur un coup" },
      {
        type: "table",
        head: ["Situation", "Chance de gagner", "Ce que ça veut dire"],
        rows: [
          ["Paire d'as contre paire de rois, tapis avant le flop", "Environ 82 %", "Tu perds environ 1 fois sur 5"],
          ["As-roi contre paire de dames, tapis avant le flop", "Environ 43 à 46 %", "Presque un pile ou face"],
          ["Tirage couleur au flop, tapis", "Environ 35 % de toucher d'ici la rivière", "Tu rates environ 2 fois sur 3"],
          ["10 tapis d'affilée à 80 %", "Environ 11 % de tous les gagner", "Perdre au moins un tapis est presque sûr"],
        ],
      },
      { type: "h", text: "Sur des milliers de mains" },
      {
        type: "p",
        text: "Prenons un modèle simple : un joueur **gagnant** de cash game, qui gagne en moyenne 5 BB pour 100 mains, avec un écart-type typique de 100 BB pour 100 mains. Voici sa chance d'être **perdant** sur la période, alors qu'il joue bien :",
      },
      {
        type: "table",
        head: ["Mains jouées", "Gain moyen attendu", "Chance d'être perdant malgré tout"],
        rows: [
          ["1 000", "+0,5 cave", "Environ 44 %"],
          ["10 000", "+5 caves", "Environ 31 %"],
          ["100 000", "+50 caves", "Environ 6 %"],
        ],
      },
      {
        type: "p",
        text: "Autrement dit : **10 000 mains ne suffisent pas** pour savoir si tu es gagnant. Et des séries de **10 à 20 caves perdues** arrivent aussi à de bons joueurs.",
      },
      { type: "h", text: "En tournoi, c'est encore plus fort" },
      {
        type: "p",
        text: "En tournoi multi-tables, même un bon joueur n'entre dans les places payées qu'environ une fois sur cinq ou six, et gagne très rarement. Enchaîner **des dizaines de tournois sans gros résultat** est normal.",
      },
      {
        type: "tip",
        text: "Juge-toi sur tes **décisions** (voir la leçon « Penser en décisions »), pas sur ton solde du jour. Note tes sessions dans l'onglet **Bankroll** de l'app pour voir la tendance sur la durée.",
      },
      {
        type: "warning",
        text: "La variance n'explique pas tout. Si tu perds sur une très longue période, revois ton jeu ou descends de limite. Et n'oublie pas le **rake** (la commission de la salle) : à cause de lui, un joueur juste « moyen » perd de l'argent sur la durée.",
      },
    ],
    keyPoints: [
      "Paire d'as contre paire de rois : tu perds quand même environ **1 fois sur 5**.",
      "Sur 10 000 mains, un joueur gagnant peut encore être **perdant** (environ 1 chance sur 3 dans notre modèle).",
      "Des séries de **10 à 20 caves** perdues arrivent aux bons joueurs.",
      "Juge tes **décisions**, pas tes résultats d'une soirée.",
    ],
    quiz: [
      {
        question: "Tu gagnes un tapis à 80 %. Sur 10 tapis de ce genre, quelle est environ ta chance de tous les gagner ?",
        choices: ["80 %", "50 %", "11 %", "1 %"],
        answer: 2,
        explanation: "0,8 multiplié 10 fois par lui-même ≈ 0,11, soit environ 11 %. Perdre au moins une fois est donc très probable.",
      },
      {
        question: "Un joueur a joué 10 000 mains et il est perdant. Que peux-tu en conclure ?",
        choices: [
          "Qu'il joue forcément mal",
          "Pas grand-chose : 10 000 mains, c'est trop peu pour juger",
          "Qu'il doit monter de limite",
          "Que le site est truqué",
        ],
        answer: 1,
        explanation: "Même un joueur gagnant a environ 1 chance sur 3 d'être perdant sur 10 000 mains. Il faut regarder la qualité des décisions.",
      },
      {
        question: "Pourquoi un joueur « moyen » perd-il de l'argent sur la durée ?",
        choices: [
          "À cause des bad beats",
          "À cause du rake, la commission prélevée par la salle",
          "Parce que les cartes sont truquées",
          "Il ne perd pas d'argent",
        ],
        answer: 1,
        explanation: "La salle prélève une commission sur les pots et les inscriptions. Pour gagner, il faut jouer mieux que la moyenne.",
      },
    ],
  },
  {
    id: "mental-routine",
    category: "mental",
    level: 1,
    title: "Ta routine avant, pendant et après une session",
    summary: "Une routine simple te met dans de bonnes conditions, t'évite le tilt et te fait progresser après chaque session.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Les bons joueurs ne se contentent pas de s'asseoir et de cliquer. Ils ont une **routine**. Elle prend 10 minutes et change beaucoup de choses.",
      },
      { type: "h", text: "Avant la session" },
      {
        type: "steps",
        items: [
          "**Vérifie ton état** : fatigué, énervé, après un verre d'alcool ? Ce n'est pas le bon jour.",
          "**Fixe une durée** (par exemple 1 h 30) et une **limite de perte** (par exemple 3 caves).",
          "**Choisis un objectif de jeu**, pas d'argent : « je relance plus au bouton », « je ne paie pas les grosses mises des joueurs passifs ».",
          "**Révise un point** : une leçon ou un exercice de l'app, 10 minutes.",
          "**Coupe les distractions** : notifications, télévision, discussions.",
        ],
      },
      { type: "h", text: "Pendant la session" },
      {
        type: "list",
        items: [
          "Une **pause de 5 minutes** environ toutes les heures.",
          "Bois de l'eau, tiens-toi droit, respire.",
          "**Note en deux mots** les coups difficiles pour les revoir plus tard.",
          "Au premier signe de tilt : pause. Limite de perte ou durée atteinte : **stop**, même si tu « sens » que ça va tourner.",
        ],
      },
      {
        type: "warning",
        text: "Pendant une partie en argent réel, **n'utilise pas Poker Coach** ni aucun autre outil pour décider d'un coup en cours. Le règlement d'Unibet interdit toute aide à la décision pendant une partie, et c'est de la triche envers les autres joueurs. L'app sert **avant et après**, jamais pendant.",
      },
      { type: "h", text: "Après la session" },
      {
        type: "steps",
        items: [
          "**Note ta session** dans l'onglet Bankroll : durée, limite, résultat.",
          "**Revois 2 ou 3 coups notés** avec la calculatrice d'équité de l'app.",
          "**Écris une leçon apprise** et un point à travailler.",
          "**Ne rejoue pas tout de suite** pour te refaire.",
        ],
      },
      {
        type: "tip",
        text: "Un bon objectif de session se juge par **oui ou non** à la fin, quel que soit ton résultat : « Ai-je respecté ma limite de perte ? Ai-je relancé plus souvent au bouton ? »",
      },
    ],
    keyPoints: [
      "Avant : vérifie ton état, fixe une **durée** et une **limite de perte**.",
      "Pendant : des pauses, des notes, et **stop** quand la limite est atteinte.",
      "Après : note la session et **revois 2 ou 3 coups**.",
      "L'app sert à étudier **avant et après**, jamais pendant une partie.",
    ],
    quiz: [
      {
        question: "Quel est un bon objectif de session ?",
        choices: ["Gagner 50 €", "Relancer plus souvent au bouton", "Jouer jusqu'à me refaire", "Doubler ma bankroll"],
        answer: 1,
        explanation: "Un objectif de jeu dépend de toi seul. Un objectif d'argent dépend aussi des cartes.",
      },
      {
        question: "Peux-tu ouvrir Poker Coach pendant une main en argent réel pour savoir quoi faire ?",
        choices: [
          "Oui, si c'est rapide",
          "Oui, en tournoi seulement",
          "Non : c'est une aide à la décision pendant la partie, interdite",
          "Oui, si l'adversaire est d'accord",
        ],
        answer: 2,
        explanation: "Toute aide à la décision pendant une partie est interdite. L'app s'utilise avant et après tes sessions.",
      },
      {
        question: "Tu as atteint ta limite de perte, mais tu sens que la chance va tourner. Que fais-tu ?",
        choices: ["Je continue encore une heure", "Je recave une dernière fois", "J'arrête, comme prévu", "Je monte de limite"],
        answer: 2,
        explanation: "La limite fixée à froid est plus fiable que ton intuition à chaud. Tu respectes ta règle.",
      },
    ],
  },
  {
    id: "mental-decisions",
    category: "mental",
    level: 2,
    title: "Penser en décisions, pas en résultats",
    summary: "Une bonne décision peut perdre et une mauvaise peut gagner : juge tes coups sur leur qualité, pas sur leur issue.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "Au poker, tu ne contrôles pas les cartes. Tu contrôles seulement **tes décisions**. Pourtant, on a tous tendance à juger un coup sur son résultat : « j'ai perdu, donc j'ai mal joué ». C'est un piège.",
      },
      {
        type: "table",
        head: ["Décision", "Bon résultat", "Mauvais résultat"],
        rows: [
          ["Bonne", "Mérité : continue", "Malchance : ne change rien"],
          ["Mauvaise", "Chance : danger, tu risques de recommencer", "Logique : corrige ton jeu"],
        ],
      },
      {
        type: "example",
        title: "Un bon appel qui perd",
        text: "Le pot fait 100 €. Ton adversaire fait tapis pour 50 € de plus. Tu as un **tirage couleur** : environ 35 % de chances de gagner d'ici la rivière. Pour payer, il te faut 50 ÷ 200 = **25 %**. Tu paies, la couleur ne vient pas, tu perds. C'était pourtant un **bon appel** : en moyenne, il te rapporte environ **+20 €** (0,35 × 200 − 50).",
        cards: "9h8h | Kh7h2c",
      },
      {
        type: "p",
        text: "À l'inverse, payer un tapis avec une main presque sans espoir et toucher un miracle à la rivière reste une **mauvaise décision**. Si tu la répètes, elle te coûtera cher.",
      },
      { type: "h", text: "Comment juger un coup" },
      {
        type: "steps",
        items: [
          "**Qu'est-ce que je savais** au moment de décider : les tapis, l'adversaire, ses mises ?",
          "**Quelles mains pouvait-il avoir ?** Fais une liste réaliste.",
          "**Quelle était mon équité** contre ces mains ? Vérifie avec la calculatrice de l'app.",
          "**Le prix était-il bon ?** Compare avec les cotes du pot.",
          "Ensuite, oublie le résultat : il ne change pas la qualité de la décision.",
        ],
      },
      {
        type: "tip",
        text: "Quand tu racontes un coup à quelqu'un, **ne dis pas la fin**. Demande-lui ce qu'il aurait fait. Tu jugeras la décision sans être influencé par le résultat.",
      },
      {
        type: "warning",
        text: "Penser en décisions ne veut pas dire tout mettre sur le dos de la malchance. Si tes résultats sont mauvais sur une longue période, cherche d'abord **tes erreurs**.",
      },
    ],
    keyPoints: [
      "Tu contrôles tes **décisions**, pas les cartes.",
      "Une bonne décision peut perdre ; une mauvaise peut gagner.",
      "Juge un coup avec ce que tu savais **au moment de décider**.",
      "Raconte tes coups **sans dire la fin** pour les juger honnêtement.",
    ],
    quiz: [
      {
        question: "Tu paies un tapis avec 35 % de chances de gagner alors qu'il t'en fallait 25 %, et tu perds. Était-ce une bonne décision ?",
        choices: ["Non, j'ai perdu", "Oui, l'appel est rentable en moyenne", "Ça dépend de la rivière", "Non, il ne faut jamais payer avec un tirage"],
        answer: 1,
        explanation: "Tu avais plus de chances que nécessaire : répété souvent, cet appel rapporte. Le résultat d'un seul coup ne change rien.",
      },
      {
        question: "Tu paies avec une main très faible et tu gagnes grâce à la dernière carte. Que faut-il retenir ?",
        choices: [
          "C'était une bonne décision",
          "C'était une mauvaise décision qui a eu de la chance",
          "Il faut recommencer",
          "Le résultat prouve que j'avais raison",
        ],
        answer: 1,
        explanation: "Le résultat ne rend pas la décision bonne. Répétée, elle te ferait perdre de l'argent.",
      },
      {
        question: "Pourquoi raconter un coup sans dire la fin ?",
        choices: [
          "Pour faire durer le suspense",
          "Pour juger la décision sans être influencé par le résultat",
          "Parce que c'est la règle",
          "Pour cacher ses erreurs",
        ],
        answer: 1,
        explanation: "Sans connaître la fin, on juge la décision avec les mêmes informations que toi au moment de jouer.",
      },
    ],
  },
];
