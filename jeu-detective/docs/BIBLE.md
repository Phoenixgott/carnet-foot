# L'Œil de Bastille — Bible narrative

Document de référence du scénariste. Le contrat technique est dans `ARCHITECTURE.md` ;
le chapitre 1 est dans `www/js/chapitres/chapitre1.js`.

## 1. Le ton

- **Polar noir, mais sympa.** Paris, automne 1974. Néons, pluie, imperméables, jazz feutré.
  Le danger existe, mais personne ne meurt : on rit des personnages, jamais de l'enquête.
- **Voix off de Victor, à la 1re personne**, au passé composé, phrases courtes.
- **Comparaisons absurdes à la Chandler** : « Elle est entrée comme une tempête entre dans un
  salon de thé. » Une ou deux par scène, pas plus ; la chute vient en fin de paragraphe.
- **Autodérision** : Victor rate souvent, s'en rend compte, et le dit avec dignité.
- **Comique de situation** plutôt que blagues : le bébé qui sert de système monétaire, le
  pigeon interrogé, le coffre ouvert d'un coup de pied.
- **Garde-fous** : l'enquête reste logique (chaque indice mène quelque part), les échecs
  coûtent mais ne bloquent pas, la parodie ne casse jamais la tension des scènes clés.
- **Mobile** : 1 à 5 éléments de texte par scène, paragraphes de 1 à 3 phrases.
- Typographie : apostrophe courbe `’`, guillemets « … ».

## 2. Personnages

### Victor Bastille (`victor`)
Détective privé, la quarantaine, fauché. Ancien élève de l'école de police, « sorti par la
fenêtre ». Imperméable, chapeau, cure-dent : il a arrêté les Gitanes il y a onze jours.
Bureau au-dessus d'une laverie, rue des Martyrs (9e).
- *Tics* : mâchonne des cure-dents (« un castor en instance de divorce ») ; parle de son
  imper comme d'un collègue ; « Dans mon métier, ça s'appelle… » ; compare tout à la laverie.
- *Faiblesses* : orgueil, dragueur maladroit, compte sur ses doigts. *Force* : têtu, gentil.

### Ginette (`ginette`)
Secrétaire, la cinquantaine, plus maline que son patron et elle le sait. Tricote en
permanence (une écharpe de quatre mètres), lit Paris Match, tient la caisse (une boîte à
biscuits). A un réseau : le tricot-club, sa cousine Odette concierge, sa nièce de neuf ans.
- *Tics* : « Je dis ça, je dis rien. » ; « patron » ; adore les devinettes et les fait payer ;
  lâche une maille quand elle est émue (deux fois en vingt ans).

### Mme Duroc (`duroc`)
Bourgeoise du 9e, rue Lamartine. Voilette, renard autour du cou, mouchoir brodé.
Émotions en gros, phrases en points d'exclamation. Généreuse si on la traite bien.
- *Tics* : « Monsieur Bastille ! » ; se corrige en cascade (« le meilleur. Enfin, le moins
  cher. Enfin, le seul qui décrochait. ») ; invoque l'arrière-grand-oncle Anatole.

### Firmin (`firmin`)
Six mois. Poumons de ténor. Ne dit que « OUIIIN ». Connaisseur en vermeil : on ne le trompe
pas avec du plastique. Son canard devient, malgré lui, la signature d'un réseau de faussaires.

