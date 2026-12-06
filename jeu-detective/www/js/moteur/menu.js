/* =====================================================================
   L'Œil de Bastille — moteur : MENUS
   ---------------------------------------------------------------------
   - écran titre (néon, pluie, fumée) ;
   - liste des chapitres (verrouillage / rejouer / « Bientôt ») ;
   - options (aussi utilisées en modale depuis la pause) ;
   - crédits.
   Les actions de jeu (nouvelle partie, continuer…) sont dans jeu.js.
   Expose : NOIR.moteur.menu
   ===================================================================== */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};
  var M = NOIR.moteur = NOIR.moteur || {};
  var R, S, el;

  // Quel écran de menu est affiché : 'titre' | 'chapitres' | 'options' | 'credits' | null
  var sousEcran = null;

  function prep() { R = M.rendu; S = M.sauvegarde; el = R.el; }

  /* ---------- en-tête commun des sous-écrans ---------- */
  function ecranMenu(titre, nom, contenu) {
    var retour = el('button', { class: 'bouton-icone', type: 'button', test: 'retour', 'aria-label': 'Retour', surClic: afficherTitre }, R.icone('retour'));
    var racine = el('div', { class: 'ecran-menu ecran-' + nom, test: 'ecran-' + nom }, [
      el('header', { class: 'menu-tete' }, [retour, el('h1', { class: 'menu-titre', texte: titre })]),
      el('div', { class: 'menu-corps' }, contenu)
    ]);
    R.moment('nuit');
    sousEcran = nom;
    R.afficherEcran(racine, 'menu-' + nom);
    return racine;
  }

  /* =================================================================
     Écran titre
     ================================================================= */
  function afficherTitre() {
    prep();
    var J = M.jeu;
    R.moment('nuit');
    var partie = S.lirePartie().partie;
    var peutContinuer = !!(partie && NOIR.chapitres.obtenir(partie.chapitre));

    var icone = R.sur(function () { return NOIR.art.icone(); }, '');
    var pluie = el('div', { class: 'pluie', 'aria-hidden': 'true' }, [
      el('div', { class: 'pluie-couche pluie-1' }), el('div', { class: 'pluie-couche pluie-2' }), el('div', { class: 'pluie-couche pluie-3' })
    ]);
    var fumee = el('div', { class: 'fumee', 'aria-hidden': 'true' }, [el('span'), el('span'), el('span')]);

    function bouton(texte, test, fn, principal) {
      return el('button', { class: 'bouton-menu' + (principal ? ' principal' : ''), type: 'button', test: test, surClic: fn }, el('span', { texte: texte }));
    }

    var boutons = el('nav', { class: 'menu-boutons', 'aria-label': 'Menu principal' }, [
      peutContinuer ? bouton('Continuer', 'menu-continuer', function () { J.continuer(); }, true) : null,
      bouton('Nouvelle partie', 'menu-nouvelle', function () { J.nouvellePartieDemandee(); }, !peutContinuer),
      bouton('Chapitres', 'menu-chapitres', afficherChapitres),
      bouton('Carnet', 'menu-carnet', function () { J.ouvrirCarnet(); }),
      bouton('Options', 'menu-options', afficherOptions),
      bouton('Crédits', 'menu-credits', afficherCredits)
    ]);

    var racine = el('div', { class: 'ecran-titre', test: 'ecran-titre' }, [
      pluie, fumee,
      el('div', { class: 'titre-contenu' }, [
        el('div', { class: 'titre-haut' }, [
          icone ? el('div', { class: 'titre-icone', html: icone }) : null,
          el('p', { class: 'titre-sur', texte: 'Paris, 1974' }),
          el('h1', { class: 'titre-jeu' }, [
            el('span', { class: 'titre-ligne1 neon', texte: 'L’Œil' }),
            el('span', { class: 'titre-ligne2', texte: 'de Bastille' })
          ]),
          el('p', { class: 'titre-sous', texte: 'Un polar à la petite semaine' })
        ]),
        boutons,
        el('p', { class: 'titre-version', test: 'version', texte: 'Version ' + (NOIR.version || '?') })
      ])
    ]);
    sousEcran = 'titre';
    R.afficherEcran(racine, 'menu');
    J.musique('menu');
    return racine;
  }

  /* =================================================================
     Chapitres
     ================================================================= */
  function afficherChapitres() {
    prep();
    var J = M.jeu;
    var liste = NOIR.chapitres.liste();
    var prog = S.lireProgression();
    var cartes = [];
    var maxNumero = 0;

    liste.forEach(function (ch, i) {
      maxNumero = Math.max(maxNumero, Number(ch.numero) || 0);
      var termine = !!prog.termines[ch.id];
      var precedent = liste[i - 1];
      var ouvert = i === 0 || termine || (precedent && !!prog.termines[precedent.id]);
      var etiquette = termine ? 'Terminé' : (ouvert ? 'Disponible' : 'Verrouillé');
      var stats = prog.termines[ch.id];
      var carte = el('button', {
        class: 'carte-chapitre' + (ouvert ? '' : ' verrouille') + (termine ? ' termine' : ''),
        type: 'button', test: 'chapitre', 'aria-disabled': ouvert ? 'false' : 'true',
        data: { chapitre: ch.id, etat: termine ? 'termine' : (ouvert ? 'ouvert' : 'verrouille') }
      }, [
        el('span', { class: 'chapitre-numero', texte: 'Chapitre ' + ch.numero }),
        el('span', { class: 'chapitre-titre', texte: ch.titre || '' }),
        ch.sousTitre ? el('span', { class: 'chapitre-sous', texte: ch.sousTitre }) : null,
        el('span', { class: 'chapitre-etat' }, [
          ouvert ? null : R.icone('cadenas'),
          el('span', { texte: etiquette + (termine && stats && typeof stats.indices === 'number' ? ' · indices ' + stats.indices + '/' + (stats.total || '?') : '') }),
          termine ? el('span', { class: 'chapitre-rejouer', texte: 'Rejouer' }) : null
        ])
      ]);
      carte.addEventListener('click', function () {
        if (!ouvert) {
          carte.classList.remove('secoue'); void carte.offsetWidth; carte.classList.add('secoue');
          R.notifier({ type: 'info', titre: 'Chapitre verrouillé', texte: 'Terminez d’abord le chapitre précédent.' });
          return;
        }
        J.lancerChapitreDemande(ch.id);
      });
      cartes.push(carte);
    });

    if (!liste.length) {
      cartes.push(el('p', { class: 'carnet-vide', texte: 'Aucun chapitre n’est encore arrivé au bureau.' }));
    }
    // Chapitres à venir
    for (var n = maxNumero + 1; n <= Math.max(maxNumero, 0) + 2; n++) {
      cartes.push(el('div', { class: 'carte-chapitre verrouille bientot', test: 'chapitre-bientot', 'aria-disabled': 'true' }, [
        el('span', { class: 'chapitre-numero', texte: 'Chapitre ' + n + ' — Bientôt' }),
        el('span', { class: 'chapitre-titre', texte: n === maxNumero + 1 ? 'L’enquête continue…' : 'Top secret' }),
        el('span', { class: 'chapitre-etat' }, [R.icone('cadenas'), el('span', { texte: 'À paraître' })])
      ]));
    }
    ecranMenu('Chapitres', 'chapitres', el('div', { class: 'liste-chapitres' }, cartes));
  }

  /* =================================================================
     Options (contenu réutilisable : écran ou modale)
     ================================================================= */
  function contenuOptions() {
    prep();
    var J = M.jeu;
    var opts = J.options();

    function changer(cle, valeur) {
      var o = J.options();
      o[cle] = valeur;
      J.appliquerOptions(o);
    }

    // Groupe de boutons à choix unique
    function segments(test, valeurs, courant, cle, apres) {
      var groupe = el('div', { class: 'segments', role: 'radiogroup', test: test });
      valeurs.forEach(function (v) {
        var b = el('button', { class: 'segment' + (v[0] === courant ? ' actif' : ''), type: 'button', role: 'radio', 'aria-checked': v[0] === courant ? 'true' : 'false', data: { valeur: String(v[0]) }, texte: v[1] });
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(groupe.children, function (x) { x.classList.remove('actif'); x.setAttribute('aria-checked', 'false'); });
          b.classList.add('actif');
          b.setAttribute('aria-checked', 'true');
          changer(cle, v[0]);
          if (apres) apres(v[0]);
        });
        groupe.appendChild(b);
      });
      return groupe;
    }

    function curseur(test, cle, libelle) {
      var sortie = el('span', { class: 'option-valeur', texte: Math.round(opts[cle] * 100) + ' %' });
      var input = el('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(opts[cle] * 100)), test: test, 'aria-label': libelle, class: 'curseur' });
      input.addEventListener('input', function () {
        sortie.textContent = input.value + ' %';
        changer(cle, Number(input.value) / 100);
      });
      // petit son d'essai quand on relâche le curseur des sons
      input.addEventListener('change', function () { if (cle === 'sons') R.son('clic'); });
      return el('div', { class: 'option-curseur' }, [input, sortie]);
    }

    function ligne(libelle, controle, aide) {
      return el('div', { class: 'option' }, [
        el('div', { class: 'option-libelle' }, [el('span', { texte: libelle }), aide ? el('small', { texte: aide }) : null]),
        controle
      ]);
    }

    // Aperçu de la vitesse de frappe
    var apercu = el('p', { class: 'apercu-frappe', 'aria-hidden': 'true' });
    var machineApercu = null;
    function montrerApercu(vitesse) {
      if (machineApercu) machineApercu.arreter();
      R.vider(apercu);
      var texte = 'Il pleuvait sur Paris comme si la ville avait une dette envers la Seine.';
      var tape = document.createTextNode('');
      var reste = document.createTextNode(texte);
      var cache = el('span', { class: 'texte-a-venir' });
      cache.appendChild(reste);
      apercu.appendChild(tape);
      apercu.appendChild(cache);
      machineApercu = new R.Machine([{ el: apercu, tape: tape, reste: reste, texte: texte }], R.msParCaractere(vitesse), null);
      machineApercu.demarrer();
    }

    var vib = el('button', { class: 'interrupteur' + (opts.vibrations ? ' actif' : ''), type: 'button', role: 'switch', 'aria-checked': opts.vibrations ? 'true' : 'false', test: 'opt-vibrations' }, el('span', { class: 'interrupteur-bille' }));
    vib.addEventListener('click', function () {
      var on = !J.options().vibrations;
      vib.classList.toggle('actif', on);
      vib.setAttribute('aria-checked', on ? 'true' : 'false');
      changer('vibrations', on);
      if (on && navigator.vibrate) { try { navigator.vibrate(40); } catch (e) { /* rien */ } }
    });

    var effacer = el('button', { class: 'bouton bouton-danger bouton-large', type: 'button', test: 'opt-effacer', texte: 'Effacer la sauvegarde' });
    effacer.addEventListener('click', function () {
      R.confirmer({
        titre: 'Tout effacer ?',
        texte: 'La partie en cours, les points de sauvegarde et la progression des chapitres seront détruits. Les options sont conservées. Pas de retour possible, comme un aveu signé.',
        oui: 'Oui, tout brûler', non: 'Non !', danger: true
      }, function (ok) {
        if (!ok) return;
        J.effacerSauvegarde();
        R.notifier({ type: 'sauvegarde', titre: 'Sauvegarde effacée', texte: 'Le dossier est parti à la chaudière.' });
      });
    });

    var bloc = el('div', { class: 'options' }, [
      ligne('Vitesse du texte', el('div', {}, [
        segments('opt-vitesse', [['lente', 'Lente'], ['normale', 'Normale'], ['rapide', 'Rapide'], ['instantane', 'Instantané']], opts.vitesse, 'vitesse', montrerApercu),
        apercu
      ])),
      ligne('Volume de la musique', curseur('opt-musique', 'musique', 'Volume de la musique')),
      ligne('Volume des sons', curseur('opt-sons', 'sons', 'Volume des sons')),
      ligne('Taille du texte', segments('opt-taille', [['petit', 'Petite'], ['moyen', 'Moyenne'], ['grand', 'Grande']], opts.taille, 'taille')),
      ligne('Difficulté des mini-jeux', segments('opt-difficulte', [[1, 'Facile'], [2, 'Normal'], [3, 'Dur']], opts.difficulte, 'difficulte'), 'Les énigmes restent les mêmes ; les épreuves d’adresse s’adaptent.'),
      ligne('Vibrations', vib),
      el('div', { class: 'option option-danger' }, effacer)
    ]);
    montrerApercu(opts.vitesse);
    return bloc;
  }

  function afficherOptions() {
    prep();
    ecranMenu('Options', 'options', contenuOptions());
  }

  /* =================================================================
     Crédits
     ================================================================= */
  function afficherCredits() {
    prep();
    var roles = [
      ['Scénario', 'L’équipe d’écriture'],
      ['Moteur & interface', 'L’équipe moteur'],
      ['Mini-jeux & énigmes', 'L’équipe des casse-têtes'],
      ['Direction artistique & son', 'L’équipe image et son'],
      ['Android', 'L’équipe Android'],
      ['Assurance qualité', 'L’équipe QA']
    ];
    var contenu = el('div', { class: 'credits' }, [
      el('div', { class: 'credits-icone', html: R.sur(function () { return NOIR.art.icone(); }, '') }),
      el('p', { class: 'credits-titre', texte: 'L’Œil de Bastille' }),
      el('p', { class: 'credits-production', texte: 'Une production de l’équipe' }),
      el('dl', { class: 'credits-roles' }, roles.reduce(function (acc, r) {
        acc.push(el('dt', { texte: r[0] }));
        acc.push(el('dd', { texte: r[1] }));
        return acc;
      }, [])),
      el('p', { class: 'credits-merci', texte: 'Merci à Firmin pour ses pleurs, au pigeon pour sa discrétion, et à vous d’avoir ouvert le dossier.' }),
      el('p', { class: 'credits-note', texte: 'Toute ressemblance avec des faussaires existants serait purement fortuite. Aucun bébé n’a été maltraité pendant l’enquête.' }),
      el('p', { class: 'titre-version', texte: 'Version ' + (NOIR.version || '?') })
    ]);
    ecranMenu('Crédits', 'credits', contenu);
  }

  /* ---------- retour arrière dans les menus ---------- */
  // Renvoie true si on a pu revenir en arrière (sous-écran → titre)
  function retour() {
    if (sousEcran && sousEcran !== 'titre') { afficherTitre(); return true; }
    return false;
  }

  M.menu = {
    afficher: afficherTitre,
    chapitres: afficherChapitres,
    options: afficherOptions,
    credits: afficherCredits,
    contenuOptions: contenuOptions,
    retour: retour,
    sousEcran: function () { return sousEcran; },
    quitter: function () { sousEcran = null; }
  };
})();
