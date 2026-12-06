/* L'Œil de Bastille — Chapitre 1 « La tétine perdue ».
 * Scénario : voir docs/BIBLE.md (graphe des scènes, personnages, ton).
 * Format : docs/ARCHITECTURE.md §3. Script classique, aucune dépendance.
 */
(function () {
  'use strict';
  var NOIR = window.NOIR;

  NOIR.chapitres.enregistrer({
    id: 'ch1',
    numero: 1,
    version: '1.0.0',
    titre: 'La tétine perdue',
    sousTitre: 'Où un bébé pleure et où l’argent sent l’encre fraîche',
    debut: 'ch1_bureau_matin',

    personnages: {
      victor:      { nom: 'Victor Bastille', couleur: '#e8c27a' },
      ginette:     { nom: 'Ginette', couleur: '#e58fa8' },
      duroc:       { nom: 'Mme Duroc', couleur: '#c9a0dc' },
      firmin:      { nom: 'Firmin', couleur: '#ffb3a7' },
      lulu:        { nom: 'Lulu', couleur: '#9fd3c7' },
      raymond:     { nom: 'Raymond la Rotative', couleur: '#7fc97f' },
      mimi:        { nom: 'Mimi', couleur: '#ff6b6b' },
      le_baron:    { nom: 'Le Baron', couleur: '#b39ddb' },
      commissaire: { nom: 'Commissaire Sabatier', couleur: '#90a4ae' },
      pigeon:      { nom: 'Le pigeon', couleur: '#b0b0b0' },
      gardien:     { nom: 'Le gardien du square', couleur: '#a5d6a7' },
      concierge:   { nom: 'Mme Pinto, concierge', couleur: '#d7ccc8' },
      chauffeur:   { nom: 'Le chauffeur de taxi', couleur: '#ffe082' },
      odette:      { nom: 'Odette, concierge', couleur: '#f8bbd0' }
    },

    indices: {
      article_faux_billets: { titre: 'Faux billets à Pigalle', texte: 'Paris Match, page 47 : de faux billets de 100 F « d’une qualité presque artistique » circulent à Pigalle.' },
      tetine_canard:        { titre: 'La tétine au canard', texte: 'Tétine en vermeil, héritage de l’arrière-grand-oncle Anatole, un petit canard gravé dessus. Disparue lundi au square Montholon. Firmin hurle depuis.' },
      encre_verte:          { titre: 'De l’encre verte', texte: 'Une encre d’imprimerie verte, grasse, qui sent le solvant. On en trouve partout où passe l’amoureux de Lulu.' },
      caractere_plomb:      { titre: 'Une lettre en plomb', texte: 'Un C majuscule en plomb, gravé à l’envers. Un caractère de typographe. Rien à faire dans un landau.' },
      amoureux_typographe:  { titre: 'Le galant de Lulu', texte: 'Selon Mme Pinto, la concierge : un grand maigre aux mains pleines d’encre, Raymond dit « la Rotative », typographe. Il travaille la nuit.' },
      lulu_raymond:         { titre: 'Lulu et Raymond', texte: 'Lulu fréquente Raymond Pommier, typographe, qui lui écrit des billets doux codés.' },
      tetine_sacoche:       { titre: 'Dans la sacoche', texte: 'Raymond a ramassé la tétine au square et l’a rangée dans sa sacoche de typographe. Elle n’y est plus.' },
      ticket_saxo:          { titre: 'Ticket de vestiaire', texte: 'Ticket n° 13 du vestiaire du Saxo Mou, trouvé dans le square. Raymond y a ses habitudes.' },
      message_raymond:      { titre: 'Le billet doux décodé', texte: '« Ce soir au Saxo Mou, mon canard. » Code de César, décalage de 3. En argot de typo, un canard, c’est un journal.' },
      tuyau_ginette:        { titre: 'Le tuyau de la cousine Odette', texte: 'Au 13, rue de Trévise, une grosse machine fait boum-boum toute la nuit dans la cave. Un monsieur en cape y passe.' },
      billet_canard:        { titre: 'Le canard du filigrane', texte: 'Sur les faux billets de 100 F, un petit canard remplace Corneille dans le filigrane. Le canard de la tétine de Firmin !' },
      carte_baron:          { titre: 'La carte du Baron', texte: '« Baron Hilaire de Saint-Fiacre — Noblesse depuis 1515 ». Un homme très fier d’une date.' },
      adresse_imprimerie:   { titre: 'L’imprimerie clandestine', texte: 'Une presse tourne toute la nuit dans la cave du 13, rue de Trévise.' },
      registre_baron:       { titre: 'Le registre des livraisons', texte: 'Pigalle, les Halles, Marseille, Genève : les faux billets du Baron voyagent loin. Ce n’est pas un atelier, c’est une succursale.' },
      l_editeur:            { titre: 'L’Éditeur', texte: 'Le Baron obéit à un mystérieux patron qui signe « L’É. ». Personne ne sait qui c’est.' }
    },

    objets: {
      cure_dents:       { nom: 'Cure-dents', texte: 'Le substitut officiel des Gitanes. Victor en mâchonne un paquet par jour.' },
      faux_billet:      { nom: 'Un billet de 100 F suspect', texte: 'Neuf, craquant, encore tiède. Corneille a l’air bizarre dans le filigrane.' },
      tetine_plastique: { nom: 'Tétine en plastique', texte: '15 F à la pharmacie de garde. Un canard gravé au canif. Il ressemble à une pomme de terre.' },
      tetine_vermeil:   { nom: 'La tétine en vermeil', texte: 'La vraie. Un peu cabossée, tachée d’encre verte, le petit canard intact. Firmin la réclame.' },
      plaque_canard:    { nom: 'Plaque gravée au canard', texte: 'La plaque de cuivre de la presse, où la tétine a imprimé son canard. Pièce à conviction numéro un.' }
    },

    scenes: {

      /* ================= MATIN : LE BUREAU ================= */

      ch1_bureau_matin: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        musique: 'jour',
        texte: [
          'Paris, octobre 1974. Mon bureau est au-dessus d’une laverie, rue des Martyrs. Quand les machines essorent, mes dossiers dansent le twist. Ça leur fait de l’exercice : ils n’en ont pas beaucoup d’autre.',
          'Je m’appelle Victor Bastille. Détective privé. J’ai arrêté les Gitanes il y a onze jours. Depuis, je mâchonne des cure-dents comme un castor en instance de divorce.',
          { perso: 'ginette', dit: 'Patron, le loyer, c’est vendredi. On est mercredi. Je dis ça, je dis rien.' },
          'Ginette tricote une écharpe qui pourrait faire le tour de la tour Eiffel. Elle tricote quand elle réfléchit, et elle réfléchit tout le temps. C’est elle, le cerveau de l’agence. Moi, je suis l’imperméable.'
        ],
        effets: { objets: ['cure_dents'] },
        choix: [
          { texte: 'Emprunter le Paris Match de Ginette', vers: 'ch1_paris_match' },
          { texte: 'Mettre les pieds sur le bureau et attendre le client', vers: 'ch1_arrivee_duroc' }
        ]
      },

      ch1_paris_match: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        son: 'page',
        texte: [
          'Entre Johnny et la princesse de Monaco, un entrefilet coincé en page 47, comme un ticket de métro dans une semelle :',
          '« PIGALLE : DE FAUX BILLETS DE 100 F CIRCULENT. La Banque de France les juge d’une qualité presque artistique. »',
          { perso: 'ginette', dit: 'Page 47 ? Vous lisez les petits caractères, maintenant ? Vous allez finir par devenir détective.' },
          'Je n’ai pas eu le temps de répondre. L’escalier s’est mis à gémir. Quelqu’un montait en pleurant, et ce n’était pas l’escalier.'
        ],
        effets: { indices: ['article_faux_billets'] },
        suite: 'ch1_arrivee_duroc'
      },

      ch1_arrivee_duroc: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        son: 'bebe',
        texte: [
          'Elle est entrée comme une tempête entre dans un salon de thé : chapeau à voilette, renard autour du cou, et un landau qui hurlait.',
          { perso: 'duroc', dit: 'Monsieur Bastille ! On m’a dit que vous étiez le meilleur. Enfin, le moins cher. Enfin, le seul qui décrochait.' },
          'Madame Duroc. Bourgeoise du 9e, mouchoir brodé, émotions en gros. Dans le landau, un bébé rouge comme une tomate en colère : Firmin, six mois, des poumons de ténor.',
          { perso: 'firmin', dit: 'OUIIIINNN !' },
          { perso: 'duroc', dit: 'Sa tétine ! Sa tétine en vermeil, avec le petit canard gravé, qui était à son arrière-grand-oncle Anatole ! Disparue ! Il hurle depuis trois jours. L’immeuble ne dort plus. Le colonel du troisième a sorti son sabre !' }
        ],
        choix: [
          { texte: 'Exiger 200 F d’avance : la détresse, ça se paie', vers: 'ch1_questions_duroc',
            effets: { ajouter: { argent: 200, reputation: -1 }, drapeaux: ['tarif_fort'] } },
          { texte: 'Accepter les 100 F qu’elle tend en tremblant', vers: 'ch1_questions_duroc',
            effets: { ajouter: { argent: 100 }, drapeaux: ['tarif_normal'] } },
          { texte: 'Refuser l’argent : « Vous me paierez quand Firmin dormira »', vers: 'ch1_questions_duroc',
            effets: { ajouter: { reputation: 2 }, drapeaux: ['tarif_genereux'] } }
        ]
      },

      ch1_questions_duroc: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        texte: [
          { si: { drapeaux: ['tarif_fort'] }, texte: 'Elle a compté deux cents francs en petites coupures, avec la tête qu’on fait chez le dentiste. Ginette m’a regardé comme on regarde un pigeon qui vole le croissant d’un enfant.' },
          { si: { drapeaux: ['tarif_normal'] }, texte: 'Elle a posé un billet de cent francs sur le bureau. Ginette l’a rangé dans la boîte à biscuits avant que je change d’avis. Ou que le propriétaire passe.' },
          { si: { drapeaux: ['tarif_genereux'] }, texte: 'Ginette a laissé tomber une maille. En vingt ans, c’est la deuxième fois. La première, c’était à la Libération.' },
          { perso: 'victor', dit: 'Reprenons. Quand avez-vous vu la tétine pour la dernière fois ?' },
          { perso: 'duroc', dit: 'Lundi ! Lulu, notre nounou, a promené Firmin au square Montholon. Elle est rentrée sans la tétine, avec un sourire niais et les doigts tachés de vert. Cette fille sent la violette et l’encre d’imprimerie !' }
        ],
        effets: { indices: ['tetine_canard'] },
        choix: [
          { texte: 'Filer directement au square Montholon', vers: 'ch1_parc_arrivee' },
          { texte: 'Passer d’abord chez les Duroc, rue Lamartine', vers: 'ch1_appart_duroc' }
        ]
      },

      /* ================= JOUR : CHEZ LES DUROC (détour facultatif) ================= */

      ch1_appart_duroc: {
        lieu: 'Appartement des Duroc, rue Lamartine',
        moment: 'jour',
        illustration: 'appartement_duroc',
        son: 'bebe',
        texte: [
          'L’appartement des Duroc sent la cire, le talc et la nuit blanche. Dans l’escalier, les voisins en robe de chambre ont des cernes jusqu’aux genoux.',
          { perso: 'firmin', dit: 'OUIIIIINNNN !' },
          'Ce bébé ne pleure pas : il déclare la guerre. Si on avait eu Firmin à Verdun, on aurait gagné par K.-O. sonore.',
          { perso: 'duroc', dit: 'Regardez partout ! Mais ne touchez pas aux bibelots.' }
        ],
        choix: [
          { texte: 'Examiner le landau sous toutes ses coutures', vers: 'ch1_appart_poussette' },
          { texte: 'Glisser 10 F à la concierge pour qu’elle bavarde', vers: 'ch1_appart_concierge',
            si: { min: { argent: 10 } }, effets: { ajouter: { argent: -10 } } }
        ]
      },

      ch1_appart_poussette: {
        lieu: 'Appartement des Duroc, rue Lamartine',
        moment: 'jour',
        illustration: 'appartement_duroc',
        son: 'indice',
        texte: [
          'Le landau est un modèle de luxe : chromes, capote en cuir, suspension de DS. Sur la poignée, une trace de doigt. Verte.',
          'Pas vert pomme. Pas vert bouteille. Un vert épais, gras, qui sent le solvant. De l’encre d’imprimerie.',
          'Et coincé dans les ressorts, un petit bout de métal gris : une lettre en plomb, à l’envers. Un C majuscule. Le genre de truc qu’on trouve dans la poche d’un typographe, et nulle part ailleurs.'
        ],
        effets: { indices: ['encre_verte', 'caractere_plomb'] },
        suite: 'ch1_parc_arrivee'
      },

      ch1_appart_concierge: {
        lieu: 'Loge de la concierge, rue Lamartine',
        moment: 'jour',
        illustration: 'appartement_duroc',
        texte: [
          'Madame Pinto, la concierge, a empoché le billet à la vitesse d’un caméléon qui gobe une mouche.',
          { perso: 'concierge', dit: 'La Lulu ? Elle a un galant. Un grand maigre avec un tablier plein d’encre. Il siffle sous les fenêtres à six heures, comme un merle qui aurait fait l’armée.' },
          { perso: 'concierge', dit: 'Raymond, qu’il s’appelle. Typographe. On l’appelle Raymond la Rotative, parce qu’il tourne autour d’elle toute la journée. Et il travaille la nuit, paraît-il. Drôle d’heure pour imprimer quoi que ce soit d’honnête.' }
        ],
        effets: { indices: ['amoureux_typographe'] },
        suite: 'ch1_parc_arrivee'
      },

      /* ================= JOUR : LE SQUARE MONTHOLON ================= */

      ch1_parc_arrivee: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'Le square Montholon, c’est un mouchoir de verdure posé sur le 9e : trois bancs, un kiosque, des marronniers, et environ quatre mille pigeons qui se prennent pour des propriétaires.',
          { perso: 'gardien', dit: 'Une tétine ? Monsieur, ici on trouve de tout. La semaine dernière, un dentier. Il souriait encore.' },
          'Un pigeon gris me fixait depuis le dossier d’un banc. Un regard de receleur. Et quelque chose de brillant dans le bec.'
        ],
        effets: { sauvegarde: true },
        choix: [
          { texte: 'Fouiller le square de fond en comble', vers: 'ch1_parc_fouille' },
          { texte: 'Prendre ce pigeon en filature', vers: 'ch1_pigeon_suspect' }
        ]
      },

      ch1_pigeon_suspect: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'Je me suis approché à pas de loup. Le pigeon s’est approché à pas de pigeon. On s’est jaugés. Deux professionnels.',
          { perso: 'victor', dit: 'Où étais-tu lundi après-midi, entre quatorze et seize heures ?' },
          { perso: 'pigeon', dit: 'Rrrou.' },
          'Alibi en béton. Je lui ai retiré l’objet du bec : une capsule de bière. Il m’a toisé avec mépris, puis il a fait sur mon imper ce que les pigeons font sur les statues. Affaire classée.'
        ],
        effets: { drapeaux: ['pigeon_interroge'] },
        suite: 'ch1_parc_fouille'
      },

      ch1_parc_fouille: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'Le gazon, les bancs, le kiosque, la poubelle municipale. Si la tétine a laissé une trace, elle est ici, quelque part entre deux miettes de pain.'
        ],
        minijeu: {
          id: 'fouille',
          params: {
            decor: 'parc',
            objets: [
              { id: 'mouchoir_vert', nom: 'Mouchoir taché d’encre verte', x: 22, y: 72, r: 7 },
              { id: 'ruban_bleu', nom: 'Ruban bleu de tétine, arraché', x: 42, y: 63, r: 7 },
              { id: 'lettre_plomb', nom: 'Lettre en plomb (un C à l’envers)', x: 63, y: 84, r: 6 },
              { id: 'ticket_saxo', nom: 'Ticket de vestiaire « Saxo Mou n° 13 »', x: 81, y: 58, r: 7 }
            ],
            aTrouver: 3,
            coups: 8,
            indices: ['Regarde au pied des bancs et près du kiosque.', 'Tout ce qui compte est tombé dans la moitié basse du décor.']
          },
          reussite: 'ch1_parc_trouvailles',
          echec: 'ch1_parc_bredouille'
        }
      },

      ch1_parc_trouvailles: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        son: 'indice',
        texte: [
          'Ma récolte : un mouchoir brodé d’un « R », taché d’une encre verte épaisse comme de la crème de menthe. Un ruban bleu arraché, du genre qui retient une tétine de luxe. Une petite lettre en plomb.',
          'Et, sous le kiosque, un ticket de vestiaire : « Le Saxo Mou — n° 13 ».',
          'Un R, de l’encre, du plomb. Soit notre homme est typographe, soit c’est un alphabet qui a mal tourné.'
        ],
        effets: { indices: ['encre_verte', 'caractere_plomb', 'ticket_saxo'], ajouter: { reputation: 1 } },
        suite: 'ch1_lulu_banc'
      },

      ch1_parc_bredouille: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'J’ai retourné le square pendant une heure. Bilan : trois capsules, un gant de dame, une crampe et un regard noir du gardien.',
          { perso: 'gardien', dit: 'Vous cherchez de l’encre verte ? Y en a plein le banc du fond. Le grand maigre qui vient avec la nounou en met partout. J’ai dû repeindre deux fois.' },
          'Au moins, quelqu’un dans ce square fait mon travail.'
        ],
        effets: { indices: ['encre_verte'], ajouter: { fatigue: 1, reputation: -1 } },
        suite: 'ch1_lulu_banc'
      },

      ch1_lulu_banc: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'À onze heures pile, une jeune femme s’est assise sur le banc du fond, avec un landau vide et l’air d’avoir perdu à la fois sa place et son amoureux. Lulu.',
          'Vingt ans, une frange, des yeux de biche qui a vu les phares. Elle sentait la violette. Et, discrètement, l’encre.',
          { perso: 'lulu', dit: 'Madame m’a envoyée « réfléchir à mes fautes ». Alors je réfléchis. Mais je réfléchis mieux assise.' }
        ],
        choix: [
          { texte: 'Lui offrir une glace au kiosque (3 F) et l’écouter', vers: 'ch1_lulu_aveux',
            si: { min: { argent: 3 } }, effets: { ajouter: { argent: -3 }, drapeaux: ['lulu_alliee'] } },
          { texte: 'La cuisiner façon Quai des Orfèvres', vers: 'ch1_interro_lulu' },
          { texte: 'Poser la lettre en plomb sur le banc, sans un mot', vers: 'ch1_lulu_plomb',
            si: { indices: ['caractere_plomb'] } }
        ]
      },

      ch1_interro_lulu: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'J’ai sorti mon regard numéro 4, celui du Quai des Orfèvres. Lulu a reniflé. Attention : une nounou, ça a l’habitude des caprices. Ça peut tenir des heures.'
        ],
        minijeu: {
          id: 'interrogatoire',
          params: {
            suspect: 'Lulu',
            faible: 'gentil',
            tours: 5,
            repliques: {
              gentil: 'Vous êtes gentil, vous… Raymond aussi, il est gentil. Il m’écrit des poèmes en code. Oh, zut.',
              menacant: 'Me criez pas dessus ! Firmin me crie dessus toute la journée, j’ai l’oreille blindée !',
              bluff: 'La police scientifique ? Pour une tétine ? Vous me prenez pour une gourde, ou pour une nounou ?',
              preuve: 'De l’encre ? C’est… du maquillage. Vert. C’est la grande mode à Londres.'
            },
            indices: ['Une nounou en larmes ne craque pas sous les cris.']
          },
          reussite: 'ch1_lulu_aveux',
          echec: 'ch1_lulu_fuite'
        }
      },

      ch1_lulu_plomb: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'J’ai posé la petite lettre en plomb sur le banc, entre nous deux, comme un joueur de poker abat un as. Un as de deux centimètres.',
          'Lulu l’a regardée. Ses lèvres ont tremblé. Puis elle l’a serrée contre son cœur.',
          { perso: 'lulu', dit: 'C’est le C de « Cœur ». Raymond m’en donne un tous les jours. J’en ai quatre-vingt-sept. Bientôt, je pourrai composer une lettre d’amour entière.' },
          'Un détective moins romantique que moi aurait noté : « Suspecte gagnée par la sentimentalité ». J’ai noté : « Suspecte gagnée ».'
        ],
        effets: { drapeaux: ['lulu_alliee'], ajouter: { reputation: 1 } },
        suite: 'ch1_lulu_aveux'
      },

      ch1_lulu_aveux: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          { perso: 'lulu', dit: 'Lundi, Raymond est venu au square. On s’est embrassés derrière le kiosque. Firmin a jeté sa tétine, comme toujours. Raymond l’a ramassée.' },
          { perso: 'lulu', dit: 'Il a dit qu’il allait la faire briller, pour me faire une surprise. Il l’a mise dans sa sacoche. Et depuis, plus de nouvelles. Juste ça, glissé dans le landau.' },
          'Elle m’a tendu une carte de visite d’imprimeur. Au dos, des lettres sans queue ni tête : FH VRLU DX VDAR PRX PRQ FDQDUG.',
          { si: { drapeaux: ['lulu_alliee'] }, texte: 'Elle a ajouté, en reniflant : « Si vous le trouvez, dites-lui que je l’aime. Et que s’il a perdu la tétine, je le tue. »' }
        ],
        effets: { indices: ['lulu_raymond', 'tetine_sacoche'] },
        suite: 'ch1_billet_doux'
      },

      ch1_lulu_fuite: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'Lulu a éclaté en sanglots, empoigné son landau et traversé le square comme une championne de bobsleigh. Les pigeons se sont envolés en applaudissant.',
          'Dans sa fuite, elle a laissé tomber une carte de visite d’imprimeur. Au dos, des lettres sans queue ni tête : FH VRLU DX VDAR PRX PRQ FDQDUG.',
          'Au recto, en tout petit : « R. Pommier, typographe ». Bonjour, Raymond.'
        ],
        effets: { indices: ['lulu_raymond'], ajouter: { reputation: -1 } },
        suite: 'ch1_billet_doux'
      },

      ch1_billet_doux: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        texte: [
          'Un typographe amoureux qui écrit en code. Il ne manquait plus que ça : un Cyrano du plomb.',
          'Les typos ont l’habitude de lire à l’envers et de décaler les lettres. Celui-ci a décalé tout l’alphabet. De combien ? Mystère. Mais un amoureux, ça ne va jamais chercher très loin.'
        ],
        minijeu: {
          id: 'dechiffrage',
          params: {
            message: 'CE SOIR AU SAXO MOU MON CANARD',
            decalage: 3,
            reponse: 'SAXO MOU',
            indices: ['Essaie un petit décalage, entre 1 et 5.', 'Trois, comme les trois mots doux d’un timide.']
          },
          reussite: 'ch1_message_clair',
          echec: 'ch1_message_ginette'
        }
      },

      ch1_message_clair: {
        lieu: 'Square Montholon',
        moment: 'jour',
        illustration: 'parc',
        son: 'indice',
        texte: [
          '« CE SOIR AU SAXO MOU, MON CANARD. »',
          'Le Saxo Mou. Un bar de jazz à Pigalle, où le saxophone est mou, le whisky aussi, et la clientèle encore plus. Raymond y attend Lulu ce soir.',
          'Et « mon canard ». Pour un typo, un canard, c’est un journal. Pour Firmin, c’est une tétine. Pour moi, ce sera peut-être un loyer.'
        ],
        effets: { indices: ['message_raymond'], ajouter: { reputation: 1 } },
        suite: 'ch1_ginette_enigme'
      },

      ch1_message_ginette: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        texte: [
          'Après vingt minutes à compter sur mes doigts, j’ai capitulé. Je suis rentré au bureau et j’ai posé la carte sur le tricot de Ginette.',
          { perso: 'ginette', dit: '« Ce soir au Saxo Mou, mon canard. » Décalage de trois. C’est le code des collégiennes, patron. Ma nièce s’en sert pour ses billets doux. Elle a neuf ans.' },
          'J’ai mâchonné mon cure-dent jusqu’à en faire de la sciure.'
        ],
        effets: { indices: ['message_raymond'], ajouter: { fatigue: 1 } },
        suite: 'ch1_ginette_enigme'
      },

      /* ================= APRÈS-MIDI : LA DEVINETTE DE GINETTE ================= */

      ch1_ginette_enigme: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        texte: [
          'Fin d’après-midi au bureau. En bas, la laverie ronronnait. En haut, je faisais le point, ce qui consiste à fixer le plafond en espérant qu’il réponde.',
          { perso: 'ginette', dit: 'J’ai peut-être quelque chose pour vous, patron. Ma cousine Odette est concierge rue de Trévise. Elle m’a raconté des choses au tricot-club.' },
          { perso: 'victor', dit: 'Quelles choses ?' },
          { perso: 'ginette', dit: 'Ah non. D’abord, une devinette. Si vous trouvez, je parle. Sinon, je tricote. Il faut bien que je m’amuse, avec ce que vous me payez.' }
        ],
        minijeu: {
          id: 'enigme',
          params: {
            question: 'On me plie, on me crie, on m’emballe le poisson. Je sors chaque nuit d’une rotative et, en argot, je fais coin-coin. Qui suis-je ?',
            reponses: [
              'journal', 'un journal', 'le journal',
              'canard', 'un canard', 'le canard',
              'quotidien', 'un quotidien', 'le quotidien',
              'gazette', 'une gazette', 'la gazette',
              'canard enchaine', 'le canard enchaine'
            ],
            indices: [
              'On le lit le matin avec son café.',
              'En argot, on lui donne le nom d’un animal de basse-cour.',
              'Raymond en imprime toute la nuit… et Firmin en a un gravé sur sa tétine.'
            ]
          },
          reussite: 'ch1_ginette_tuyau',
          echec: 'ch1_ginette_boude'
        }
      },

      ch1_ginette_tuyau: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        son: 'indice',
        texte: [
          { perso: 'ginette', dit: 'Un canard ! Bravo, patron. Vous voyez que vous savez lire.' },
          { perso: 'ginette', dit: 'Odette dit qu’au 13, rue de Trévise, toutes les nuits, ça fait boum-boum-boum dans la cave. Une grosse machine. Et un monsieur en cape qui arrive en DS. Elle trouve ça très chic. Moi, je trouve ça louche.' },
          'Une presse dans une cave. Un typographe amoureux. Des billets « presque artistiques ». Mon cure-dent s’est mis à vibrer tout seul.'
        ],
        effets: { indices: ['tuyau_ginette'] },
        suite: 'ch1_preparatifs_nuit'
      },

      ch1_ginette_boude: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        texte: [
          { perso: 'ginette', dit: 'C’était « un canard », patron. Un journal. Bon. Je garde mon tuyau au chaud. Vous le mériterez une autre fois.' },
          'Elle a repris son tricot avec un sourire de sphinx. On ne négocie pas avec un sphinx. Surtout un sphinx qui tient la caisse.'
        ],
        effets: { drapeaux: ['ginette_vexee'] },
        suite: 'ch1_preparatifs_nuit'
      },

      ch1_preparatifs_nuit: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'nuit',
        illustration: 'bureau',
        musique: 'nuit',
        texte: [
          'Le soir est tombé sur la rue des Martyrs comme un rideau de théâtre mal huilé. Les néons de Pigalle s’allumaient un par un, comme des ivrognes qui se réveillent.',
          'J’avais un rendez-vous auquel personne ne m’avait invité. C’est le meilleur genre.',
          { si: { drapeaux: ['pigeon_interroge'] }, texte: 'Seul problème : mon imper portait encore la signature du pigeon du square. Une signature en relief.' },
          { perso: 'ginette', dit: 'Je rentre, patron. Il reste du café froid et des cure-dents neufs. Ne faites pas de bêtises. Enfin, pas trop.' }
        ],
        effets: { sauvegarde: true },
        choix: [
          { texte: 'Enfiler l’imper et descendre vers Pigalle', vers: 'ch1_nuit_pigalle' },
          { texte: 'Passer d’abord l’imper à la laverie, en bas', vers: 'ch1_fin_laverie' },
          { texte: 'Acheter une tétine en plastique (15 F) et la refiler à Mme Duroc. Qui verra la différence ?', vers: 'ch1_fin_fausse_tetine',
            si: { min: { argent: 15 } }, effets: { ajouter: { argent: -15 }, objets: ['tetine_plastique'] } }
        ]
      },

      /* ---------- Mauvaise fin 1 : la laverie ---------- */
      ch1_fin_laverie: {
        lieu: 'La laverie, rue des Martyrs',
        moment: 'nuit',
        illustration: 'rue_martyrs',
        son: 'echec',
        texte: [
          'La laverie était vide. J’ai mis l’imper dans le grand tambour numéro 4, glissé une pièce, et je me suis assis pour attendre. Le ronron. La chaleur. L’odeur de lessive.',
          'Quand j’ai rouvert les yeux, il faisait noir. Monsieur Gaspard, le patron, avait fermé à clé, rideau de fer compris. Il me prend pour un sac de linge oublié depuis des années.',
          'J’ai passé la nuit en bras de chemise, avec un imper propre et une enquête sale. À sept heures, Ginette m’a trouvé endormi sur l’essoreuse.',
          { perso: 'ginette', dit: 'Raymond a disparu, patron. Mais vous sentez la lavande. Firmin, lui, sent toujours la colère.' }
        ],
        fin: {
          type: 'mauvaise',
          titre: 'Programme délicat',
          texte: 'Victor a passé la nuit enfermé dans la laverie. L’imperméable est impeccable ; l’enquête, beaucoup moins.'
        }
      },

      /* ---------- Mauvaise fin 2 : la fausse tétine ---------- */
      ch1_fin_fausse_tetine: {
        lieu: 'Appartement des Duroc, rue Lamartine',
        moment: 'nuit',
        illustration: 'appartement_duroc',
        son: 'bebe',
        texte: [
          'Tétine en plastique, pharmacie de garde. J’y ai gravé un canard au canif. Il ressemblait à une pomme de terre avec un bec. De loin, dans le noir, ça pouvait passer.',
          { perso: 'duroc', dit: 'Vous l’avez retrouvée ! Oh, Monsieur Bastille !' },
          'Firmin a pris la tétine. Il l’a goûtée. Il m’a regardé droit dans l’âme, et l’a recrachée avec une précision de tireur d’élite. En plein dans mon œil.',
          { perso: 'firmin', dit: 'OUIIIIINNNNN !!!' },
          { perso: 'duroc', dit: 'DU PLASTIQUE ?! Imposteur ! Charlatan ! Colonel, votre sabre !' }
        ],
        fin: {
          type: 'mauvaise',
          titre: 'Démasqué par un nourrisson',
          texte: 'On peut tromper un client, une épouse, un commissaire. On ne trompe pas un bébé qui suce du vermeil depuis sa naissance. Victor a descendu l’escalier de la rue Lamartine plus vite qu’il ne l’a jamais monté.'
        }
      },

      /* ================= NUIT : PIGALLE ET LE SAXO MOU ================= */

      ch1_nuit_pigalle: {
        lieu: 'Rue des Martyrs, vers Pigalle',
        moment: 'nuit',
        illustration: 'rue_martyrs',
        musique: 'nuit',
        texte: [
          'Pigalle, la nuit, c’est une boîte de bonbons renversée sur un trottoir mouillé : néons roses, enseignes vertes, et des types qui vous proposent des choses qu’on ne trouve pas chez l’épicier.',
          'Le Saxo Mou était à dix minutes à pied. Ou à deux minutes en taxi, si on a les moyens de rater sa promenade.'
        ],
        choix: [
          { texte: 'Héler un taxi (20 F) pour arriver avant Raymond', vers: 'ch1_taxi',
            si: { min: { argent: 20 } }, effets: { ajouter: { argent: -20 } } },
          { texte: 'Y aller à pied, cure-dent au vent', vers: 'ch1_saxo_entree',
            effets: { ajouter: { fatigue: 1 } } }
        ]
      },

      ch1_taxi: {
        lieu: 'Un taxi, boulevard de Clichy',
        moment: 'nuit',
        illustration: 'voiture',
        texte: [
          { perso: 'chauffeur', dit: 'Le Saxo Mou ? C’est à trois cents mètres, chef. Vous voulez que je passe par Montmartre, pour que ça vaille le coup ?' },
          'Il est passé par Montmartre. Il m’a montré le Sacré-Cœur, deux danseuses du Moulin Rouge et la maison de sa belle-mère. J’ai payé vingt francs pour une visite guidée.',
          'Mais je suis arrivé avant tout le monde. Dans mon métier, ça s’appelle un investissement.'
        ],
        effets: { drapeaux: ['en_avance'] },
        suite: 'ch1_saxo_entree'
      },

      ch1_saxo_entree: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        texte: [
          'Le Saxo Mou : une cave enfumée où la fumée a renoncé à sortir. Un pianiste qui joue les yeux fermés pour ne pas voir l’addition. Et sur la petite scène, Mimi.',
          'Robe rouge, voix de velours râpé. Quand elle chante, les verres arrêtent de tinter par respect.',
          { si: { drapeaux: ['en_avance'] }, texte: 'Raymond n’était pas encore là. Mais au vestiaire pendait déjà une sacoche de cuir tachée de vert, déposée par un coursier « pour M. Pommier ». La dame du vestiaire était partie fumer.' },
          { si: { sansDrapeaux: ['en_avance'] }, texte: 'Au fond, un grand maigre aux mains vertes sirotait un lait-grenadine en surveillant la porte toutes les dix secondes. Raymond la Rotative. Il attendait une Lulu qui ne viendrait pas.' }
        ],
        choix: [
          { texte: 'Jeter un œil dans la sacoche du vestiaire', vers: 'ch1_sacoche',
            si: { drapeaux: ['en_avance'] } },
          { texte: 'Tendre le ticket n° 13 à la dame du vestiaire', vers: 'ch1_sacoche',
            si: { indices: ['ticket_saxo'], sansDrapeaux: ['en_avance'] } },
          { texte: 'Aller parler à Mimi entre deux chansons', vers: 'ch1_mimi' }
        ]
      },

      ch1_sacoche: {
        lieu: 'Le Saxo Mou, vestiaire',
        moment: 'nuit',
        illustration: 'bar_jazz',
        son: 'indice',
        texte: [
          'Une sacoche de typographe, c’est un sac à main pour hommes qui ont des secrets : des pinces, des lettres en plomb, un sandwich au pâté d’avant-hier.',
          'Au fond, un petit écrin vide qui avait gardé la forme exacte d’une tétine, comme un lit défait garde la forme du dormeur.',
          'Et une liasse de billets de 100 F, neufs, encore tièdes, avec un mot : « Pour R. — Nettoyez les rouleaux, mon cher, et que ça brille. — B. » J’en ai emprunté un. Pour la science.'
        ],
        effets: { indices: ['tetine_sacoche'], objets: ['faux_billet'], ajouter: { reputation: 1 } },
        suite: 'ch1_mimi'
      },

      ch1_mimi: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        texte: [
          'Entre deux chansons, Mimi est venue s’accouder au bar. Elle a regardé mon imper, mon cure-dent, et mon air de chien battu qui a retrouvé un os.',
          { perso: 'mimi', dit: 'Toi, mon chou, t’es soit flic, soit détective, soit représentant en aspirateurs. Et t’as pas d’aspirateur.' },
          { perso: 'victor', dit: 'Le grand maigre, là-bas. Raymond. Il paie comment, ses lait-grenadine ?' },
          { perso: 'mimi', dit: 'Ça, c’est une question qui vaut quelque chose. Tout vaut quelque chose, à Pigalle. Même moi. Surtout moi.' }
        ],
        choix: [
          { texte: 'Glisser 50 F sous son verre', vers: 'ch1_mimi_payee',
            si: { min: { argent: 50 } }, effets: { ajouter: { argent: -50 } } },
          { texte: 'Lui raconter l’histoire de Lulu et Raymond', vers: 'ch1_mimi_complice',
            si: { drapeaux: ['lulu_alliee'] } },
          { texte: 'Lui proposer un service plutôt que de l’argent', vers: 'ch1_mimi_service' },
          { texte: 'Sortir le grand jeu : sourire en coin, voix grave', vers: 'ch1_mimi_rateau' }
        ]
      },

      ch1_mimi_payee: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        texte: [
          'Le billet a disparu plus vite qu’un lapin dans un chapeau. Mimi a des doigts de pianiste. Ou de pickpocket. Ou les deux.',
          { perso: 'mimi', dit: 'Ton Raymond paie toujours en billets de 100. Neufs. Tous les soirs. Pour un lait-grenadine à 2 F. Et il a un ami chic, un monsieur en cape qui laisse sa carte partout, comme un chien laisse… enfin, tu vois.' },
          'Elle a posé sur le comptoir un billet de 100 F tout neuf et une carte gravée en lettres d’or : « Baron Hilaire de Saint-Fiacre — Noblesse depuis 1515 ».'
        ],
        effets: { indices: ['carte_baron'], objets: ['faux_billet'] },
        suite: 'ch1_billet_suspect'
      },

      ch1_mimi_complice: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        texte: [
          'Je lui ai raconté Lulu, la violette, les baisers derrière le kiosque, le typographe qui écrit en code. Mimi a écrasé une larme dans son mascara. Ça a fait un petit nuage noir.',
          { perso: 'mimi', dit: 'Des poèmes en code… Le mien, il m’a jamais écrit que des chèques en bois. Range ton argent, mon chou. Celle-là, je te l’offre.' },
          'Elle m’a donné le billet de 100 F que Raymond venait de lui laisser, et une carte dorée qui traînait sous le comptoir : « Baron Hilaire de Saint-Fiacre — Noblesse depuis 1515 ».',
          { perso: 'mimi', dit: 'Le Baron, c’est le patron de ton Raymond. Il vient crâner ici en cape. Il dit que sa famille a chargé à Marignan. À mon avis, elle a chargé des camions.' }
        ],
        effets: { indices: ['carte_baron'], objets: ['faux_billet'], ajouter: { reputation: 1 } },
        suite: 'ch1_billet_suspect'
      },

      ch1_mimi_service: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        texte: [
          { perso: 'mimi', dit: 'Un service ? Tu vois le moustachu au premier rang ? Ça fait trois semaines qu’il m’offre des œillets et me demande en mariage. Fais le fiancé jaloux. Sois crédible.' },
          'Je me suis planté devant lui. J’ai mâchonné mon cure-dent d’un air dangereux. « C’est ma fiancée. » Il s’est levé. Il mesurait deux mètres. Il m’a dit : « Félicitations. » Puis il est parti en pleurant.',
          { perso: 'mimi', dit: 'T’as été parfait, mon chou. Tiens : Raymond m’a payée avec ça, et son patron, le Baron, a oublié ça. Fais-en bon usage.' },
          'Un billet de 100 F tout neuf, et une carte gravée en lettres d’or : « Baron Hilaire de Saint-Fiacre — Noblesse depuis 1515 ».'
        ],
        effets: { indices: ['carte_baron'], objets: ['faux_billet'], ajouter: { fatigue: 1, reputation: 1 } },
        suite: 'ch1_billet_suspect'
      },

      ch1_mimi_rateau: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        son: 'echec',
        texte: [
          { perso: 'victor', dit: 'Une chanteuse comme vous, ça devrait chanter rien que pour moi.' },
          { perso: 'mimi', dit: 'Une chanteuse comme moi, ça demande un cachet. Et un cachet comme toi, ça se prend avec un verre d’eau.' },
          'Elle m’a donné le verre d’eau. Dans la figure. La salle a applaudi plus fort que pour sa chanson.',
          'Pendant que je m’essorais, Raymond a réglé son lait-grenadine avec un billet de 100 F. Je l’ai échangé dans la caisse contre un des miens, avec la discrétion d’un éléphant qui fait du ballet.'
        ],
        effets: { objets: ['faux_billet'], ajouter: { reputation: -1 } },
        suite: 'ch1_billet_suspect'
      },

      ch1_billet_suspect: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        texte: [
          'Un billet de 100 F. Corneille, perruque et col de dentelle, l’air sévère, comme d’habitude. J’ai emprunté un vrai billet au barman pour comparer. Deux Corneille côte à côte, et tous les deux semblaient juger mon imper.',
          'Il y a cinq différences. Il y a toujours cinq différences. C’est une loi, comme la gravité ou le prix du café qui monte.'
        ],
        minijeu: {
          id: 'billets',
          params: {
            differences: 5,
            temps: 60,
            indices: ['Regarde le filigrane, les numéros, les coins et la signature.']
          },
          reussite: 'ch1_billet_canard',
          echec: 'ch1_billet_rate'
        }
      },

      ch1_billet_canard: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        son: 'indice',
        texte: [
          'Je l’ai levé vers la lampe du bar. Sur le vrai, dans le filigrane, il y a Corneille. Sur l’autre, il y avait… un canard. Un petit canard, avec un bec et une aile frisée.',
          'Le même canard que sur la tétine de Firmin.',
          'Tout s’est éclairé d’un coup, comme la laverie quand elle rallume ses néons. La tétine n’avait pas été volée : elle s’était coincée dans une presse. Et depuis, chaque faux billet porte la signature de Firmin.'
        ],
        effets: { indices: ['billet_canard'], ajouter: { reputation: 1 } },
        suite: 'ch1_raymond_part'
      },

      ch1_billet_rate: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        texte: [
          'J’ai regardé les deux billets jusqu’à loucher. Le barman a repris le sien en grognant que ça faisait quarante sous de location.',
          { perso: 'mimi', dit: 'Dis donc, mon chou. Depuis quand Corneille a un bec ?' },
          'Elle tenait mon billet devant la lampe. Dans le filigrane, à la place de Corneille, un petit canard. Le même que sur la tétine de Firmin. La tétine ne s’était pas envolée : elle s’était coincée dans une presse à billets.'
        ],
        effets: { indices: ['billet_canard'], ajouter: { argent: -2, reputation: -1 } },
        suite: 'ch1_raymond_part'
      },

      ch1_raymond_part: {
        lieu: 'Le Saxo Mou, Pigalle',
        moment: 'nuit',
        illustration: 'bar_jazz',
        musique: 'tension',
        texte: [
          'À minuit moins le quart, Raymond a compris que Lulu ne viendrait pas. Il a vidé son lait-grenadine comme on vide son cœur, enfoncé sa casquette, et il est sorti.',
          { si: { indices: ['tetine_sacoche'] }, texte: 'Avec sa sacoche. Celle qui avait si bien gardé la forme d’une tétine.' },
          'Il allait sûrement retrouver sa presse. Et le canard de Firmin.'
        ],
        effets: { sauvegarde: true },
        choix: [
          { texte: 'Le suivre dans la nuit, à vingt pas', vers: 'ch1_filature' },
          { texte: 'Le laisser filer : grâce à Ginette, je sais déjà où il va', vers: 'ch1_cabine',
            si: { indices: ['tuyau_ginette'] }, effets: { drapeaux: ['filature_evitee'] } }
        ]
      },

      ch1_filature: {
        lieu: 'Les rues du 9e',
        moment: 'nuit',
        illustration: 'rue_martyrs',
        son: 'pas',
        texte: [
          'Raymond marchait vite, la tête rentrée dans les épaules, comme un homme qui doit de l’argent à la nuit entière.',
          'Règle numéro un de la filature : quand il se retourne, tu deviens un réverbère. Règle numéro deux : ne jamais ressembler à un réverbère en imperméable.'
        ],
        minijeu: {
          id: 'filature',
          params: {
            duree: 25,
            suspect: 'Raymond',
            indices: ['Quand il ralentit, il va se retourner : fige-toi.']
          },
          reussite: 'ch1_cabine',
          echec: 'ch1_filature_ratee'
        }
      },

      ch1_filature_ratee: {
        lieu: 'Rue Cadet',
        moment: 'nuit',
        illustration: 'rue_martyrs',
        son: 'echec',
        texte: [
          'Au coin de la rue Cadet, Raymond s’est retourné. Je me suis figé. Malheureusement, au milieu de la chaussée, dans les phares d’un taxi qui m’a klaxonné La Marseillaise.',
          'Quand le taxi est passé — il a pris son temps, et le refrain —, Raymond avait disparu. J’étais seul avec un cure-dent cassé et une cabine téléphonique qui me regardait.'
        ],
        effets: { ajouter: { fatigue: 1, reputation: -1 } },
        suite: 'ch1_cabine_perdu'
      },

      ch1_cabine_perdu: {
        lieu: 'Cabine téléphonique, rue Cadet',
        moment: 'nuit',
        illustration: 'cabine_telephone',
        texte: [
          'Une cabine, la nuit, sent toujours la même chose : le tabac froid, la pluie et les mauvaises nouvelles. J’ai fouillé mes poches à la recherche d’un jeton.',
          { si: { indices: ['tuyau_ginette'] }, texte: 'Et puis je me suis souvenu de la cousine Odette, et du boum-boum de la rue de Trévise. Ginette m’avait déjà tout dit. Il suffisait d’écouter.' }
        ],
        choix: [
          { texte: 'Se souvenir du tuyau de Ginette : 13, rue de Trévise', vers: 'ch1_trevise_rue',
            si: { indices: ['tuyau_ginette'] }, effets: { indices: ['adresse_imprimerie'] } },
          { texte: 'Réveiller Ginette et la supplier (30 F de prime de nuit)', vers: 'ch1_cabine_ginette',
            si: { min: { argent: 30 } }, effets: { ajouter: { argent: -30 }, indices: ['tuyau_ginette', 'adresse_imprimerie'] } },
          { texte: 'Appeler le commissaire et avaler son orgueil', vers: 'ch1_cabine_commissaire',
            effets: { ajouter: { reputation: -1 }, drapeaux: ['commissaire_prevenu'], indices: ['adresse_imprimerie'] } }
        ]
      },

      ch1_cabine_ginette: {
        lieu: 'Cabine téléphonique, rue Cadet',
        moment: 'nuit',
        illustration: 'cabine_telephone',
        son: 'telephone',
        texte: [
          { perso: 'ginette', dit: 'Allô ? Il est minuit, patron. À minuit, je suis une citrouille. Une citrouille à trente francs.' },
          { perso: 'ginette', dit: 'Treize, rue de Trévise. La cave. Ma cousine Odette entend boum-boum toute la nuit. Et mettez une écharpe.' },
          'J’ai mis l’écharpe qu’elle m’avait tricotée. Quatre mètres. Je ressemblais à un serpent qui aurait avalé un détective.'
        ],
        suite: 'ch1_trevise_rue'
      },

      ch1_cabine: {
        lieu: 'Rue de Trévise',
        moment: 'nuit',
        illustration: 'cabine_telephone',
        texte: [
          { si: { sansDrapeaux: ['filature_evitee'] }, texte: 'Rue de Trévise. Raymond s’est arrêté devant le numéro 13, a regardé à gauche, à droite, et s’est engouffré sous une porte cochère. Au fond de la cour, une porte de cave.' },
          { si: { drapeaux: ['filature_evitee'] }, texte: 'Pas besoin de suivre Raymond : grâce à la cousine de Ginette, je savais où il allait. Raccourci par la rue Bleue. Je suis arrivé rue de Trévise avant lui, et je l’ai vu entrer au 13.' },
          'Sous mes semelles, à travers les pavés, un battement sourd : boum… boum… boum. Comme un cœur. Un cœur qui imprime des billets.',
          'Au coin de la rue, une cabine téléphonique. Prévenir la police, c’était prudent. Ne prévenir personne, c’était la gloire. Mon portefeuille penchait pour la gloire ; ma colonne vertébrale, pour la prudence.'
        ],
        effets: { indices: ['adresse_imprimerie'] },
        choix: [
          { texte: 'Appeler le commissaire Sabatier', vers: 'ch1_cabine_commissaire',
            effets: { drapeaux: ['commissaire_prevenu'] } },
          { texte: 'Appeler Ginette, pour qu’on sache où chercher le corps', vers: 'ch1_trevise_rue',
            effets: { drapeaux: ['ginette_prevenue'] } },
          { texte: 'Ne prévenir personne : la gloire ne se partage pas', vers: 'ch1_trevise_rue',
            effets: { ajouter: { reputation: 1 } } }
        ]
      },

      ch1_cabine_commissaire: {
        lieu: 'Cabine téléphonique',
        moment: 'nuit',
        illustration: 'cabine_telephone',
        son: 'telephone',
        texte: [
          { perso: 'commissaire', dit: 'Bastille ? À minuit ? Tu as encore perdu tes clés, ou ta dignité ?' },
          'Le commissaire Lucien Sabatier. On a fait l’école de police ensemble. Il en est sorti commissaire ; moi, par la fenêtre. Depuis, il m’aime comme on aime une verrue : avec constance.',
          { perso: 'victor', dit: 'Faux billets de 100 F. Une presse clandestine. Avec un canard dedans.' },
          { perso: 'commissaire', dit: '… Le canard, je l’ai sur mon bureau depuis une semaine. On a repéré une cave au 13, rue de Trévise. Tu n’y touches pas, Bastille. J’arrive avec mes gars. Dans une heure. Ou deux. On finira bien par te prendre.' }
        ],
        suite: 'ch1_trevise_rue'
      },

      /* ================= NUIT FINALE : L’IMPRIMERIE CLANDESTINE ================= */

      ch1_trevise_rue: {
        lieu: '13, rue de Trévise',
        moment: 'nuit',
        illustration: 'imprimerie',
        musique: 'tension',
        texte: [
          { si: { drapeaux: ['ginette_prevenue'] }, texte: 'Ginette avait décroché à la première sonnerie : « Les escrocs qui se croient chics, patron, mettent leur vanité partout. Même dans la combinaison de leur coffre. Cherchez la date dont ils se vantent. » Puis elle avait raccroché pour finir son rang.' },
          { si: { drapeaux: ['commissaire_prevenu'] }, texte: 'Sabatier avait dit « une heure ». Chez Sabatier, une heure, c’est le temps d’un café, d’un croissant et d’une sieste. J’avais de la marge. Ou pas assez.' },
          'La cour du 13 dormait. Sauf la cave. Boum… boum… boum. La porte était en chêne, avec une serrure à trois goupilles. Au-dessus, la verrière d’un vieil atelier qui donnait sûrement sur l’escalier de la cave.',
          'Et dans sa loge, la concierge regardait la télé en bigoudis, le trousseau à portée de main.'
        ],
        effets: { sauvegarde: true },
        choix: [
          { texte: 'Crocheter la serrure de la cave', vers: 'ch1_crochetage' },
          { texte: 'Frapper chez Odette, la cousine de Ginette', vers: 'ch1_concierge_trevise',
            si: { indices: ['tuyau_ginette'] }, effets: { drapeaux: ['odette_amie'] } },
          { texte: 'Soudoyer la concierge (40 F)', vers: 'ch1_concierge_trevise',
            si: { min: { argent: 40 } }, effets: { ajouter: { argent: -40 } } },
          { texte: 'Passer par les toits et la verrière (il faut être en forme)', vers: 'ch1_toits',
            si: { max: { fatigue: 2 } } }
        ]
      },

      ch1_crochetage: {
        lieu: '13, rue de Trévise — porte de la cave',
        moment: 'nuit',
        illustration: 'imprimerie',
        texte: [
          'J’ai sorti mes crochets, cadeau d’un cambrioleur repenti qui m’en devait une. Il s’est repenti en Suisse, avec l’argent.',
          'Trois goupilles. Trois petits ressorts têtus. Il faut les sentir, les écouter, les convaincre. Comme des témoins.'
        ],
        minijeu: {
          id: 'crochetage',
          params: { goupilles: 3, vitesse: 1 },
          reussite: 'ch1_imprimerie_dedans',
          echec: 'ch1_crochetage_rate'
        }
      },

      ch1_crochetage_rate: {
        lieu: '13, rue de Trévise — porte de la cave',
        moment: 'nuit',
        illustration: 'imprimerie',
        texte: [
          'Le crochet a cassé net, avec un petit « tic » qui, dans le silence de la cour, a sonné comme une cymbale.',
          'J’ai tenté le cure-dent. Le cure-dent a cassé aussi. Mon amour-propre a suivi.',
          'Finalement, la porte s’est ouverte toute seule : Raymond sortait vider une corbeille de papier. Je me suis glissé derrière lui, collé au mur comme une affiche électorale. Il ne m’a pas vu. Mais il a senti un courant d’air.'
        ],
        effets: { ajouter: { fatigue: 1 } },
        suite: 'ch1_imprimerie_dedans'
      },

      ch1_concierge_trevise: {
        lieu: 'Loge de la concierge, rue de Trévise',
        moment: 'nuit',
        illustration: 'imprimerie',
        texte: [
          { si: { drapeaux: ['odette_amie'] }, texte: 'Odette m’a ouvert en bigoudis. « Vous êtes le patron de Ginette ? Elle dit que vous êtes un incapable adorable. Entrez donc. » J’ai décidé de le prendre comme un compliment.' },
          { si: { sansDrapeaux: ['odette_amie'] }, texte: 'La concierge a empoché les quarante francs avec un sourire en bigoudis. « Pour ce prix-là, je vous ouvre la cave, le grenier et mon cœur. » Je me suis contenté de la cave.' },
          { perso: 'odette', dit: 'Le monsieur en cape me donne un billet de cent tous les mois pour que je n’entende rien. Mais ses billets sentent l’encre fraîche. L’argent, ça doit sentir le porte-monnaie.' },
          'Elle m’a ouvert la cave avec une clé grosse comme une louche. En silence. Les concierges savent faire le silence : c’est leur deuxième métier.'
        ],
        suite: 'ch1_imprimerie_dedans'
      },

      ch1_toits: {
        lieu: 'Les toits de la rue de Trévise',
        moment: 'nuit',
        illustration: 'toits',
        texte: [
          'Les toits de Paris, la nuit, c’est beau comme une carte postale. Sauf quand on est dedans, accroché à une gouttière, en imper, avec un chat qui vous regarde comme un critique gastronomique.',
          'J’ai rampé sur le zinc jusqu’à la verrière. Elle était entrouverte. Je l’ai ouverte un peu plus. Puis beaucoup plus, parce que je suis passé à travers.',
          'Atterrissage sur une pile de papier à billets vierge. Le meilleur matelas de Paris : il vaut une fortune et il ne grince pas.'
        ],
        effets: { ajouter: { fatigue: 1 }, drapeaux: ['par_les_toits'] },
        suite: 'ch1_imprimerie_dedans'
      },

      ch1_imprimerie_dedans: {
        lieu: 'L’imprimerie clandestine',
        moment: 'nuit',
        illustration: 'imprimerie',
        son: 'presse',
        musique: 'tension',
        texte: [
          'La cave était éclairée comme un bloc opératoire. Au milieu, une presse noire, énorme, qui respirait l’huile et l’encre verte. Boum… boum… À chaque coup, une feuille de billets de 100 F tombait dans un panier.',
          'Et sur chaque billet, dans le filigrane, le petit canard de Firmin. Ce bébé avait désormais sa propre monnaie.',
          'Devant la presse, Raymond la Rotative pleurait dans son tablier.',
          { perso: 'raymond', dit: 'Qui va là ?! Je préviens, je suis armé ! J’ai un composteur !' }
        ],
        choix: [
          { texte: 'Interroger Raymond, les yeux dans les yeux', vers: 'ch1_interro_raymond' },
          { texte: 'Lui dire que Lulu l’aime toujours', vers: 'ch1_raymond_craque',
            si: { drapeaux: ['lulu_alliee'] } }
        ]
      },

      ch1_interro_raymond: {
        lieu: 'L’imprimerie clandestine',
        moment: 'nuit',
        illustration: 'imprimerie',
        texte: [
          'Raymond brandissait son composteur comme un sabre. Il tremblait tellement qu’il aurait pu monter une mayonnaise. Un homme qui tremble, ça parle. Encore faut-il trouver par où le prendre.'
        ],
        minijeu: {
          id: 'interrogatoire',
          params: {
            suspect: 'Raymond la Rotative',
            faible: 'preuve',
            tours: 5,
            repliques: {
              gentil: 'Vous êtes bien aimable. Le Baron aussi était aimable, au début. Après, il m’a fait faire des heures sup.',
              menacant: 'Me menacez pas ! J’ai déjà le Baron qui me menace, la presse qui me menace et Lulu qui me boude. Y a plus de place !',
              bluff: 'Toute la police de Paris dehors ? Ah oui ? Alors pourquoi vous êtes venu tout seul, avec un cure-dent ?',
              preuve: 'Le canard… le canard dans le filigrane… Oh là là. Bon. D’accord. C’est moi qui ai ramassé la tétine. Je voulais juste la faire briller pour Lulu !'
            },
            indices: ['Un typographe croit ce qui est imprimé noir sur blanc. Ou vert sur billet.']
          },
          reussite: 'ch1_raymond_craque',
          echec: 'ch1_raymond_muet'
        }
      },

      ch1_raymond_craque: {
        lieu: 'L’imprimerie clandestine',
        moment: 'nuit',
        illustration: 'imprimerie',
        texte: [
          { perso: 'raymond', dit: 'Lundi, j’ai ramassé la tétine pour la faire briller. Pour Lulu. La nuit, elle est tombée de ma sacoche droit dans la presse. Coincée entre les rouleaux ! Elle a imprimé son canard dans la plaque. Et depuis, paf : un canard sur chaque billet.' },
          { perso: 'raymond', dit: 'Je voulais tout arrêter. Mais le Baron a dit que le canard, c’était « chic ». Un filigrane de luxe, mon cher. Il a mis la tétine dans son coffre. Il dit que le vermeil, ça ne se jette pas.' },
          { perso: 'raymond', dit: 'Le code ? Je sais pas. Mais il répète tout le temps, en se mirant dans la vitre : « Ma noblesse remonte à Marignan, Raymond. » Il a l’année gravée sur ses boutons de manchette.' },
          'Un faussaire vaniteux. Le pire genre. Et le plus pratique.'
        ],
        effets: { indices: ['tetine_sacoche', 'carte_baron'], drapeaux: ['raymond_allie'] },
        suite: 'ch1_coffre_intro'
      },

      ch1_raymond_muet: {
        lieu: 'L’imprimerie clandestine',
        moment: 'nuit',
        illustration: 'imprimerie',
        texte: [
          'Raymond s’est mis à siffloter « Le Temps des cerises » en regardant le plafond. Un mur. Un mur qui siffle.',
          { perso: 'raymond', dit: 'J’ai rien vu, rien entendu. Je suis typographe : je lis tout à l’envers, alors forcément, je comprends rien.' },
          'Mais ses yeux n’arrêtaient pas de filer vers le fond de la cave, vers une porte capitonnée marquée d’un blason. Un homme qui se tait vous montre quand même le chemin. Les yeux, c’est des balances.'
        ],
        effets: { ajouter: { reputation: -1 } },
        suite: 'ch1_coffre_intro'
      },

      ch1_coffre_intro: {
        lieu: 'Le bureau du Baron, au fond de la cave',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        texte: [
          'Derrière la porte capitonnée, un bureau : velours rouge, miroir doré, plaque en laiton « Baron H. de Saint-Fiacre », et un portrait du maître des lieux en armure, peint par quelqu’un qu’on avait payé pour mentir.',
          'Sous le portrait, un blason et une devise : « Toujours premier depuis 1515 ». À côté, un coffre-fort à molette, gros comme un frigo de cantine.',
          { si: { indices: ['carte_baron'] }, texte: 'Sur sa carte de visite aussi : « Noblesse depuis 1515 ». Ce type a une date coincée en travers de la gorge, comme une arête de sole meunière.' },
          { si: { drapeaux: ['ginette_prevenue'] }, texte: 'Je repensais à Ginette : « Cherchez la date dont ils se vantent. »' }
        ],
        minijeu: {
          id: 'coffre',
          params: {
            code: '1515',
            essais: 8,
            indices: [
              'Le Baron est vaniteux : son code parle de lui.',
              'Relis la devise sous le portrait.',
              'Marignan : l’année de sa « noblesse ».'
            ]
          },
          reussite: 'ch1_coffre_ouvert',
          echec: 'ch1_coffre_rate'
        }
      },

      ch1_coffre_ouvert: {
        lieu: 'Le bureau du Baron',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        son: 'succes',
        texte: [
          'Clic. Clic. Clac. La porte s’est ouverte avec un soupir de vieille comtesse.',
          'Dedans : des liasses de faux billets, une bouteille de cognac, un flacon de brillantine… et, sur un coussin de velours, comme un bijou de la Couronne, une petite tétine en vermeil. Avec un canard gravé dessus.',
          'Elle était un peu cabossée, toute tachée d’encre verte, et elle valait plus que tout le reste du coffre. Pour un bébé, en tout cas.'
        ],
        effets: { objets: ['tetine_vermeil'], ajouter: { reputation: 1 }, sauvegarde: true },
        suite: 'ch1_cave_fouille'
      },

      ch1_coffre_rate: {
        lieu: 'Le bureau du Baron',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        texte: [
          'Huit essais. Huit échecs. La molette me narguait comme un croupier de Deauville.',
          'Alors j’ai fait ce que fait tout détective diplômé de l’école de la vie : un grand coup de pied dans le coffre. Le fond, rouillé, est tombé avec un bruit de casserole géante.',
          'Dans le tas, sur un coussin de velours : la tétine en vermeil. Je l’ai empochée. Au loin, une portière de DS a claqué. Quelqu’un avait entendu la casserole.'
        ],
        effets: { objets: ['tetine_vermeil'], drapeaux: ['baron_alerte'], ajouter: { fatigue: 1 }, sauvegarde: true },
        suite: 'ch1_cave_fouille'
      },

      ch1_cave_fouille: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        texte: [
          'J’avais la tétine. J’aurais pu partir. Mais un détective qui repart sans preuves, c’est juste un monsieur qui a volé une tétine dans une cave.',
          { si: { drapeaux: ['baron_alerte'] }, texte: 'Et quelqu’un descendait déjà l’escalier de service. Il fallait faire vite.' }
        ],
        minijeu: {
          id: 'fouille',
          params: {
            decor: 'cave_imprimerie',
            objets: [
              { id: 'registre', nom: 'Registre des livraisons', x: 18, y: 40, r: 8 },
              { id: 'plaque_canard', nom: 'Plaque de cuivre gravée au canard', x: 55, y: 66, r: 7 },
              { id: 'lettre_editeur', nom: 'Lettre signée « L’É. »', x: 78, y: 30, r: 7 },
              { id: 'bouton_manchette', nom: 'Bouton de manchette « 1515 »', x: 34, y: 84, r: 6 },
              { id: 'liasse', nom: 'Liasse de faux billets', x: 86, y: 74, r: 8 }
            ],
            aTrouver: 3,
            coups: 8,
            indices: ['Les étagères, l’établi et le sol près de la presse.']
          },
          reussite: 'ch1_cave_preuves',
          echec: 'ch1_cave_maigre'
        }
      },

      ch1_cave_preuves: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        son: 'indice',
        texte: [
          'Le registre des livraisons : des noms de code, des dates, des quartiers. Pigalle, les Halles, Marseille, Genève. Ce n’était pas un atelier : c’était une succursale.',
          'La plaque de cuivre, avec le canard de Firmin imprimé dedans. Et une lettre sur papier crème : « Cher Baron, doublez la cadence. Le canard est une idée géniale. — L’É. »',
          'L’É. Le Baron avait un patron. Et les patrons, c’est comme les cafards : quand on en voit un, il y en a d’autres derrière le buffet.'
        ],
        effets: { indices: ['registre_baron', 'l_editeur'], objets: ['plaque_canard'], ajouter: { reputation: 1 } },
        suite: 'ch1_baron_arrive'
      },

      ch1_cave_maigre: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        texte: [
          'J’ai retourné des cartons de papier vierge, renversé un pot d’encre verte sur mon pantalon et trouvé une liasse de faux billets. C’est à peu près tout.',
          'Une seule chose intéressante : un bout de lettre déchiré, signé « L’É. ». Le reste avait servi à caler la presse.'
        ],
        effets: { indices: ['l_editeur'], ajouter: { reputation: -1 } },
        suite: 'ch1_baron_arrive'
      },

      ch1_baron_arrive: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        musique: 'tension',
        son: 'porte',
        texte: [
          'Il est entré comme on entre en scène à l’Opéra : cape noire doublée de satin, monocle, canne à pommeau d’argent, moustache cirée en guidon de vélo.',
          { perso: 'le_baron', dit: 'Tiens, tiens. Un rat dans ma cave. Un rat en imperméable. Je suis le Baron Hilaire de Saint-Fiacre, mon cher. Le Baron ne s’abaisse pas : il se penche, avec élégance.' },
          { si: { drapeaux: ['par_les_toits'] }, texte: 'Il a levé les yeux vers la verrière cassée, puis vers moi. « Et en plus, vous entrez par le plafond. Quel manque de savoir-vivre. »' },
          { perso: 'le_baron', dit: 'Rendez-moi ce colifichet. Ce canard est devenu ma signature. Un faussaire sans signature, c’est un vulgaire photocopieur.' }
        ],
        choix: [
          { texte: 'Le flatter pour gagner du temps', vers: 'ch1_baron_flatte' },
          { texte: 'Lui mettre son registre sous le nez', vers: 'ch1_baron_registre',
            si: { indices: ['registre_baron'] } },
          { texte: 'Lui sauter dessus, façon catch à la télé', vers: 'ch1_baron_bagarre' },
          { texte: 'Écouter son offre : « Dix mille francs, mon cher, et vous oubliez tout »', vers: 'ch1_fin_complice' }
        ]
      },

      ch1_baron_flatte: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        texte: [
          { perso: 'victor', dit: 'Baron… cette cape. Ce monocle. Quelle allure. On dirait un portrait de Versailles.' },
          { perso: 'le_baron', dit: 'N’est-ce pas ? On me l’a souvent dit. Surtout moi. Je me le dis tous les matins.' },
          'Il a parlé de lui pendant vingt minutes : son enfance au château (un deux-pièces à Clichy), ses ancêtres à Marignan (en cuisine), son génie de la gravure. Il a fini par trop parler.',
          { perso: 'le_baron', dit: 'Bien sûr, je ne suis qu’un artiste. Celui qui distribue, qui pense, qui décide, c’est l’Éditeur. Oh. Zut. J’ai dit « l’Éditeur ». Oubliez ça, mon cher.' }
        ],
        effets: { drapeaux: ['baron_bavard'], indices: ['l_editeur'] },
        suite: 'ch1_commissaire_arrive'
      },

      ch1_baron_registre: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        texte: [
          { perso: 'victor', dit: 'Pigalle, les Halles, Marseille, Genève. Joli réseau, pour un artiste. La Banque de France va adorer.' },
          'Son monocle est tombé. Il a rebondi deux fois sur le carrelage, puis il a roulé vers la sortie, comme s’il voulait s’enfuir le premier.',
          { perso: 'le_baron', dit: 'Ce registre n’est pas à moi ! Il est à l’Éditeur ! Moi, je ne fais que graver ! Je suis un ARTISTE, mon cher ! On ne met pas les artistes en prison, on les met au musée !' }
        ],
        effets: { ajouter: { reputation: 2 }, drapeaux: ['baron_demasque'] },
        suite: 'ch1_commissaire_arrive'
      },

      ch1_baron_bagarre: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        texte: [
          'J’ai bondi. Le Baron a esquivé avec une pirouette de danseur étoile. J’ai atterri dans un panier de faux billets. Coup de canne sur mon chapeau ; riposte au rouleau de papier.',
          'Pendant tout ce temps, Raymond a continué à faire tourner la presse, par réflexe professionnel. On s’est battus sous une pluie de billets de 100 F, comme dans un rêve de banquier.',
          'À la fin, j’étais emmailloté dans du papier à billets comme une momie de luxe. Et le Baron réajustait son monocle.'
        ],
        effets: { ajouter: { fatigue: 1, reputation: -1 } },
        suite: 'ch1_commissaire_arrive'
      },

      /* ---------- Mauvaise fin 3 : complice ---------- */
      ch1_fin_complice: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        son: 'sirene',
        texte: [
          'Dix mille francs. Le loyer pendant dix ans. Des cure-dents en or massif. J’ai serré la main gantée du Baron. Elle était aussi molle qu’une promesse électorale.',
          'Il m’a payé en billets neufs. Évidemment. Et il a récupéré la tétine au passage : « Ma signature, mon cher. »',
          'Le lendemain, j’ai payé mon loyer avec. Mon propriétaire a levé un billet vers la lampe. Puis il a appelé le commissaire Sabatier, qui est arrivé en sifflotant.',
          { perso: 'commissaire', dit: 'Un canard dans le filigrane, Bastille ? Je t’avais dit qu’on finirait par te prendre. Je ne pensais pas que tu viendrais te livrer tout seul.' }
        ],
        fin: {
          type: 'mauvaise',
          titre: 'Payé en monnaie de canard',
          texte: 'Victor a dormi au dépôt, entre un pickpocket et un mime. Firmin pleure toujours. Et Ginette a juré de ne plus jamais lui tricoter d’écharpe.'
        }
      },

      ch1_commissaire_arrive: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        son: 'sirene',
        texte: [
          'C’est à ce moment-là que les sirènes ont hurlé dans la rue de Trévise. Des sifflets, des bottes, des portières. La cavalerie. En retard, comme toujours, mais avec panache.',
          { si: { drapeaux: ['commissaire_prevenu'] }, texte: 'Sabatier était arrivé pile à l’heure. Pour une fois. Il faudra que je note la date.' },
          { si: { sansDrapeaux: ['commissaire_prevenu'] }, texte: 'Je n’avais prévenu personne. Mais la concierge avait appelé police-secours à cause du vacarme. Les concierges sauvent plus de vies que les pompiers. Et à leur tête : le commissaire Lucien Sabatier, mon meilleur ennemi depuis l’école de police.' },
          { perso: 'commissaire', dit: 'Police ! Que personne ne bouge ! Bastille ?! Évidemment. Dès qu’il y a un désordre à Paris, il y a ton imper au milieu.' }
        ],
        suite: 'ch1_baron_fuite'
      },

      ch1_baron_fuite: {
        lieu: 'La cave de l’imprimerie',
        moment: 'nuit',
        illustration: 'cave_imprimerie',
        texte: [
          'Le Baron a regardé les policiers, puis moi, puis son reflet dans un pot d’encre. Il s’est trouvé beau. Ça l’a rassuré.',
          { perso: 'le_baron', dit: 'Messieurs, ce fut un plaisir. Un Saint-Fiacre ne finit jamais dans le panier à salade ! À bientôt, Bastille !' },
          'Il a tiré sur un cordon de velours. Une trappe s’est ouverte sous ses pieds, et il a disparu, cape au vent, dans les égouts de Paris. La trappe s’est refermée avec un petit bruit de boîte à bijoux.',
          { si: { drapeaux: ['baron_demasque'] }, texte: 'Mais son registre était resté dans mes mains. Sabatier l’a feuilleté en sifflant entre ses dents : « Marseille… Genève… L’É… Bastille, tu viens de me donner du travail pour l’année. »' },
          { perso: 'raymond', dit: 'Est-ce que… est-ce que Lulu va me pardonner ?' }
        ],
        suite: 'ch1_commissariat_aube'
      },

      /* ================= AUBE : DÉNOUEMENT ================= */

      ch1_commissariat_aube: {
        lieu: 'Commissariat du 9e',
        moment: 'jour',
        illustration: 'commissariat',
        texte: [
          'Cinq heures du matin, commissariat du 9e. Café de machine, néon qui grésille, et un inspecteur qui tape ma déposition avec deux doigts, dont un dans le nez.',
          { perso: 'commissaire', dit: 'Raymond s’en tirera avec une amende et un sermon : c’est un amoureux, pas un bandit. Le Baron, par contre… Ce genre de type ne travaille jamais seul. Il y a quelqu’un au-dessus.' },
          { si: { objets: ['plaque_canard'] }, texte: 'J’ai sorti de mon imper la plaque au canard. Sabatier l’a regardée longtemps, comme une photo de vacances qu’il n’aurait pas prises. « Pièce à conviction numéro un. Pas mal, Bastille. Pour un amateur. »' },
          { perso: 'commissaire', dit: 'Rentre chez toi. Et rends cette tétine avant qu’elle finisse sous scellés.' }
        ],
        choix: [
          { texte: 'Réclamer la prime d’indicateur pour les faux billets', vers: 'ch1_retour_duroc',
            si: { min: { reputation: 3 } }, effets: { ajouter: { argent: 100 }, drapeaux: ['prime'] } },
          { texte: 'Lui laisser la plaque au canard, en cadeau de réconciliation', vers: 'ch1_retour_duroc',
            si: { objets: ['plaque_canard'] }, effets: { retirerObjets: ['plaque_canard'], ajouter: { reputation: 1 }, drapeaux: ['sabatier_amadoue'] } },
          { texte: 'Repartir dignement, cure-dent au coin des lèvres', vers: 'ch1_retour_duroc' }
        ]
      },

      ch1_retour_duroc: {
        lieu: 'Appartement des Duroc, rue Lamartine',
        moment: 'jour',
        illustration: 'appartement_duroc',
        musique: 'victoire',
        texte: [
          'Sept heures, rue Lamartine. Tout l’immeuble attendait sur le palier : le colonel avec son sabre, la dame du deuxième en bigoudis, Madame Duroc avec ses cernes. Et Firmin, rouge vif, en plein solo de trompette.',
          'J’ai sorti la tétine de ma poche. Nettoyée, astiquée, le petit canard brillant comme un sou neuf. Un vrai sou, cette fois.',
          { perso: 'firmin', dit: 'OUIIIN… ouin… mmh.' },
          'Le silence est tombé sur l’immeuble comme une couverture sur une cage à perroquet. Le colonel a rengainé. Quelque part, un coq a renoncé à chanter, par politesse.',
          { perso: 'duroc', dit: 'Monsieur Bastille… Vous êtes un ange. Un ange qui sent un peu l’encre, mais un ange.' }
        ],
        effets: { retirerObjets: ['tetine_vermeil'] },
        choix: [
          { texte: 'Accepter le reste de vos honoraires (100 F)', vers: 'ch1_epilogue_bureau', cacherSiImpossible: true,
            si: { drapeaux: ['tarif_normal'] }, effets: { ajouter: { argent: 100 } } },
          { texte: 'Accepter l’enveloppe qu’elle vous tend en pleurant de joie (300 F)', vers: 'ch1_epilogue_bureau', cacherSiImpossible: true,
            si: { drapeaux: ['tarif_genereux'] }, effets: { ajouter: { argent: 300, reputation: 1 } } },
          { texte: 'Rappeler que vous êtes déjà payé, et repartir avec un baiser sur la joue', vers: 'ch1_epilogue_bureau', cacherSiImpossible: true,
            si: { drapeaux: ['tarif_fort'] }, effets: { ajouter: { reputation: 1 } } }
        ]
      },

      ch1_epilogue_bureau: {
        lieu: 'Bureau de Victor, rue des Martyrs',
        moment: 'jour',
        illustration: 'bureau',
        musique: 'victoire',
        texte: [
          'Retour rue des Martyrs. La laverie essorait, mes dossiers dansaient le twist. J’avais dormi zéro heure et j’avais {argent} francs en poche : à Paris, ça s’appelle une bonne journée.',
          { si: { drapeaux: ['pigeon_interroge'] }, texte: 'Sur le rebord de la fenêtre, un pigeon gris me regardait. Le même. Il avait suivi l’enquête de loin. Je lui ai lancé un bout de croissant. Entre professionnels.' },
          { perso: 'ginette', dit: 'Raymond et Lulu se sont réconciliés, patron. Il lui a composé « Pardon » en lettres de plomb, avec un canard sur le i. Ah, et ça, c’est arrivé pour vous ce matin.' },
          'Une enveloppe crème. Dedans, un billet de 100 F tout neuf. Dans le filigrane, à la place de Corneille… un petit canard. Et deux mots en lettres d’imprimerie : « À suivre. — L’É. »',
          'J’ai mâchonné mon cure-dent. Le Baron courait toujours, et au-dessus de lui, quelqu’un tirait les ficelles. Quelqu’un qui aimait les canards. Moi, je commençais à ne plus les aimer du tout.'
        ],
        effets: { indices: ['l_editeur'] },
        fin: {
          type: 'chapitre',
          titre: 'Fin du chapitre 1 — La tétine perdue',
          texte: 'Firmin dort. L’immeuble dort. Paris dort. Mais quelque part, une autre presse tourne… Victor Bastille reviendra dans le chapitre 2.',
          chapitreSuivant: 'ch2'
        }
      }
    }
  });
})();