### Lulu (`lulu`)
Nounou des Duroc, vingt ans, frange, yeux de biche. Sent la violette (et l'encre).
Amoureuse de Raymond, collectionne les lettres en plomb qu'il lui offre (« C » de Cœur).
- *Tics* : naïveté sincère, se trahit toute seule (« Oh, zut. »), craque à la gentillesse.

### Raymond Pommier, dit « Raymond la Rotative » (`raymond`)
Typographe, grand maigre, mains vertes d'encre, casquette, sacoche de cuir. Boit du
lait-grenadine. Écrit à Lulu en code de César (décalage 3). Travaille la nuit pour le Baron
sans trop savoir ce qu'il imprime. Pas un bandit : un amoureux qui s'est fait embarquer.
- *Tics* : tremble, brandit son composteur comme un sabre, siffle « Le Temps des cerises »
  quand il ne veut pas parler, blagues de typo (« je lis tout à l'envers »).

### Mimi (`mimi`)
Chanteuse du Saxo Mou. Robe rouge, voix de « velours râpé ». Pragmatique : tout se paie à
Pigalle, mais elle a un cœur d'artichaut pour les histoires d'amour.
- *Tics* : « mon chou » ; répliques cinglantes ; un verre d'eau pour les dragueurs.

### Le Baron Hilaire de Saint-Fiacre (`le_baron`)
Faussaire. Cape doublée de satin, monocle, canne à pommeau, moustache en guidon de vélo.
Vaniteux jusqu'au ridicule : se prétend noble « depuis 1515 » (Marignan) — en réalité,
enfance dans un deux-pièces à Clichy, ancêtres « à Marignan, en cuisine ». Met sa date
partout (devise, carte de visite, boutons de manchette… code du coffre).
- *Tics* : « mon cher » ; parle de lui à la 3e personne (« Le Baron ne s'abaisse pas : il se
  penche ») ; « Je suis un ARTISTE » ; se regarde dans tous les reflets.
- S'échappe par une trappe à la fin du ch. 1. Il n'est que le graveur : il obéit à **l'Éditeur**.

### Commissaire Lucien Sabatier (`commissaire`)
Commissaire du 9e. Camarade de promotion de Victor à l'école de police ; lui en est sorti
commissaire. Ennemi-ami : se moque de Victor mais l'aime « comme on aime une verrue : avec
constance ». Toujours en retard, mais avec panache.
- *Tics* : « On finira bien par te prendre, Bastille. » ; « Pour un amateur. » ; tutoie Victor.

### Le pigeon (`pigeon`)
Pigeon gris du square Montholon. Regard de receleur. Faux suspect (une capsule de bière
dans le bec). « Rrrou. » Revient sur le rebord de la fenêtre à l'épilogue si on l'a interrogé.

### Secondaires (sans portrait)
- `gardien` : gardien du square Montholon, a tout vu (« un dentier ; il souriait encore »).
- `concierge` : Mme Pinto, concierge des Duroc, vitesse de caméléon pour empocher un billet.
- `chauffeur` : chauffeur de taxi qui fait visiter Montmartre de force.
- `odette` : Odette, concierge du 13 rue de Trévise, cousine de Ginette, en bigoudis.
- M. Gaspard, patron de la laverie (cité). Le colonel du troisième et son sabre (cité).

## 3. Lieux

| Lieu | Illustration | Notes |
|------|--------------|-------|
| Bureau de Victor, rue des Martyrs | `bureau` | Au-dessus d'une laverie : les dossiers « dansent le twist ». |
| Rue des Martyrs / rues du 9e / laverie | `rue_martyrs` | Montée vers Pigalle ; néons ; filature. |
| Square Montholon | `parc` | Trois bancs, kiosque, marronniers, 4000 pigeons. Décor `fouille` : `parc`. |
| Appartement des Duroc, rue Lamartine | `appartement_duroc` | Cire, talc, nuit blanche ; landau de luxe. |
| Le Saxo Mou, Pigalle | `bar_jazz` | Cave enfumée, pianiste yeux fermés, Mimi sur scène. |
| Taxi | `voiture` | Le tour de Montmartre obligatoire. |
| Cabine téléphonique | `cabine_telephone` | « Tabac froid, pluie, mauvaises nouvelles. » |
| 13, rue de Trévise : cour, porte de cave, imprimerie | `imprimerie` | La presse noire qui fait boum… boum… |
| Toits de la rue de Trévise | `toits` | Zinc, chat critique gastronomique, verrière. |
| Bureau du Baron et cave | `cave_imprimerie` | Velours, portrait en armure, devise « Toujours premier depuis 1515 », coffre. Décor `fouille` : `cave_imprimerie`. |
| Commissariat du 9e | `commissariat` | Café de machine, néon qui grésille. |
| (réserve) Quais de Seine | `quai_seine` | Non utilisé au ch. 1 ; prévu pour le ch. 2. |

## 4. Chapitre 1 — « La tétine perdue » (trame)

**La vérité** : lundi, au square Montholon, Firmin jette sa tétine en vermeil (canard gravé)
pendant que Lulu embrasse Raymond derrière le kiosque. Raymond la ramasse pour la faire
briller et l'offrir à Lulu, la met dans sa sacoche. La nuit, à l'imprimerie clandestine du
Baron (cave du 13 rue de Trévise), elle tombe dans la presse, se coince entre les rouleaux
et **imprime son canard dans la plaque** : désormais, chaque faux billet de 100 F porte un
canard à la place de Corneille dans le filigrane. Le Baron trouve ça « chic », garde la
plaque et enferme la tétine dans son coffre (code **1515**, sa « noblesse »).

**Déroulé** (≈ 30–45 min, 70 scènes, 8 mini-jeux distincts) :
1. **Matin, bureau** — Ginette, Paris Match (indice faux billets, facultatif). Mme Duroc et
   Firmin débarquent. **Choix majeur A : les honoraires** (200 F d'avance / 100 F / rien).
   Le choix revient à la fin (paiement final 0 / +100 / +300).
2. **Jour** — **Choix majeur B** : square direct, ou détour chez les Duroc (landau : encre
   verte + lettre en plomb ; ou concierge à 10 F : nom de Raymond).
3. **Square Montholon** (sauvegarde) — pigeon faux suspect (facultatif) ; **fouille `parc`**.
4. **Lulu** — **Choix majeur C : l'approche** : glace (3 F, Lulu alliée) / **interrogatoire**
   (faible : gentil) / lettre en plomb (si trouvée : Lulu alliée + réputation).
5. **Billet doux codé** — **déchiffrage** (César 3) : « Ce soir au Saxo Mou, mon canard ».
   Échec : Ginette le décode en se moquant.
6. **Après-midi** — **énigme** de Ginette (« canard » / « journal ») ; réussite = tuyau de la
   cousine Odette (13 rue de Trévise), qui ouvre plusieurs raccourcis plus tard.
7. **Soir** (sauvegarde) — sortie vers Pigalle, ou **mauvaises fins** : laverie / fausse tétine.
8. **Nuit, Pigalle** — taxi 20 F (en avance → sacoche) ou à pied (fatigue). **Saxo Mou** :
   sacoche (si en avance ou ticket n° 13 trouvé) ; **Choix majeur D : Mimi** (50 F / histoire
   de Lulu si alliée / service du faux fiancé / drague ratée). Récupération d'un billet suspect
   et, souvent, de la carte du Baron (« Noblesse depuis 1515 »).
9. **Billets** (jeu des différences) → **révélation** : le canard dans le filigrane.
10. Raymond part (sauvegarde). **Filature** (ou raccourci si tuyau de Ginette). Échec →
    cabine : tuyau de Ginette / Ginette réveillée pour 30 F / le commissaire (réputation −1).
11. **Cabine** — **Choix majeur E** : prévenir Sabatier / prévenir Ginette (conseil sur le
    code) / personne (réputation +1).
12. **Rue de Trévise** (sauvegarde) — **Choix majeur F : l'entrée** : **crochetage** /
    Odette (si tuyau) / concierge 40 F / toits (si fatigue ≤ 2).
13. **Imprimerie** — Raymond : **interrogatoire** (faible : preuve) ou raccourci si Lulu alliée.
14. **Bureau du Baron** — **coffre** (code 1515 : devise visible + carte + boutons de manchette
    + conseil de Ginette) → la tétine (sauvegarde). Échec : coup de pied, Baron alerté.
15. **Fouille `cave_imprimerie`** — registre, plaque au canard, lettre de « L'É. ».
16. **Le Baron** — **Choix majeur G** : flatter (il lâche « l'Éditeur ») / registre (si trouvé :
    il panique) / bagarre / accepter 10 000 F (**mauvaise fin**).
17. **Sabatier arrive**, le Baron s'enfuit par une trappe dans les égouts.
18. **Aube** — commissariat (prime si réputation ≥ 3 ; plaque offerte), retour chez les
    Duroc : Firmin se tait. **Épilogue** : un billet au canard signé « À suivre. — L'É. »
    → `chapitreSuivant: 'ch2'`.

**Fins** :
- `ch1_epilogue_bureau` — *chapitre* : « Fin du chapitre 1 — La tétine perdue ».
- `ch1_fin_laverie` — *mauvaise* : « Programme délicat » (enfermé dans la laverie).
- `ch1_fin_fausse_tetine` — *mauvaise* : « Démasqué par un nourrisson ».
- `ch1_fin_complice` — *mauvaise* : « Payé en monnaie de canard ».

**Économie** : départ 120 F. Dépenses possibles : concierge 10, glace 3, taxi 20, Mimi 50,
Ginette de nuit 30, concierge 40, fausse tétine 15, location du barman 2. Gains : avance
Duroc (0/100/200), solde (0/100/300), prime d'indicateur 100 (réputation ≥ 3).
**Réputation** : sert au choix de la prime. **Fatigue** : bloque les toits au-delà de 2.

**Récompenses pour joueurs attentifs** : lettre en plomb → Lulu gagnée ; ticket n° 13 →
sacoche ; Lulu alliée → Mimi gratuite + Raymond craque sans interrogatoire ; tuyau de Ginette
→ filature évitable, Odette ouvre gratis ; registre → le Baron se démasque ; plaque → Sabatier
amadoué ; pigeon interrogé → caméo à l'épilogue.

## 5. Graphe résumé des scènes (chapitre 1)

```
bureau_matin ─┬─ paris_match ─┐
              └───────────────┴─ arrivee_duroc ─(3 tarifs)─ questions_duroc
questions_duroc ─┬─ parc_arrivee*
                 └─ appart_duroc ─┬─ appart_poussette ─┐
                                  └─ appart_concierge ─┴─ parc_arrivee*
parc_arrivee* ─┬─ pigeon_suspect ─┐
               └──────────────────┴─ parc_fouille [fouille parc]
parc_fouille ─ok─ parc_trouvailles ─┐
             └ko─ parc_bredouille ──┴─ lulu_banc
lulu_banc ─┬─ (glace) ──────────────────────────────┐
           ├─ interro_lulu [interrogatoire] ─ok─────┤
           │                                └ko─ lulu_fuite ─┐
           └─ lulu_plomb ───────────────────────────┴─ lulu_aveux ─┴─ billet_doux
billet_doux [dechiffrage] ─ok─ message_clair ──┐
                          └ko─ message_ginette ┴─ ginette_enigme [enigme]
ginette_enigme ─ok─ ginette_tuyau ─┐
               └ko─ ginette_boude ─┴─ preparatifs_nuit*
preparatifs_nuit* ─┬─ fin_laverie (MAUVAISE)
                   ├─ fin_fausse_tetine (MAUVAISE)
                   └─ nuit_pigalle ─┬─ taxi ─┐
                                    └────────┴─ saxo_entree ─┬─ sacoche ─┐
                                                             └───────────┴─ mimi
mimi ─┬─ mimi_payee / mimi_complice / mimi_service / mimi_rateau ─ billet_suspect [billets]
billet_suspect ─ok─ billet_canard ─┐
               └ko─ billet_rate ───┴─ raymond_part*
raymond_part* ─┬─ filature [filature] ─ok──────────┐
               │                     └ko─ filature_ratee ─ cabine_perdu
               └─ (tuyau) ─────────────────────────┴─ cabine
cabine_perdu ─┬─ (tuyau) ─────────────── trevise_rue*
              ├─ cabine_ginette ──────── trevise_rue*
              └─ cabine_commissaire ──── trevise_rue*
cabine ─┬─ cabine_commissaire ─ trevise_rue*
        └─ (Ginette / personne) ─ trevise_rue*
trevise_rue* ─┬─ crochetage [crochetage] ─ok──────────────┐
              │                          └ko─ crochetage_rate ┤
              ├─ concierge_trevise (Odette / 40 F) ───────┤
              └─ toits ───────────────────────────────────┴─ imprimerie_dedans
imprimerie_dedans ─┬─ interro_raymond [interrogatoire] ─ok─ raymond_craque ─┐
                   │                                  └ko─ raymond_muet ────┤
                   └─ (Lulu alliée) ─ raymond_craque ────────────────────────┴─ coffre_intro [coffre 1515]
coffre_intro ─ok─ coffre_ouvert* ─┐
             └ko─ coffre_rate* ───┴─ cave_fouille [fouille cave_imprimerie]
cave_fouille ─ok─ cave_preuves ─┐
             └ko─ cave_maigre ──┴─ baron_arrive
baron_arrive ─┬─ baron_flatte / baron_registre / baron_bagarre ─ commissaire_arrive ─ baron_fuite
              └─ fin_complice (MAUVAISE)
baron_fuite ─ commissariat_aube ─ retour_duroc ─ epilogue_bureau (FIN CHAPITRE → ch2)
```
`*` = point de sauvegarde (`parc_arrivee`, `preparatifs_nuit`, `raymond_part`, `trevise_rue`,
`coffre_ouvert` / `coffre_rate`). Tous les ids sont préfixés `ch1_`.

## 6. Mini-jeux du chapitre 1 (params exacts)

| Scène | id | params |
|-------|----|--------|
| `ch1_parc_fouille` | `fouille` | `decor:'parc'`, 4 objets (mouchoir vert 22/72, ruban bleu 42/63, lettre en plomb 63/84, ticket Saxo Mou 81/58 ; r 6–7), `aTrouver:3`, `coups:8`, `indices` |
| `ch1_interro_lulu` | `interrogatoire` | `suspect:'Lulu'`, `faible:'gentil'`, `tours:5`, `repliques`, `indices` |
| `ch1_billet_doux` | `dechiffrage` | `message:'CE SOIR AU SAXO MOU MON CANARD'`, `decalage:3`, `reponse:'SAXO MOU'`, `indices` |
| `ch1_ginette_enigme` | `enigme` | question « coin-coin », 14 réponses (journal, canard, quotidien, gazette… normalisées), 3 `indices` |
| `ch1_billet_suspect` | `billets` | `differences:5`, `temps:60`, `indices` |
| `ch1_filature` | `filature` | `duree:25`, `suspect:'Raymond'`, `indices` |
| `ch1_crochetage` | `crochetage` | `goupilles:3`, `vitesse:1` |
| `ch1_interro_raymond` | `interrogatoire` | `suspect:'Raymond la Rotative'`, `faible:'preuve'`, `tours:5`, `repliques`, `indices` |
| `ch1_coffre_intro` | `coffre` | `code:'1515'`, `essais:8`, 3 `indices` |
| `ch1_cave_fouille` | `fouille` | `decor:'cave_imprimerie'`, 5 objets (registre, plaque, lettre L'É., bouton 1515, liasse), `aTrouver:3`, `coups:8`, `indices` |

## 7. Pistes pour les chapitres 2 et 3 : le réseau du Baron

**Le réseau** : le Baron n'est que le graveur. Le registre parle de Pigalle, des Halles,
Marseille, Genève. Au sommet : **l'Éditeur** (« L'É. »), qui adore les canards et signe sur
papier crème. Idée directrice : l'Éditeur est un vrai patron de presse (un « canard » !) qui
blanchit les faux billets via la vente de ses journaux dans les kiosques.

**Chapitre 2 — « Le canard enchaîné… aux Halles »** (piste)
- Les billets au canard réapparaissent aux Halles (chantier du « trou », 1974). Le Baron,
  sorti des égouts, se cache sur une péniche : utiliser `quai_seine`.
- Mimi disparaît : quelqu'un a su qu'elle avait aidé Victor. Lulu et Raymond, réconciliés,
  deviennent des alliés (Raymond identifie les caractères d'imprimerie d'un journal précis).
- Sabatier est dessaisi au profit d'un inspecteur de la Banque de France, très raide.
- Mini-jeux possibles : filature en voiture, fouille d'une péniche, déchiffrage d'une
  grille de mots croisés truquée (Ginette !).

**Chapitre 3 — « L'Éditeur »** (piste)
- Remonter jusqu'à l'Éditeur : un patron de presse respecté, invité à l'Élysée, qui imprime
  la nuit dans la rotative de son propre journal. Twist possible : il a toujours eu un faible
  pour Ginette (tricot-club ?), ou c'est l'ancien patron de Victor à l'époque de la police.
- Finale sur les **toits** de l'immeuble du journal, nuit de bouclage.
- Firmin pourrait revenir (premiers mots ? premier « coin-coin » qui donne l'indice final).

**Fils rouges à garder** : le pigeon (caméo par chapitre), les cure-dents (Victor tient-il
sans Gitanes ?), le loyer du vendredi, la dette envers Mimi, la rivalité-amitié avec Sabatier
(« On finira bien par te prendre »), l'écharpe interminable de Ginette.
