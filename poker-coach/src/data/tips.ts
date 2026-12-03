/**
 * Astuces du jour — propriétaire : agent C3 (astuces et lexique).
 *
 * Une ou deux phrases par astuce, **gras** autorisé. Aucune promesse de gain :
 * on améliore ses décisions, le hasard et la commission (rake) restent là.
 * Notation des cartes en toutes lettres (« as-roi ») pour rester lisible par un débutant.
 */
import type { Tip } from "../core/types";

export const TIPS: Tip[] = [
  /* ------------------------------------------------------------ bases */
  { id: "t-bases-position", category: "bases", text: "Joue **plus de mains au bouton** qu'en début de parole : parler en dernier te donne de l'information gratuite." },
  { id: "t-bases-fold", category: "bases", text: "**Passer est souvent la meilleure décision** : la plupart des mains de départ ne méritent pas d'être jouées." },
  { id: "t-bases-kicker", category: "bases", text: "À paire égale, c'est le **kicker** (la carte d'accompagnement) qui départage : c'est pour ça qu'as-roi vaut bien plus qu'as-neuf." },
  { id: "t-bases-best5", category: "bases", text: "Ta main, ce sont **les 5 meilleures cartes** parmi tes 2 cartes et les 5 du tableau : tu peux même « jouer le tableau » sans utiliser tes cartes." },
  { id: "t-bases-suited", category: "bases", text: "Une main **assortie** ne gagne que quelques points d'équité de plus que la même main dépareillée : ne joue pas une main faible juste parce qu'elle est de la même couleur." },
  { id: "t-bases-blinds", category: "bases", text: "En grosse blinde, tu as déjà payé une partie de la mise, mais ce n'est **pas une raison pour défendre n'importe quoi**." },
  { id: "t-bases-ranking", category: "bases", text: "Le **full** bat la **couleur**, qui bat la **quinte** : relis l'ordre des mains jusqu'à le connaître par cœur." },
  { id: "t-bases-nuts", category: "bases", text: "Avant d'agir, cherche la **meilleure main possible** sur le tableau (les nuts) : ça évite de payer cher une couleur ou une quinte adverse." },
  { id: "t-bases-style", category: "bases", text: "Le style le plus simple pour débuter : **peu de mains, mais jouées agressivement** (relancer plutôt que suivre)." },
  { id: "t-bases-limp", category: "bases", text: "Quand personne n'est entré dans le coup, **relance ou passe** : te contenter de payer la grosse blinde (limper) te met souvent en difficulté." },
  { id: "t-bases-effective", category: "bases", text: "Regarde le **tapis effectif** (le plus petit des tapis en jeu) : c'est lui qui fixe ce que tu peux gagner ou perdre dans le coup." },
  { id: "t-bases-split", category: "bases", text: "Au Hold'em, les couleurs (pique, cœur…) ne départagent jamais : deux mains de 5 cartes identiques en valeur **se partagent le pot**." },
  { id: "t-bases-order", category: "bases", text: "Avant le flop, le premier à parler est **à gauche de la grosse blinde** ; ensuite, c'est le premier joueur encore en jeu à gauche du bouton." },

  /* ---------------------------------------------------------- preflop */
  { id: "t-pre-open", category: "preflop", text: "Ouvre en **relançant** (environ 2 à 2,5 BB en cash game 6-max) plutôt qu'en suivant : tu peux remporter les blindes tout de suite." },
  { id: "t-pre-utg", category: "preflop", text: "En début de parole (UTG), joue **serré** : à 6 joueurs, environ 15 % des mains suffisent." },
  { id: "t-pre-btn", category: "preflop", text: "Au bouton, tu peux ouvrir **beaucoup plus large** (souvent 40 % des mains ou plus) quand les blindes ne se défendent pas trop." },
  { id: "t-pre-offsuit", category: "preflop", text: "Payer une relance avec des **petites mains dépareillées** (roi-sept, dame-cinq…) est une erreur classique : elles sont souvent dominées." },
  { id: "t-pre-3bet-value", category: "preflop", text: "**Sur-relance (3-bet)** tes meilleures mains comme les grosses paires et as-roi : te contenter de suivre laisse entrer d'autres joueurs à bon prix." },
  { id: "t-pre-small-pairs", category: "preflop", text: "Une **petite paire** touche un brelan au flop environ 1 fois sur 8 : pour que ça vaille le coup de suivre une relance, il faut des tapis profonds." },
  { id: "t-pre-sb", category: "preflop", text: "En **petite blinde**, préfère relancer ou passer plutôt que compléter : tu seras hors de position pendant tout le coup." },
  { id: "t-pre-bb", category: "preflop", text: "En **grosse blinde**, tu paies moins cher pour voir le flop : face à une petite relance du bouton, tu peux défendre plus de mains." },
  { id: "t-pre-4bet", category: "preflop", text: "Face à un **4-bet** d'un joueur prudent, des mains comme valets ou as-dame sont souvent derrière : sache les lâcher." },
  { id: "t-pre-players-behind", category: "preflop", text: "Plus il reste de joueurs à parler derrière toi, plus l'un d'eux risque d'avoir une grosse main : c'est pour ça qu'on **ouvre plus serré en début de parole**." },
  { id: "t-pre-iso", category: "preflop", text: "Contre un joueur qui a limpé, relance **plus gros que d'habitude** (ta relance normale + 1 BB par limpeur) pour l'isoler et prendre l'initiative." },
  { id: "t-pre-a5s", category: "preflop", text: "Les **as assortis faibles** (as-cinq, as-quatre de même couleur) font de bons 3-bets de bluff : ils bloquent les as adverses et peuvent toucher couleur ou quinte." },
  { id: "t-pre-sizing", category: "preflop", text: "Garde **la même taille de relance** avec toutes tes mains : changer selon ta force donne des indices à tes adversaires." },

  /* --------------------------------------------------------- postflop */
  { id: "t-post-cbet-dry", category: "postflop", text: "Le **c-bet** marche mieux sur un tableau sec (roi-sept-deux de trois couleurs) que sur un tableau connecté comme neuf-huit-sept à cœur." },
  { id: "t-post-check", category: "postflop", text: "Quand le flop aide surtout ton adversaire, **checke** sans honte : miser à chaque fois est facile à exploiter." },
  { id: "t-post-semi-bluff", category: "postflop", text: "Avec un **gros tirage** (couleur + quinte), miser ou relancer vaut souvent mieux que suivre : tu peux gagner tout de suite ou toucher ta carte." },
  { id: "t-post-why-bet", category: "postflop", text: "Mise pour une raison : **être payé par moins bon** (valeur) ou **faire passer meilleur** (bluff). Si ta mise ne fait ni l'un ni l'autre, checke." },
  { id: "t-post-pot-control", category: "postflop", text: "Une **paire moyenne** se joue souvent en contrôle du pot : checker ou suivre pour arriver à l'abattage sans gonfler le pot." },
  { id: "t-post-passive-raise", category: "postflop", text: "Quand un joueur passif **relance à la turn ou à la rivière**, il a très souvent une grosse main : une simple paire ne suffit plus." },
  { id: "t-post-protect", category: "postflop", text: "Avec un **brelan ou mieux** sur un tableau plein de tirages, mise : fais payer les tirages au lieu de leur offrir une carte gratuite." },
  { id: "t-post-river", category: "postflop", text: "À la rivière, il n'y a plus de tirage : mise seulement si **une moins bonne main peut payer**, sinon checke pour aller à l'abattage." },
  { id: "t-post-check-raise", category: "postflop", text: "Le **check-raise** est ton arme quand tu es hors de position : utilise-le avec tes très bonnes mains et quelques gros tirages." },
  { id: "t-post-multiway", category: "postflop", text: "À **trois joueurs ou plus**, bluffe beaucoup moins : il est rare que tout le monde passe." },
  { id: "t-post-sizing", category: "postflop", text: "Adapte ta mise au tableau : **petite (environ 1/3 du pot)** sur un tableau sec, **plus grosse (2/3 ou plus)** quand les tirages sont nombreux." },
  { id: "t-post-top-pair", category: "postflop", text: "Une **top paire** est une bonne main, mais rarement assez forte pour mettre tout ton tapis face à beaucoup d'action." },
  { id: "t-post-new-card", category: "postflop", text: "À chaque nouvelle carte, **refais le point** : une carte qui complète une couleur ou une quinte change la valeur de ta main." },

  /* ------------------------------------------------------------ maths */
  { id: "t-maths-2-4", category: "maths", text: "**Règle du 2 et 4** : tes outs × 4 au flop si tu vois les deux cartes suivantes (par exemple à tapis), tes outs × 2 pour une seule carte, donnent ton % approximatif de toucher." },
  { id: "t-maths-flush-draw", category: "maths", text: "Un **tirage couleur** a 9 outs : environ **35 %** de toucher entre le flop et la rivière, et environ 19 % sur une seule carte." },
  { id: "t-maths-straight-draw", category: "maths", text: "Un **tirage quinte par les deux bouts** a 8 outs (environ 31,5 % sur deux cartes) ; un **ventral** (gutshot) n'en a que 4 (environ 16,5 %)." },
  { id: "t-maths-pot-odds", category: "maths", text: "**Cotes du pot** : l'adversaire mise 50 dans un pot de 100 ; tu paies 50 pour un pot final de 200, il te faut donc au moins **25 %** d'équité." },
  { id: "t-maths-bet-sizes", category: "maths", text: "Face à une mise de la **moitié du pot**, il te faut 25 % d'équité pour suivre ; face à une mise **de la taille du pot**, 33 %." },
  { id: "t-maths-bluff", category: "maths", text: "Un bluff de la taille du pot doit faire passer l'adversaire **plus d'une fois sur deux** ; un bluff de la moitié du pot, plus d'une fois sur trois." },
  { id: "t-maths-mdf", category: "maths", text: "**MDF** : face à une mise de la taille du pot, continue avec environ la moitié de ta range, sinon un adversaire qui bluffe avec n'importe quoi gagne de l'argent." },
  { id: "t-maths-pair-vs-pair", category: "maths", text: "Avant le flop, une paire contre une paire plus petite, c'est environ **80 % contre 20 %** ; deux cartes hautes contre une petite paire, à peu près **pile ou face**." },
  { id: "t-maths-dominated", category: "maths", text: "Une main **dominée** comme as-valet contre as-roi n'a qu'environ **25 %** d'équité : bien pire qu'un pile ou face." },
  { id: "t-maths-pocket-pairs", category: "maths", text: "Tu reçois une **paire servie** environ 1 fois sur 17, et une paire d'as précisément 1 fois sur 221 : ne t'attends pas à les voir souvent." },
  { id: "t-maths-implied", category: "maths", text: "**Cotes implicites** : avec un tirage, tu peux payer un peu trop cher si tu seras **bien payé quand tu touches** ; face à un petit tapis, n'y compte pas." },
  { id: "t-maths-ev", category: "maths", text: "L'**espérance (EV)** juge une décision, pas son résultat : un bon call perdu reste un bon call." },
  { id: "t-maths-dirty-outs", category: "maths", text: "Ne compte pas les **outs sales** : une carte qui complète ta quinte mais donne aussi la couleur à l'adversaire ne t'aide pas vraiment." },

  /* --------------------------------------------------------- tournois */
  { id: "t-mtt-icm", category: "tournois", text: "Près des places payées, **les jetons perdus valent plus que les jetons gagnés** (ICM) : évite les gros coups serrés sans vraie raison." },
  { id: "t-mtt-push-fold", category: "tournois", text: "Sous **10 à 15 grosses blindes**, passe en **tapis ou passe** : une petite relance te laisserait coincé avec trop peu de jetons." },
  { id: "t-mtt-bubble", category: "tournois", text: "À la **bulle**, les gros tapis attaquent les tapis moyens qui ont peur de sortir juste avant l'argent : si tu es gros tapis, profites-en ; sinon, resserre." },
  { id: "t-mtt-early", category: "tournois", text: "En début de tournoi, les blindes sont petites par rapport aux tapis : **joue serré** et garde tes jetons pour les coups clairs." },
  { id: "t-mtt-bb-count", category: "tournois", text: "Compte ton tapis **en grosses blindes**, pas en jetons : 3 000 jetons, c'est 150 BB à 10/20, mais seulement 7,5 BB à 200/400." },
  { id: "t-mtt-antes", category: "tournois", text: "Quand les **antes** arrivent, le pot de départ grossit : il devient plus intéressant de voler les blindes depuis les dernières positions." },
  { id: "t-mtt-reentry", category: "tournois", text: "Dans un tournoi à **réentrée**, décide **avant de commencer** combien de fois au maximum tu te réinscris, et tiens-t'y." },
  { id: "t-mtt-bounty", category: "tournois", text: "En **tournoi à primes** (bounty), éliminer un joueur rapporte une prime : tu peux payer un tapis un peu plus large quand tu le couvres." },
  { id: "t-mtt-shove-first", category: "tournois", text: "Avec un petit tapis, **faire tapis le premier** vaut mieux que payer le tapis d'un autre : tu gagnes aussi quand tout le monde passe." },
  { id: "t-mtt-final-table", category: "tournois", text: "En **table finale**, chaque place gagnée rapporte plus : avant un gros coup, regarde si des petits tapis risquent de sortir avant toi." },
  { id: "t-mtt-turbo", category: "tournois", text: "Dans un **Sit & Go** ou un tournoi **turbo**, les blindes montent vite : le jeu en tapis ou passe arrive beaucoup plus tôt." },

  /* ---------------------------------------------------------- lecture */
  { id: "t-read-station", category: "lecture", text: "Face à un joueur qui suit tout, **arrête de bluffer** et mise plus gros avec tes bonnes mains." },
  { id: "t-read-nit", category: "lecture", text: "Quand un joueur **très serré** (nit) relance fort, il a presque toujours une très grosse main : passe tes mains moyennes." },
  { id: "t-read-maniac", category: "lecture", text: "Contre un joueur **très agressif**, laisse-le miser : avec une bonne main, suivre rapporte souvent plus que relancer et le faire fuir." },
  { id: "t-read-sizing", category: "lecture", text: "Les **tailles de mise** parlent : beaucoup de joueurs faibles misent gros avec leurs fortes mains et petit avec leurs tirages ou leurs mains moyennes." },
  { id: "t-read-observe", category: "lecture", text: "**Observe les coups des autres** même quand tu n'y joues pas : c'est le meilleur moment pour repérer qui bluffe et qui paie tout." },
  { id: "t-read-limp-raise", category: "lecture", text: "Un **limp puis relance** de la part d'un joueur passif cache très souvent une très grosse paire : ne paie pas avec une main moyenne." },
  { id: "t-read-two-axes", category: "lecture", text: "Classe vite chaque adversaire : **serré ou large** (combien de mains il joue) et **passif ou agressif** (suit-il ou relance-t-il ?)." },
  { id: "t-read-ranges", category: "lecture", text: "Pense en **ranges** : au lieu de deviner une main précise, demande-toi quelles mains ton adversaire jouerait de cette façon." },
  { id: "t-read-river-bet", category: "lecture", text: "Quand un tirage se complète à la rivière et qu'un joueur passif **mise soudain gros**, crois-le le plus souvent." },
  { id: "t-read-weak-players", category: "lecture", text: "Cherche à jouer tes coups contre **les joueurs qui font le plus d'erreurs** et évite les combats inutiles contre les meilleurs de la table." },
  { id: "t-read-online-tells", category: "lecture", text: "En ligne, la **vitesse de jeu** d'un adversaire peut donner un indice, mais elle reste bien moins fiable que ses tailles de mise et ses habitudes." },

  /* ----------------------------------------------------------- mental */
  { id: "t-mind-bad-beat", category: "mental", text: "Après un **bad beat**, fais une pause de quelques minutes avant de rejouer : la colère pousse à des décisions que tu regretteras." },
  { id: "t-mind-decisions", category: "mental", text: "Juge-toi sur **tes décisions, pas sur tes résultats** : à court terme, le hasard pèse très lourd." },
  { id: "t-mind-stop-loss", category: "mental", text: "Fixe un **stop-loss** (perte maximale par session) avant de jouer, et arrête dès qu'il est atteint, sans négocier avec toi-même." },
  { id: "t-mind-tilt-signs", category: "mental", text: "Signes de **tilt** : tu joues plus de mains, tu paies « pour voir », tu veux te refaire. Dès que tu les remarques, arrête la session." },
  { id: "t-mind-rested", category: "mental", text: "Joue **reposé** : la fatigue, l'alcool ou l'énervement font chuter la qualité de tes décisions." },
  { id: "t-mind-goal", category: "mental", text: "Avant chaque session, fixe-toi **un seul objectif de jeu** (par exemple « relancer au lieu de limper ») plutôt qu'un objectif d'argent." },
  { id: "t-mind-variance", category: "mental", text: "La **variance** est normale : un bon joueur peut perdre plusieurs sessions de suite en prenant de bonnes décisions." },
  { id: "t-mind-review", category: "mental", text: "Après la session, revois **2 ou 3 coups difficiles** à tête reposée : c'est là que tu progresses le plus." },
  { id: "t-mind-no-chasing", category: "mental", text: "Ne cherche jamais à **te refaire** : les cartes n'ont pas de mémoire, le coup suivant ne « doit » rien au précédent." },
  { id: "t-mind-duration", category: "mental", text: "Décide à l'avance de la **durée de ta session** et respecte-la, que tu sois en gain ou en perte." },
  { id: "t-mind-focus", category: "mental", text: "Coupe les **distractions** (télé, notifications, réseaux) : chaque coup mérite toute ton attention." },
  { id: "t-mind-help", category: "mental", text: "Si le poker n'est plus un plaisir ou si tu joues pour récupérer de l'argent, parles-en : **Joueurs Info Service, 09 74 75 13 13** (appel non surtaxé)." },

  /* --------------------------------------------------------- bankroll */
  { id: "t-bank-cash", category: "bankroll", text: "En cash game, une règle prudente : garder au moins **30 caves** (tapis de 100 BB) de la limite que tu joues." },
  { id: "t-bank-mtt", category: "bankroll", text: "En tournoi, les résultats varient énormément : prévois au moins **100 droits d'entrée** de la limite jouée (un peu moins en Sit & Go)." },
  { id: "t-bank-separate", category: "bankroll", text: "Ta **bankroll** est de l'argent réservé au poker, séparé du reste : ne joue jamais l'argent du loyer, des courses ou des factures." },
  { id: "t-bank-move-down", category: "bankroll", text: "**Descends de limite** sans honte quand ta bankroll baisse : c'est ce qui te permet de continuer à jouer et à apprendre." },
  { id: "t-bank-move-up", category: "bankroll", text: "Ne monte de limite que si ta bankroll le permet **et** que tes résultats sont bons sur un grand nombre de mains, pas sur une soirée." },
  { id: "t-bank-track", category: "bankroll", text: "Note **chaque session** (date, limite, durée, résultat) : sans chiffres, on se trompe presque toujours sur ses vrais résultats." },
  { id: "t-bank-rake", category: "bankroll", text: "Le **rake** (commission de la salle) est prélevé sur les pots et les tournois : il pèse lourd aux petites limites, tiens-en compte dans tes résultats." },
  { id: "t-bank-budget", category: "bankroll", text: "Fixe un **budget mensuel** de dépôt et ne le dépasse jamais, même après une mauvaise série." },
  { id: "t-bank-no-target", category: "bankroll", text: "Un **objectif de gain** par jour pousse à forcer : fixe plutôt un temps de jeu et une perte maximale." },
  { id: "t-bank-downswing", category: "bankroll", text: "Perdre **plusieurs caves d'affilée** arrive même aux bons joueurs : ta bankroll est là pour encaisser ces passages." },
  { id: "t-bank-shot", category: "bankroll", text: "Si tu tentes une limite plus haute, n'y risque qu'**une petite partie** de ta bankroll (2 ou 3 caves) et redescends si ça ne passe pas." },

  /* ----------------------------------------------------------- unibet */
  { id: "t-uni-low-stakes", category: "unibet", text: "Commence aux **plus petites limites** proposées : le but est d'apprendre, pas de jouer gros." },
  { id: "t-uni-account-limits", category: "unibet", text: "Utilise les **limites de jeu de ton compte** (par exemple un plafond de dépôts) : règle-les à froid, c'est ta meilleure protection contre les mauvais jours." },
  { id: "t-uni-no-tools", category: "unibet", text: "**N'utilise jamais d'outil d'aide pendant une partie** (calculateur, tableau, logiciel, ni cette app) : c'est interdit et c'est de la triche. Étudie avant ou après." },
  { id: "t-uni-breaks", category: "unibet", text: "Fais **une pause régulière**, par exemple 5 minutes chaque heure : lève-toi, bois de l'eau, regarde ailleurs que l'écran." },
  { id: "t-uni-one-table", category: "unibet", text: "Joue **une seule table** au début : moins de tables, c'est plus d'attention à chaque coup et de meilleures décisions." },
  { id: "t-uni-choose-limit", category: "unibet", text: "Choisis ta **limite** selon ta bankroll, pas selon l'envie du moment ou une bonne série." },
  { id: "t-uni-session-plan", category: "unibet", text: "Avant de t'asseoir, fixe ton **heure de fin** et ta **perte maximale** pour la session, puis respecte-les." },
  { id: "t-uni-read-rules", category: "unibet", text: "Avant d'essayer un nouveau format, **lis les règles officielles** de la salle (structure, commission, déroulement) : elles peuvent changer." },
  { id: "t-uni-official", category: "unibet", text: "Joue uniquement depuis le **site ou l'application officiels** de la salle et ne partage jamais tes identifiants." },
  { id: "t-uni-self-exclusion", category: "unibet", text: "Si le jeu te dépasse, les opérateurs agréés en France proposent l'**auto-exclusion**, et l'ANJ gère l'**interdiction volontaire de jeux**." },
];
