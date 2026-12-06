/* =====================================================================
   L'Œil de Bastille — moteur : JEU (chef d'orchestre)
   ---------------------------------------------------------------------
   - démarrage sur DOMContentLoaded ;
   - parties : nouvelle, continuer, lancer un chapitre, recharger un point ;
   - navigation entre scènes (effets, sauvegarde auto, musique, sons) ;
   - mini-jeux (conteneur plein écran, indices, Réessayer / Passer, repli) ;
   - fins de chapitre et game over ;
   - pause, carnet, options ;
   - bouton retour (NOIR.retour), Échap, popstate ;
   - filet de sécurité : toute erreur est attrapée, jamais d'écran blanc.
   Expose : NOIR.moteur.jeu, NOIR.retour(), NOIR.sauvegarder()
   ===================================================================== */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};
  var M = NOIR.moteur = NOIR.moteur || {};
  var R, S, E;

  // État du contrôleur (pas la partie elle-même, qui est dans J.etat)
  var J = {
    chapitre: null,      // définition du chapitre en cours
    etat: null,          // état de la partie (voir etat.js)
    point: null,         // dernier point de sauvegarde (copie d'état)
    options: null,
    enJeu: false,        // vrai quand une scène / un mini-jeu est affiché
    dernierTick: 0,      // pour le comptage du temps de jeu
    musique: null,       // id de la musique en cours
    session: null,       // mini-jeu en cours
    pret: false
  };

  /* =================================================================
     Outils
     ================================================================= */
  function journal() {
    if (window.console && console.warn) console.warn.apply(console, ['[Bastille]'].concat([].slice.call(arguments)));
  }

  function son(id) { R.son(id); }

  function musique(id) {
    J.musique = id;
    R.sur(function () { NOIR.audio.musique(id); });
  }

  function vibrer(ms) {
    if (!J.options || !J.options.vibrations) return;
    try { if (navigator.vibrate) navigator.vibrate(ms || 30); } catch (e) { /* rien */ }
  }

  function chapitreOrdonne() { return NOIR.chapitres.liste(); }

  // Temps de jeu : on ajoute le temps écoulé depuis le dernier « tick »
  // (plafonné, pour ne pas compter une nuit passée téléphone en veille).
  function tick() {
    var maintenant = Date.now();
    if (J.enJeu && J.etat && J.dernierTick && document.visibilityState !== 'hidden') {
      J.etat.temps += Math.max(0, Math.min(maintenant - J.dernierTick, 5 * 60 * 1000));
    }
    J.dernierTick = maintenant;
  }

  function sauvegarder() {
    if (!J.etat) return false;
    tick();
    J.etat.maj = Date.now();
    return S.ecrirePartie(J.etat, J.point);
  }

  function creerPoint(silencieux) {
    J.point = E.cloner(J.etat);
    if (!silencieux) {
      R.notifier({ type: 'sauvegarde', titre: 'Point de sauvegarde', texte: 'Le dossier est rangé dans le tiroir.' });
    }
  }

  /* =================================================================
     Options
     ================================================================= */
  function appliquerOptions(o, sansEcrire) {
    J.options = o;
    var b = document.body;
    ['petit', 'moyen', 'grand'].forEach(function (t) { b.classList.toggle('taille-' + t, o.taille === t); });
    b.classList.toggle('texte-instantane', o.vitesse === 'instantane');
    R.sur(function () { NOIR.audio.volumes({ musique: o.musique, sons: o.sons }); });
    if (!sansEcrire) S.ecrireOptions(o);
  }

  /* =================================================================
     Notifications d'effets (indices, objets…)
     ================================================================= */
  function notifierEffets(res) {
    if (!res) return;
    var ch = J.chapitre || {};
    var aSonne = false;
    res.indices.forEach(function (id) {
      var d = (ch.indices || {})[id] || {};
      R.notifier({ type: 'indice', titre: 'Nouvel indice !', texte: d.titre || d.nom || id });
      if (!aSonne) { son('indice'); vibrer(25); aSonne = true; }
    });
    res.objets.forEach(function (id) {
      var d = (ch.objets || {})[id] || {};
      R.notifier({ type: 'objet', titre: 'Nouvel objet !', texte: d.nom || d.titre || id });
      if (!aSonne) { son('indice'); aSonne = true; }
    });
  }

  /* =================================================================
     Parties
     ================================================================= */

  // Prépare l'état pour un chapitre et va à sa première scène
  function lancerChapitre(id) {
    var ch = NOIR.chapitres.obtenir(id) || chapitreOrdonne()[0];
    if (!ch) {
      R.notifier({ type: 'erreur', titre: 'Aucun chapitre', texte: 'Le scénario n’est pas encore arrivé au bureau.' });
      return;
    }
    fermerMinijeu();
    R.fermerToutesModales();
    J.chapitre = ch;
    J.etat = E.nouvelEtat(ch);
    J.point = null;
    J.enJeu = true;
    J.dernierTick = Date.now();
    M.menu.quitter();
    R.ecranJeu({ carnet: ouvrirCarnet, pause: ouvrirPause });
    allerA(ch.debut);
    // Le début du chapitre est toujours un point de sauvegarde
    if (!J.point && J.etat) { creerPoint(true); sauvegarder(); }
  }

  // Avec confirmation si une partie existe déjà
  function avecConfirmation(fn) {
    if (S.aUnePartie()) {
      R.confirmer({
        titre: 'Nouvelle enquête ?',
        texte: 'Une enquête est en cours. La remplacer effacera sa progression (les chapitres terminés restent acquis).',
        oui: 'Oui, on recommence', non: 'Non, je garde', danger: true
      }, function (ok) { if (ok) fn(); });
    } else {
      fn();
    }
  }

  function nouvellePartieDemandee() {
    var premier = chapitreOrdonne()[0];
    if (!premier) {
      R.notifier({ type: 'erreur', titre: 'Aucun chapitre', texte: 'Le scénario n’est pas encore arrivé au bureau.' });
      return;
    }
    avecConfirmation(function () { lancerChapitre(premier.id); });
  }

  function lancerChapitreDemande(id) {
    avecConfirmation(function () { lancerChapitre(id); });
  }

  // Reprend la partie sauvegardée
  function continuer() {
    var data = S.lirePartie();
    var p = data.partie;
    if (!p) {
      R.notifier({ type: 'info', titre: 'Rien à continuer', texte: 'Aucune enquête en cours.' });
      return;
    }
    var ch = NOIR.chapitres.obtenir(p.chapitre);
    if (!ch) {
      R.notifier({ type: 'erreur', titre: 'Chapitre introuvable', texte: 'La sauvegarde parle d’un chapitre absent.' });
      return;
    }
    reprendreEtat(ch, p, data.point);
  }

  // Remet un état en jeu sans ré-appliquer les effets de la scène
  function reprendreEtat(ch, etat, point) {
    fermerMinijeu();
    R.fermerToutesModales();
    J.chapitre = ch;
    J.etat = etat;
    J.point = point || null;
    if (!ch.scenes || !ch.scenes[etat.scene]) {
      // Scène disparue (mise à jour du scénario ?) : on se rabat sur le point ou le début
      journal('scène sauvegardée introuvable :', etat.scene);
      if (point && ch.scenes && ch.scenes[point.scene]) {
        J.etat = E.cloner(point);
      } else {
        lancerChapitre(ch.id);
        return;
      }
    }
    J.enJeu = true;
    J.dernierTick = Date.now();
    M.menu.quitter();
    R.ecranJeu({ carnet: ouvrirCarnet, pause: ouvrirPause });
    allerA(J.etat.scene, { effets: false });
  }

  function rechargerPoint() {
    var point = J.point || S.lirePartie().point;
    var ch = point ? NOIR.chapitres.obtenir(point.chapitre) : J.chapitre;
    if (!ch) { allerMenu(); return; }
    if (!point) { lancerChapitre(ch.id); return; }
    var copie = E.cloner(point);
    copie.temps = Math.max(copie.temps, J.etat ? J.etat.temps : 0); // le temps passé reste compté
    reprendreEtat(ch, copie, point);
    R.notifier({ type: 'sauvegarde', titre: 'Retour en arrière', texte: 'On reprend au dernier point de sauvegarde.' });
  }

  function allerMenu() {
    fermerMinijeu();
    R.fermerToutesModales();
    if (J.enJeu) sauvegarder();
    J.enJeu = false;
    M.menu.afficher();
  }

  function effacerSauvegarde() {
    S.effacerPartie();
    S.effacerProgression();
    J.etat = null;
    J.point = null;
    J.chapitre = null;
  }

  /* =================================================================
     Navigation entre scènes
     ================================================================= */
  function aDuTexte(sc) {
    var t = sc.texte;
    if (typeof t === 'string') return !!t;
    return !!(t && t.length);
  }

  // Va à la scène `id`. opts.effets === false : ne pas ré-appliquer les effets
  // d'arrivée (cas d'un chargement de sauvegarde).
  function allerA(id, opts) {
    opts = opts || {};
    try {
      var ch = J.chapitre;
      var sc = ch && ch.scenes && ch.scenes[id];
      if (!sc) throw new Error('Scène introuvable : « ' + id + ' »');
      fermerMinijeu();
      tick();
      J.etat.scene = id;
      J.enJeu = true;

      var moment = sc.moment === 'nuit' ? 'nuit' : 'jour';
      R.moment(moment);

      if (opts.effets !== false && sc.effets) {
        var res = E.appliquer(sc.effets, J.etat);
        notifierEffets(res);
        if (res.sauvegarde && !sc.fin) creerPoint(false);
      }

      // Musique (on ne relance pas la même piste) et son d'arrivée
      var piste = sc.musique || moment;
      if (piste !== J.musique) musique(piste);
      son(sc.son || 'page');

      // Pas de sauvegarde auto sur un game over : « Continuer » ramène juste avant.
      if (!(sc.fin && sc.fin.type === 'mauvaise')) sauvegarder();

      if (sc.fin && !aDuTexte(sc)) { afficherFin(sc); return; }

      if (!R.jeuActif()) R.ecranJeu({ carnet: ouvrirCarnet, pause: ouvrirPause });
      R.majHud(J.etat);
      R.rendreScene({
        id: id, scene: sc, chapitre: ch, etat: J.etat,
        vitesse: R.msParCaractere(J.options.vitesse),
        rappels: {
          choix: function (i) { choisir(sc, i); },
          suite: function () { allerA(sc.suite); },
          minijeu: function () { lancerMinijeu(sc); },
          fin: function () { afficherFin(sc); },
          menu: allerMenu,
          rencontre: function (persoId) { E.rencontrer(J.etat, persoId); }
        }
      });
    } catch (e) {
      journal(e);
      J.enJeu = false;
      R.ecranErreur(e && e.message, allerMenu);
    }
  }

  function choisir(sc, i) {
    try {
      var c = sc.choix[i];
      if (!c) return;
      if (!E.verifier(c.si, J.etat)) return;
      if (c.effets) {
        var res = E.appliquer(c.effets, J.etat);
        notifierEffets(res);
        if (res.sauvegarde) creerPoint(false);
      }
      // petit délai pour laisser voir la fiche choisie (annulé si on a
      // quitté la scène entre-temps, par exemple via la pause → menu)
      var depuis = J.etat.scene, etatAuClic = J.etat;
      setTimeout(function () {
        if (J.enJeu && J.etat === etatAuClic && J.etat.scene === depuis && !J.session) allerA(c.vers);
      }, R.delai(180));
    } catch (e) {
      R.signalerErreur(e);
    }
  }

  /* =================================================================
     Mini-jeux
     ================================================================= */
  var RATES = [
    'Raté. Victor fait semblant d’avoir fait exprès.',
    'Pas cette fois. Même Maigret a eu des lundis.',
    'Échec. Le pigeon sur la gouttière ricane.',
    'Loupé. On respire, on remet son chapeau, on recommence.'
  ];

  function lancerMinijeu(sc) {
    try {
      fermerMinijeu();
      var mj = sc.minijeu || {};
      var def = R.sur(function () { return NOIR.minijeux.obtenir(mj.id); }, null);
      var params = mj.params || {};
      var el = R.el;
      var moment = sc.moment === 'nuit' ? 'nuit' : 'jour';

      var s = {
        sceneId: J.etat.scene, mj: mj, def: def, params: params, moment: moment,
        echecs: 0, run: 0, termine: false, nettoyer: null, indiceVu: 0
      };
      J.session = s;

      var zone = el('div', { class: 'minijeu-zone', test: 'minijeu-zone' });
      var indicesBox = el('div', { class: 'minijeu-indices', test: 'minijeu-indices' });
      var resultat = el('div', { class: 'minijeu-resultat', test: 'minijeu-resultat' });
      // Bouton « Indice » du moteur, sauf si le mini-jeu gère lui-même ses indices
      // (il le signale avec `indicesInternes: true` dans sa définition).
      var indices = (params.indices && params.indices.length && !(def && def.indicesInternes)) ? params.indices : null;
      var boutonAide = null;
      if (indices) {
        boutonAide = el('button', { class: 'bouton bouton-petit bouton-aide', type: 'button', test: 'minijeu-aide' }, [R.icone('ampoule'), el('span', { texte: 'Indice' })]);
        boutonAide.addEventListener('click', function () {
          if (s.indiceVu >= indices.length) return;
          var txt = indices[s.indiceVu];
          s.indiceVu++;
          indicesBox.appendChild(el('p', { class: 'minijeu-indice', texte: 'Indice ' + s.indiceVu + ' : ' + E.interpoler(txt, J.etat) }));
          boutonAide.querySelector('span:last-child').textContent = s.indiceVu >= indices.length ? 'Plus d’indice' : 'Indice (' + s.indiceVu + '/' + indices.length + ')';
          if (s.indiceVu >= indices.length) boutonAide.disabled = true;
        });
      }
      var titre = (def && def.titre) || 'Épreuve mystère';
      var consigne = (def && def.consigne) || '';

      var racine = el('div', { class: 'minijeu-ecran', test: 'minijeu', role: 'dialog', 'aria-label': titre, data: { minijeu: mj.id || '', moment: moment } }, [
        el('header', { class: 'minijeu-entete' }, [
          el('div', { class: 'minijeu-entete-haut' }, [
            el('div', {}, [
              el('p', { class: 'minijeu-sur', texte: 'Épreuve' }),
              el('h2', { class: 'minijeu-titre', texte: titre })
            ]),
            el('div', { class: 'minijeu-actions' }, [
              boutonAide,
              el('button', { class: 'bouton-icone', type: 'button', 'aria-label': 'Pause', test: 'minijeu-pause', surClic: ouvrirPause }, R.icone('pause'))
            ])
          ]),
          consigne ? el('p', { class: 'minijeu-consigne', texte: consigne }) : null,
          indicesBox
        ]),
        zone,
        resultat
      ]);
      s.racine = racine;
      s.zone = zone;
      s.resultat = resultat;
      R.coucheMinijeu().appendChild(racine);
      void racine.offsetWidth;
      racine.classList.add('visible');
      document.body.classList.add('minijeu-actif');
      document.body.setAttribute('data-ecran', 'minijeu');
      musique('tension');
      demarrerManche(s);
    } catch (e) {
      journal(e);
      R.signalerErreur(e);
    }
  }

  // Lance (ou relance) une manche du mini-jeu
  function demarrerManche(s) {
    s.run++;
    s.termine = false;
    var run = s.run;
    var el = R.el;
    // conteneur neuf à chaque manche (aucun écouteur résiduel)
    var conteneur = el('div', { class: 'minijeu-conteneur', test: 'minijeu-conteneur' });
    R.vider(s.zone);
    s.zone.appendChild(conteneur);
    s.resultat.classList.remove('visible');
    R.vider(s.resultat);

    var api = {
      terminer: function (r) {
        if (J.session !== s || s.run !== run || s.termine) return;
        s.termine = true;
        var reussite = !!(r && r.reussite);
        // asynchrone : le mini-jeu finit proprement son propre code d'abord
        setTimeout(function () { finManche(s, reussite, r); }, 0);
      },
      son: function (id) { son(id); },
      vibrer: function (ms) { vibrer(ms); },
      moment: s.moment,
      difficulte: J.options.difficulte
    };

    if (!s.def) { repliMinijeu(conteneur, s, api, 'Ce mini-jeu (« ' + (s.mj.id || '?') + ' ») n’est pas encore arrivé au bureau.'); return; }
    try {
      var ret = s.def.demarrer(conteneur, s.params, api);
      s.nettoyer = typeof ret === 'function' ? ret : null;
    } catch (e) {
      journal('mini-jeu en panne :', s.mj.id, e);
      appelerNettoyer(s);
      R.vider(conteneur);
      repliMinijeu(conteneur, s, api, 'Ce mini-jeu s’est coincé comme une serrure rouillée.');
    }
  }

  // Écran de remplacement : on choisit soi-même l'issue
  function repliMinijeu(conteneur, s, api, message) {
    var el = R.el;
    conteneur.appendChild(el('div', { class: 'minijeu-repli', test: 'minijeu-repli' }, [
      el('p', { texte: message }),
      el('p', { class: 'minijeu-repli-note', texte: 'On fait comme si. Alors, ça s’est bien passé ?' }),
      el('div', { class: 'rangee-boutons' }, [
        el('button', { class: 'bouton bouton-principal', type: 'button', test: 'minijeu-repli-reussir', texte: 'Réussir', surClic: function () { api.terminer({ reussite: true }); } }),
        el('button', { class: 'bouton', type: 'button', test: 'minijeu-repli-echouer', texte: 'Échouer', surClic: function () { api.terminer({ reussite: false }); } })
      ])
    ]));
  }

  function appelerNettoyer(s) {
    if (s && s.nettoyer) {
      var f = s.nettoyer;
      s.nettoyer = null;
      try { f(); } catch (e) { journal('nettoyage du mini-jeu :', e); }
    }
  }

  function finManche(s, reussite) {
    if (J.session !== s) return;
    appelerNettoyer(s);
    var el = R.el;
    R.vider(s.resultat);
    if (reussite) {
      son('succes');
      vibrer(40);
      s.resultat.appendChild(el('div', { class: 'minijeu-verdict reussi', test: 'minijeu-reussi' }, el('span', { class: 'tampon tampon-vert tampon-pose', texte: 'Réussi' })));
      s.resultat.classList.add('visible');
      setTimeout(function () {
        if (J.session !== s) return;
        allerA(s.mj.reussite);
      }, R.delai(900) || 150);
      return;
    }
    s.echecs++;
    son('echec');
    vibrer(80);
    var boutons = [
      el('button', { class: 'bouton bouton-principal bouton-large', type: 'button', test: 'minijeu-reessayer', texte: 'Réessayer', surClic: function () { demarrerManche(s); } })
    ];
    if (s.mj.echec) {
      boutons.push(el('button', { class: 'bouton bouton-large', type: 'button', test: 'minijeu-abandonner', texte: 'Accepter l’échec et continuer', surClic: function () { allerA(s.mj.echec); } }));
    }
    if (s.echecs >= 2) {
      boutons.push(el('button', { class: 'bouton bouton-large bouton-passer', type: 'button', test: 'minijeu-passer', surClic: function () { passerMinijeu(s); } }, [
        el('span', { texte: 'Passer' }), el('small', { texte: 'réputation −1' })
      ]));
    }
    s.resultat.appendChild(el('div', { class: 'minijeu-verdict rate' }, [
      el('span', { class: 'tampon tampon-pose', texte: 'Raté' }),
      el('p', { class: 'minijeu-verdict-texte', texte: RATES[(s.echecs - 1) % RATES.length] }),
      el('div', { class: 'minijeu-verdict-boutons' }, boutons)
    ]));
    s.resultat.classList.add('visible');
  }

  function passerMinijeu(s) {
    if (J.session !== s) return;
    J.etat.vars.reputation = (J.etat.vars.reputation || 0) - 1;
    R.notifier({ type: 'info', titre: 'Épreuve passée', texte: 'Réputation −1. Les collègues jaseront.' });
    allerA(s.mj.reussite);
  }

  function fermerMinijeu() {
    var s = J.session;
    if (!s) return;
    J.session = null;
    appelerNettoyer(s);
    document.body.classList.remove('minijeu-actif');
    if (document.body.getAttribute('data-ecran') === 'minijeu') document.body.setAttribute('data-ecran', 'jeu');
    if (s.racine) {
      var r = s.racine;
      r.classList.remove('visible');
      setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, R.delai(250));
    }
  }

  /* =================================================================
     Fins
     ================================================================= */
  function afficherFin(sc) {
    try {
      var f = sc.fin || {};
      var ch = J.chapitre || {};
      tick();
      fermerMinijeu();
      J.enJeu = false;
      R.fermerToutesModales();
      if (f.type === 'mauvaise') {
        musique(null);
        son('echec');
        vibrer(150);
        R.moment('nuit');
        R.ecranFin({ type: 'mauvaise', titre: E.interpoler(f.titre, J.etat), texte: E.interpoler(f.texte, J.etat) }, {
          recharger: rechargerPoint,
          menu: allerMenu
        });
        return;
      }
      var stats = {
        indices: J.etat.indices.length,
        total: Object.keys(ch.indices || {}).length,
        argent: J.etat.vars.argent,
        reputation: J.etat.vars.reputation,
        temps: J.etat.temps
      };
      S.marquerTermine(ch.id, stats);
      sauvegarder();
      // Chapitre suivant : celui indiqué, sinon le numéro suivant
      var suivant = f.chapitreSuivant ? NOIR.chapitres.obtenir(f.chapitreSuivant) : null;
      if (!suivant) {
        suivant = chapitreOrdonne().filter(function (c) { return Number(c.numero) === Number(ch.numero) + 1; })[0] || null;
      }
      musique('victoire');
      son('succes');
      R.ecranFin({
        type: 'chapitre',
        chapitre: ch.numero ? 'Chapitre ' + ch.numero + (ch.titre ? ' — ' + ch.titre : '') : (ch.titre || ''),
        titre: E.interpoler(f.titre || 'Fin du chapitre', J.etat),
        texte: E.interpoler(f.texte || '', J.etat),
        stats: stats,
        suivant: suivant ? { titre: suivant.titre || ('Chapitre ' + suivant.numero) } : null,
        bientot: 'Chapitre ' + ((Number(ch.numero) || 1) + 1)
      }, {
        menu: allerMenu,
        rejouer: function () { lancerChapitre(ch.id); },
        suivant: function () { if (suivant) lancerChapitre(suivant.id); }
      });
    } catch (e) {
      journal(e);
      R.ecranErreur(e && e.message, allerMenu);
    }
  }

  /* =================================================================
     Pause, carnet, options
     ================================================================= */
  function ouvrirCarnet() {
    if (J.etat && J.chapitre) return R.ouvrirCarnet(J.etat, J.chapitre);
    // depuis le menu : carnet de la partie sauvegardée
    var p = S.lirePartie().partie;
    var ch = p ? NOIR.chapitres.obtenir(p.chapitre) : null;
    return R.ouvrirCarnet(ch ? p : null, ch);
  }

  function ouvrirOptionsModale() {
    return R.modale({ titre: 'Options', contenu: M.menu.contenuOptions(), classe: 'modale-options', test: 'options' });
  }

  var pauseOuverte = null;
  function ouvrirPause() {
    if (pauseOuverte && !pauseOuverte.fermee) return pauseOuverte;
    var el = R.el;
    function action(texte, test, fn, classe) {
      return el('button', { class: 'bouton bouton-large ' + (classe || ''), type: 'button', test: test, texte: texte, surClic: fn });
    }
    var m = R.modale({
      titre: 'Pause',
      classe: 'modale-pause',
      test: 'pause',
      contenu: [
        el('p', { class: 'pause-note', texte: 'Victor allume une cigarette. Il ne fume pas : c’est pour l’ambiance.' }),
        el('div', { class: 'pause-boutons' }, [
          action('Reprendre', 'pause-reprendre', function () { m.fermer(); }, 'bouton-principal'),
          action('Carnet d’enquête', 'pause-carnet', function () { ouvrirCarnet(); }),
          action('Options', 'pause-options', function () { ouvrirOptionsModale(); }),
          action('Revenir au dernier point de sauvegarde', 'pause-recharger', function () {
            R.confirmer({ titre: 'Revenir en arrière ?', texte: 'Tout ce qui s’est passé depuis le dernier point de sauvegarde sera oublié.', oui: 'Revenir', non: 'Annuler' }, function (ok) {
              if (ok) { R.fermerToutesModales(); rechargerPoint(); }
            });
          }),
          action('Menu principal', 'pause-menu', function () { allerMenu(); })
        ]),
        el('p', { class: 'pause-sauvegarde', texte: 'La partie est sauvegardée automatiquement à chaque scène.' })
      ],
      surFermer: function () { pauseOuverte = null; }
    });
    pauseOuverte = m;
    sauvegarder();
    return m;
  }

  /* =================================================================
     Retour arrière (Android, Échap, bouton précédent du navigateur)
     ================================================================= */
  // Renvoie true si l'action a été consommée par le jeu,
  // false si on est sur l'écran titre (l'app peut alors se fermer).
  function retour() {
    try {
      if (R.modaleOuverte()) { R.fermerModale(); return true; }
      var ecran = document.body.getAttribute('data-ecran') || '';
      if (J.session || ecran === 'jeu' || ecran === 'minijeu') { ouvrirPause(); return true; }
      if (ecran === 'fin' || ecran === 'erreur') { allerMenu(); return true; }
      if (M.menu.retour()) return true;
      return false;
    } catch (e) {
      journal(e);
      return false;
    }
  }

  // Dans un navigateur (pas dans la WebView Android, qui appelle NOIR.retour
  // elle-même), on pose une « garde » dans l'historique pour intercepter
  // le bouton Précédent.
  var estWebViewAndroid = /\bwv\b|; wv\)/.test(navigator.userAgent || '') || !!window.AndroidBastille;
  function poserGarde() {
    if (estWebViewAndroid || !window.history || !history.pushState) return;
    try {
      if (!history.state || history.state.bastille !== 'garde') history.pushState({ bastille: 'garde' }, '');
    } catch (e) { /* file:// ou bac à sable : tant pis */ }
  }

  function installerRetour() {
    if (!estWebViewAndroid && window.history && history.replaceState) {
      try { history.replaceState({ bastille: 'base' }, ''); } catch (e) { /* rien */ }
      window.addEventListener('popstate', function () {
        if (retour()) poserGarde();
      });
      // la garde est (re)posée à chaque geste : pushState exige souvent un geste
      document.addEventListener('click', poserGarde, true);
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' || ev.key === 'Esc') { ev.preventDefault(); retour(); return; }
      // Raccourcis clavier : Espace / Entrée pour accélérer, 1-9 pour choisir
      var dansChamp = ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName || '');
      if (dansChamp || R.modaleOuverte() || J.session || document.body.getAttribute('data-ecran') !== 'jeu') return;
      if (/^[1-9]$/.test(ev.key)) {
        var choix = document.querySelectorAll('.scene-sortie.visible .choix');
        var c = choix[Number(ev.key) - 1];
        if (c) { ev.preventDefault(); c.click(); }
      } else if (ev.key === ' ' || ev.key === 'Enter') {
        var scene = document.querySelector('.scene:not(.scene-sortante)');
        if (scene && !scene.classList.contains('texte-fini')) { ev.preventDefault(); scene.click(); }
      }
    });
  }

  /* =================================================================
     Gestes, audio, erreurs, cycle de vie
     ================================================================= */
  function installerGestes() {
    var debloque = false;
    function premierGeste() {
      if (debloque) return;
      debloque = true;
      R.sur(function () { NOIR.audio.debloquer(); });
      // relancer la musique demandée avant le déblocage
      if (J.musique) R.sur(function () { NOIR.audio.musique(J.musique); });
      ['pointerdown', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { document.removeEventListener(t, premierGeste, true); });
    }
    ['pointerdown', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { document.addEventListener(t, premierGeste, true); });

    // Son de clic sur tous les boutons actifs
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (b && !b.disabled && b.getAttribute('aria-disabled') !== 'true') son('clic');
    }, true);
  }

  function installerErreurs() {
    window.addEventListener('error', function (ev) {
      if (!J.pret || !ev || !ev.error) return;
      R.signalerErreur(ev.error);
    });
    window.addEventListener('unhandledrejection', function (ev) {
      if (!J.pret) return;
      R.signalerErreur(ev && ev.reason);
    });
  }

  function installerCycleDeVie() {
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        if (J.enJeu) sauvegarder();
        R.sur(function () { NOIR.audio.musique(null); });
      } else {
        J.dernierTick = Date.now();
        if (J.musique) R.sur(function () { NOIR.audio.musique(J.musique); });
      }
    });
    window.addEventListener('pagehide', function () { if (J.enJeu) sauvegarder(); });
  }

  // Dernier recours si même l'interface ne peut pas se construire
  function secours(e) {
    journal('démarrage impossible', e);
    var app = document.getElementById('app') || document.body;
    app.innerHTML = '';
    var d = document.createElement('div');
    d.className = 'ecran-secours';
    d.setAttribute('data-test', 'ecran-secours');
    var h = document.createElement('h1');
    h.textContent = 'L’Œil de Bastille';
    var p = document.createElement('p');
    p.textContent = 'Le jeu n’a pas pu démarrer. Fermez-le et rouvrez-le ; si ça persiste, effacez les données de l’application.';
    var b = document.createElement('button');
    b.textContent = 'Recharger';
    b.className = 'bouton bouton-principal';
    b.addEventListener('click', function () { location.reload(); });
    d.appendChild(h); d.appendChild(p); d.appendChild(b);
    app.appendChild(d);
  }

  function demarrer() {
    try {
      R = M.rendu; S = M.sauvegarde; E = M.etat;
      if (!R || !S || !E) throw new Error('moteur incomplet');
      R.init();
      appliquerOptions(S.lireOptions(), true);
      installerErreurs();
      installerGestes();
      installerRetour();
      installerCycleDeVie();
      M.menu.afficher();
      J.pret = true;
      document.body.setAttribute('data-pret', 'oui');
    } catch (e) {
      secours(e);
    }
  }

  /* =================================================================
     API publique
     ================================================================= */
  M.jeu = {
    // actions (menu)
    nouvellePartieDemandee: nouvellePartieDemandee,
    lancerChapitreDemande: lancerChapitreDemande,
    lancerChapitre: lancerChapitre,
    continuer: continuer,
    rechargerPoint: rechargerPoint,
    allerMenu: allerMenu,
    ouvrirCarnet: ouvrirCarnet,
    ouvrirPause: ouvrirPause,
    effacerSauvegarde: effacerSauvegarde,
    // options
    options: function () { return E.cloner(J.options || S.lireOptions()); },
    appliquerOptions: function (o) { appliquerOptions(o, false); },
    musique: function (id) { if (id !== J.musique) musique(id); },
    // outils de test / débogage (QA)
    allerA: function (id) { if (J.chapitre) allerA(id); },
    // termine le mini-jeu en cours comme si le joueur l'avait réussi / raté
    terminerMinijeu: function (reussite) {
      var s = J.session;
      if (!s || s.termine) return false;
      s.termine = true;
      finManche(s, !!reussite);
      return true;
    },
    etat: function () { return J.etat ? E.cloner(J.etat) : null; },
    point: function () { return J.point ? E.cloner(J.point) : null; },
    ecran: function () { return document.body.getAttribute('data-ecran') || ''; },
    retour: retour
  };

  // Pour l'application Android : bouton retour et sauvegarde à la mise en veille
  NOIR.retour = retour;
  NOIR.sauvegarder = function () { try { return J.enJeu ? sauvegarder() : true; } catch (e) { return false; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})();
