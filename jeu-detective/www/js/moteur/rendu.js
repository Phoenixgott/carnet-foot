/* =====================================================================
   L'Œil de Bastille — moteur : RENDU (DOM)
   ---------------------------------------------------------------------
   - outils DOM (el), pictogrammes SVG ;
   - écrans avec fondu enchaîné, fenêtres modales empilées, confirmations ;
   - notifications animées (« Nouvel indice ! ») ;
   - machine à écrire (paragraphe par paragraphe, toucher = tout afficher) ;
   - écran de jeu : HUD, en-tête de scène, texte, bulles, sorties ;
   - carnet d'enquête (indices, objets, personnages) ;
   - écran de fin de chapitre / game over.
   La logique (navigation, sauvegarde…) est dans jeu.js : ici on ne fait
   qu'afficher et appeler les fonctions de rappel fournies.
   Expose : NOIR.moteur.rendu
   ===================================================================== */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};
  var M = NOIR.moteur = NOIR.moteur || {};
  var R = M.rendu = {};

  /* =================================================================
     Outils DOM
     ================================================================= */

  // el('button', { class: 'x', texte: 'Ok', test: 'ok', surClic: fn }, [enfants])
  function el(tag, attrs, enfants) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') e.className = v;
        else if (k === 'texte') e.textContent = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'test') e.setAttribute('data-test', v);
        else if (k === 'surClic') e.addEventListener('click', v);
        else if (k === 'data') Object.keys(v).forEach(function (d) { e.setAttribute('data-' + d, v[d]); });
        else e.setAttribute(k, v === true ? '' : v);
      });
    }
    ajouterEnfants(e, enfants);
    return e;
  }

  function ajouterEnfants(e, enfants) {
    if (enfants === null || enfants === undefined) return;
    if (Object.prototype.toString.call(enfants) !== '[object Array]') enfants = [enfants];
    enfants.forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
  }

  function vider(e) { while (e && e.firstChild) e.removeChild(e.firstChild); }

  // Appelle une fonction d'un autre agent (art, audio) sans jamais planter
  function sur(fn, repli) {
    try { var r = fn(); return (r === undefined || r === null) ? repli : r; } catch (e) {
      if (window.console) console.warn('[Bastille]', e);
      return repli;
    }
  }

  function son(id) { sur(function () { NOIR.audio.son(id); }); }

  var mouvementReduit = false;
  try { mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* rien */ }
  function delai(ms) { return mouvementReduit ? 0 : ms; }

  /* =================================================================
     Pictogrammes (SVG inline, couleur = currentColor)
     ================================================================= */
  function svg(corps, vb) {
    return '<svg class="picto" viewBox="' + (vb || '0 0 24 24') + '" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + corps + '</svg>';
  }
  var ICONES = {
    cadenas: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    soleil: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    lune: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
    carnet: svg('<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z"/><path d="M5 19a2 2 0 0 1 2-2h12"/><path d="M9 7h6M9 11h4"/>'),
    pause: svg('<path d="M9 5v14M15 5v14"/>'),
    piece: svg('<circle cx="12" cy="12" r="9"/><path d="M14.5 8.5h-3a2 2 0 0 0 0 4h1a2 2 0 0 1 0 4h-3M12 6.5v2M12 16.5v1.5"/>'),
    etoile: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    fermer: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    retour: svg('<path d="M15 18l-6-6 6-6"/>'),
    loupe: svg('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'),
    horloge: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    dossier: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    objet: svg('<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>'),
    ampoule: svg('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
    fleche: svg('<path d="M5 12h14M13 6l6 6-6 6"/>')
  };
  function icone(nom) { return el('span', { class: 'icone', html: ICONES[nom] || '' }); }

  /* =================================================================
     Couches : écrans, mini-jeu, modales, notifications
     ================================================================= */
  var app, coucheEcrans, coucheMinijeu, coucheModales, coucheToasts;
  var ecranCourant = null;

  R.init = function () {
    app = document.getElementById('app') || document.body.appendChild(el('div', { id: 'app' }));
    vider(app);
    coucheEcrans = app.appendChild(el('div', { class: 'couche-ecrans' }));
    coucheMinijeu = app.appendChild(el('div', { class: 'couche-minijeu' }));
    coucheModales = app.appendChild(el('div', { class: 'couche-modales' }));
    coucheToasts = app.appendChild(el('div', { class: 'couche-toasts', 'aria-live': 'polite' }));
  };

  // Remplace l'écran courant par `nouvel` avec un fondu enchaîné.
  R.afficherEcran = function (nouvel, nom) {
    var ancien = ecranCourant;
    nouvel.classList.add('ecran', 'ecran-entree');
    coucheEcrans.appendChild(nouvel);
    ecranCourant = nouvel;
    document.body.setAttribute('data-ecran', nom || '');
    // forcer le reflow avant de lancer la transition
    void nouvel.offsetWidth;
    nouvel.classList.remove('ecran-entree');
    if (ancien && ancien !== nouvel) {
      ancien.classList.add('ecran-sortie');
      setTimeout(function () { if (ancien.parentNode) ancien.parentNode.removeChild(ancien); }, delai(350));
    }
    return nouvel;
  };

  R.ecranCourant = function () { return ecranCourant; };
  R.coucheMinijeu = function () { return coucheMinijeu; };

  // Ambiance jour / nuit sur <body>
  R.moment = function (moment) {
    var b = document.body;
    b.classList.toggle('moment-nuit', moment === 'nuit');
    b.classList.toggle('moment-jour', moment !== 'nuit');
  };

  /* ---------- modales empilées ---------- */
  var pile = [];

  // options : { titre, contenu (nœud), classe, test, fermable (défaut true), surFermer }
  R.modale = function (o) {
    o = o || {};
    var fermable = o.fermable !== false;
    var boite = el('div', { class: 'modale ' + (o.classe || ''), role: 'dialog', 'aria-modal': 'true', test: o.test || 'modale' });
    var fond = el('div', { class: 'modale-fond' }, boite);
    var entree = { el: fond, fermable: fermable, surFermer: o.surFermer, fermee: false };
    entree.fermer = function (silencieux) { fermerEntree(entree, silencieux); };

    if (o.titre || fermable) {
      var tete = el('div', { class: 'modale-tete' });
      if (o.titre) tete.appendChild(el('h2', { class: 'modale-titre', texte: o.titre }));
      if (fermable) {
        var x = el('button', { class: 'bouton-icone modale-fermer', type: 'button', 'aria-label': 'Fermer', test: 'fermer', surClic: function () { entree.fermer(); } });
        x.appendChild(icone('fermer'));
        tete.appendChild(x);
      }
      boite.appendChild(tete);
    }
    var corps = el('div', { class: 'modale-corps' });
    ajouterEnfants(corps, o.contenu);
    boite.appendChild(corps);
    entree.corps = corps;

    if (fermable) {
      fond.addEventListener('click', function (ev) { if (ev.target === fond) entree.fermer(); });
    }
    coucheModales.appendChild(fond);
    pile.push(entree);
    // les notifications en cours ne doivent pas masquer la fenêtre
    if (coucheToasts) vider(coucheToasts);
    void fond.offsetWidth;
    fond.classList.add('visible');
    // focus sur le premier bouton pour le clavier
    setTimeout(function () {
      var b = boite.querySelector('.modale-corps button, .modale-corps input, button');
      if (b && b.focus) { try { b.focus({ preventScroll: true }); } catch (e) { /* rien */ } }
    }, 30);
    return entree;
  };

  function fermerEntree(entree, silencieux) {
    if (entree.fermee) return;
    entree.fermee = true;
    var i = pile.indexOf(entree);
    if (i >= 0) pile.splice(i, 1);
    entree.el.classList.remove('visible');
    entree.el.classList.add('sortie');
    setTimeout(function () { if (entree.el.parentNode) entree.el.parentNode.removeChild(entree.el); }, delai(250));
    if (!silencieux && typeof entree.surFermer === 'function') {
      try { entree.surFermer(); } catch (e) { R.signalerErreur(e); }
    }
  }

  R.modaleOuverte = function () { return pile.length > 0; };

  // Ferme la modale du dessus (si elle est fermable). Renvoie true si une modale était ouverte.
  R.fermerModale = function () {
    if (!pile.length) return false;
    var top = pile[pile.length - 1];
    if (top.fermable) top.fermer();
    return true;
  };

  R.fermerToutesModales = function () {
    pile.slice().forEach(function (m) { m.fermer(true); });
  };

  // Boîte de confirmation : cb(true|false)
  R.confirmer = function (o, cb) {
    var repondu = false;
    function repondre(v) {
      if (repondu) return;
      repondu = true;
      m.fermer(true);
      if (cb) cb(v);
    }
    var contenu = [
      el('p', { class: 'confirmer-texte', texte: o.texte || '' }),
      el('div', { class: 'rangee-boutons' }, [
        el('button', { class: 'bouton ' + (o.danger ? 'bouton-danger' : 'bouton-principal'), type: 'button', test: 'confirmer-oui', texte: o.oui || 'Oui', surClic: function () { repondre(true); } }),
        el('button', { class: 'bouton', type: 'button', test: 'confirmer-non', texte: o.non || 'Annuler', surClic: function () { repondre(false); } })
      ])
    ];
    var m = R.modale({ titre: o.titre || 'Vraiment ?', contenu: contenu, classe: 'modale-confirmer', test: 'confirmation', surFermer: function () { if (!repondu) { repondu = true; if (cb) cb(false); } } });
    return m;
  };

  /* ---------- notifications ---------- */

  // o : { titre, texte, type: 'indice'|'objet'|'info'|'sauvegarde'|'erreur', duree }
  R.notifier = function (o) {
    if (!coucheToasts) return;
    var type = o.type || 'info';
    var ic = { indice: 'loupe', objet: 'objet', sauvegarde: 'dossier', erreur: 'fermer', info: 'ampoule' }[type] || 'ampoule';
    var t = el('div', { class: 'toast toast-' + type, test: 'notification', data: { type: type }, role: 'status' }, [
      icone(ic),
      el('div', { class: 'toast-corps' }, [
        el('strong', { class: 'toast-titre', texte: o.titre || '' }),
        o.texte ? el('span', { class: 'toast-texte', texte: o.texte }) : null
      ])
    ]);
    coucheToasts.appendChild(t);
    // au-delà de 3 notifications, on retire les plus anciennes
    while (coucheToasts.children.length > 3) coucheToasts.removeChild(coucheToasts.firstChild);
    void t.offsetWidth;
    t.classList.add('visible');
    var duree = o.duree || 2800;
    function retirer() {
      t.classList.remove('visible');
      t.classList.add('sortie');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, delai(400));
    }
    setTimeout(retirer, duree);
  };

  // Affiche une erreur non bloquante (jamais d'écran blanc)
  R.signalerErreur = function (e) {
    if (window.console) console.error('[Bastille]', e);
    R.notifier({ type: 'erreur', titre: 'Un pépin dans le dossier', texte: 'Le jeu continue, mais quelque chose a coincé.', duree: 3500 });
  };

  /* =================================================================
     Machine à écrire
     ================================================================= */
  // items : [{ el, tape: TextNode, reste: TextNode, texte, surDebut }]
  function Machine(items, msParCar, surFin) {
    this.items = items;
    this.ms = msParCar;
    this.surFin = surFin;
    this.i = 0;
    this.fini = false;
    this.minuterie = null;
    this.raf = null;
  }
  Machine.prototype.demarrer = function () {
    if (this.ms <= 0 || !this.items.length) { this.toutAfficher(); return; }
    this.suivant();
  };
  Machine.prototype.annulerMinuteries = function () {
    if (this.minuterie) clearTimeout(this.minuterie);
    if (this.raf && window.cancelAnimationFrame) window.cancelAnimationFrame(this.raf);
    this.minuterie = this.raf = null;
  };
  Machine.prototype.suivant = function () {
    var self = this;
    if (self.fini) return;
    if (self.i >= self.items.length) { self.terminer(); return; }
    var it = self.items[self.i];
    it.el.classList.remove('a-venir');
    if (it.surDebut) it.surDebut();
    var debut = Date.now();
    var n = it.texte.length;
    function pas() {
      if (self.fini) return;
      var k = Math.floor((Date.now() - debut) / self.ms);
      if (k >= n) {
        it.tape.nodeValue = it.texte;
        it.reste.nodeValue = '';
        self.i++;
        // petite respiration entre deux paragraphes
        self.minuterie = setTimeout(function () { self.suivant(); }, Math.min(320, self.ms * 14));
        return;
      }
      it.tape.nodeValue = it.texte.slice(0, k);
      it.reste.nodeValue = it.texte.slice(k);
      self.raf = (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(pas);
    }
    pas();
  };
  // Toucher l'écran : tout le texte de la scène apparaît d'un coup
  Machine.prototype.toutAfficher = function () {
    this.annulerMinuteries();
    this.items.forEach(function (it) {
      it.el.classList.remove('a-venir');
      it.tape.nodeValue = it.texte;
      it.reste.nodeValue = '';
    });
    this.terminer();
  };
  Machine.prototype.terminer = function () {
    if (this.fini) return;
    this.fini = true;
    this.annulerMinuteries();
    if (this.surFin) this.surFin();
  };
  // Quitter la scène : on arrête sans rappel
  Machine.prototype.arreter = function () {
    this.fini = true;
    this.annulerMinuteries();
  };
  R.Machine = Machine;

  var VITESSES_MS = { lente: 42, normale: 24, rapide: 10, instantane: 0 };
  R.msParCaractere = function (vitesse) {
    var v = VITESSES_MS[vitesse];
    if (v === undefined) v = VITESSES_MS.normale;
    return mouvementReduit && v > 0 ? Math.min(v, 10) : v;
  };

  // Crée un élément « tapable » : le reste du texte est déjà en place mais
  // invisible, ce qui évite que les mots sautent de ligne pendant la frappe.
  function tapable(classe, texte, tagName) {
    var e = el(tagName || 'p', { class: classe });
    var tape = document.createTextNode('');
    var reste = document.createTextNode(texte);
    var invisible = el('span', { class: 'texte-a-venir', 'aria-hidden': 'true' });
    invisible.appendChild(reste);
    e.appendChild(tape);
    e.appendChild(invisible);
    return { el: e, tape: tape, reste: reste, texte: texte };
  }

  /* =================================================================
     Écran de jeu : HUD + scène
     ================================================================= */
  var jeu = null; // références de l'écran de jeu courant

  // rappels : { carnet(), pause() }
  R.ecranJeu = function (rappels) {
    var argent = el('span', { class: 'hud-valeur', test: 'hud-argent' });
    var reput = el('span', { class: 'hud-valeur', test: 'hud-reputation' });
    var hud = el('header', { class: 'hud' }, [
      el('div', { class: 'hud-stats' }, [
        el('div', { class: 'hud-pastille', title: 'Argent' }, [icone('piece'), argent]),
        el('div', { class: 'hud-pastille', title: 'Réputation' }, [icone('etoile'), reput])
      ]),
      el('div', { class: 'hud-actions' }, [
        el('button', { class: 'bouton-hud', type: 'button', test: 'hud-carnet', 'aria-label': 'Carnet d’enquête', surClic: rappels.carnet }, [icone('carnet'), el('span', { class: 'hud-libelle', texte: 'Carnet' })]),
        el('button', { class: 'bouton-hud', type: 'button', test: 'hud-pause', 'aria-label': 'Pause', surClic: rappels.pause }, [icone('pause')])
      ])
    ]);
    var defile = el('main', { class: 'scene-defile' });
    var racine = el('div', { class: 'ecran-jeu' }, [hud, defile]);
    jeu = { racine: racine, argent: argent, reput: reput, defile: defile, machine: null, valeurs: {} };
    R.afficherEcran(racine, 'jeu');
    return jeu;
  };

  R.jeuActif = function () { return !!(jeu && jeu.racine.parentNode && ecranCourant === jeu.racine); };

  function formaterReput(n) { return (n > 0 ? '+' : '') + n; }

  // Met à jour le HUD ; fait clignoter les valeurs qui ont changé.
  R.majHud = function (etat) {
    if (!jeu) return;
    var a = etat.vars.argent, r = etat.vars.reputation;
    function maj(noeud, cle, valeur, texte) {
      var ancien = jeu.valeurs[cle];
      noeud.textContent = texte;
      if (ancien !== undefined && ancien !== valeur) {
        var p = noeud.parentNode;
        p.classList.remove('hausse', 'baisse');
        void p.offsetWidth;
        p.classList.add(valeur > ancien ? 'hausse' : 'baisse');
        var d = valeur - ancien;
        var bulle = el('span', { class: 'hud-delta', texte: (d > 0 ? '+' : '−') + Math.abs(d) });
        p.appendChild(bulle);
        setTimeout(function () { if (bulle.parentNode) bulle.parentNode.removeChild(bulle); }, 1400);
      }
      jeu.valeurs[cle] = valeur;
    }
    maj(jeu.argent, 'argent', a, a + ' F');
    maj(jeu.reput, 'reputation', r, formaterReput(r));
  };

  /* ---------- rendu d'une scène ---------- */

  // o : { id, scene, chapitre, etat, vitesse, rappels: { choix(i), suite(), minijeu(), fin(), rencontre(persoId) } }
  R.rendreScene = function (o) {
    if (!jeu) return;
    var ancienne = jeu.defile.querySelector('.scene');
    if (jeu.machine) jeu.machine.arreter();

    var sc = o.scene, ch = o.chapitre, etat = o.etat;
    var moment = sc.moment === 'nuit' ? 'nuit' : 'jour';
    var persos = ch.personnages || {};
    var E = M.etat;

    // ---- en-tête : illustration + lieu + jour/nuit
    var illu = sc.illustration ? sur(function () { return NOIR.art.scene(sc.illustration, moment); }, '') : '';
    var entete = el('div', { class: 'scene-entete' + (illu ? '' : ' sans-illustration') }, [
      illu ? el('div', { class: 'scene-illustration', html: illu }) : null,
      el('div', { class: 'scene-lieu', test: 'scene-lieu' }, [
        el('span', { class: 'scene-moment', title: moment === 'nuit' ? 'Nuit' : 'Jour' }, [icone(moment === 'nuit' ? 'lune' : 'soleil'), el('span', { texte: moment === 'nuit' ? 'Nuit' : 'Jour' })]),
        el('span', { class: 'scene-lieu-nom', texte: E.interpoler(sc.lieu || '', etat) })
      ])
    ]);

    // ---- paragraphes
    var zoneTexte = el('div', { class: 'scene-texte', test: 'scene-texte' });
    var items = [];
    var textes = sc.texte;
    if (typeof textes === 'string') textes = [textes];
    if (Object.prototype.toString.call(textes) !== '[object Array]') textes = [];

    textes.forEach(function (p) {
      if (p === null || p === undefined) return;
      if (typeof p === 'string') {
        var t = tapable('paragraphe a-venir', E.interpoler(p, etat));
        t.surDebut = function () { son('machine'); };
        zoneTexte.appendChild(t.el);
        items.push(t);
        return;
      }
      if (typeof p !== 'object') return;
      if (p.si && !E.verifier(p.si, etat)) return;
      if (p.perso && (p.dit !== undefined || p.texte !== undefined)) {
        var def = persos[p.perso] || {};
        var nom = def.nom || (p.perso.charAt(0).toUpperCase() + p.perso.slice(1));
        var portrait = sur(function () { return NOIR.art.portrait(p.perso); }, '');
        var t2 = tapable('bulle-texte', E.interpoler(p.dit !== undefined ? p.dit : p.texte, etat));
        var nomEl = el('span', { class: 'bulle-nom', texte: nom });
        if (def.couleur) nomEl.style.color = def.couleur;
        var bulle = el('div', { class: 'bulle a-venir' + (p.perso === 'victor' ? ' bulle-heros' : ''), data: { perso: p.perso } }, [
          el('div', { class: 'bulle-portrait' + (portrait ? '' : ' sans-portrait'), html: portrait || '' }),
          el('div', { class: 'bulle-corps' }, [nomEl, t2.el])
        ]);
        if (def.couleur) bulle.style.borderColor = def.couleur;
        if (!portrait) bulle.querySelector('.bulle-portrait').textContent = nom.charAt(0);
        zoneTexte.appendChild(bulle);
        // le personnage entre dans l'onglet « Personnages » du carnet
        if (o.rappels.rencontre) o.rappels.rencontre(p.perso);
        items.push({ el: bulle, tape: t2.tape, reste: t2.reste, texte: t2.texte });
        return;
      }
      if (p.texte !== undefined) {
        var t3 = tapable('paragraphe a-venir', E.interpoler(p.texte, etat));
        zoneTexte.appendChild(t3.el);
        items.push(t3);
      }
    });

    // ---- sortie (choix, suite, mini-jeu, fin) : construite à la fin de la frappe
    var sortie = el('div', { class: 'scene-sortie', test: 'scene-sortie' });
    var racine = el('section', { class: 'scene', test: 'scene', data: { scene: o.id, moment: moment } }, [entete, zoneTexte, sortie]);

    // Remplacement avec fondu
    if (ancienne) {
      ancienne.classList.add('scene-sortante');
      setTimeout(function () { if (ancienne.parentNode) ancienne.parentNode.removeChild(ancienne); }, delai(220));
    }
    racine.classList.add('scene-entrante');
    jeu.defile.appendChild(racine);
    jeu.defile.scrollTop = 0;
    setTimeout(function () {
      racine.classList.remove('scene-entrante');
      if (ancienne && ancienne.parentNode) ancienne.parentNode.removeChild(ancienne);
      jeu.defile.scrollTop = 0;
    }, delai(230));

    // Défilement automatique : on garde le paragraphe en cours visible
    items.forEach(function (it) {
      var debutOrig = it.surDebut;
      it.surDebut = function () {
        if (debutOrig) debutOrig();
        suivreElement(it.el);
      };
    });

    var machine = new Machine(items, o.vitesse, function () {
      racine.classList.add('texte-fini');
      try {
        construireSortie(sortie, o);
      } catch (e) {
        // jamais bloqué : on propose au moins de revenir au menu
        R.signalerErreur(e);
        vider(sortie);
        sortie.appendChild(boutonPrincipal('Retour au menu', 'menu-secours', o.rappels.menu));
      }
      sortie.classList.add('visible');
      // on fait apparaître la sortie sans faire sauter la lecture
      setTimeout(function () { suivreElement(sortie, true); }, 60);
    });
    jeu.machine = machine;

    // Toucher la zone de la scène = tout afficher
    racine.addEventListener('click', function (ev) {
      if (!machine.fini) { ev.preventDefault(); machine.toutAfficher(); }
    });
    // la frappe commence après le fondu d'entrée
    setTimeout(function () { if (jeu.machine === machine) machine.demarrer(); }, delai(260));
    return racine;
  };

  // Fait défiler la zone de scène pour garder `cible` visible (sans sauter vers le haut)
  function suivreElement(cible, doux) {
    if (!jeu || !cible) return;
    var zone = jeu.defile;
    var rz = zone.getBoundingClientRect();
    var rc = cible.getBoundingClientRect();
    var marge = 24;
    if (rc.bottom > rz.bottom - marge) {
      var delta = rc.bottom - rz.bottom + marge;
      // ne jamais faire disparaître le haut de l'élément
      if (rc.top - delta < rz.top) delta = rc.top - rz.top - 8;
      if (delta > 0) {
        if (doux && zone.scrollBy && !mouvementReduit) zone.scrollBy({ top: delta, behavior: 'smooth' });
        else zone.scrollTop += delta;
      }
    }
  }

  // Construit les boutons de sortie d'une scène
  function construireSortie(sortie, o) {
    var sc = o.scene, etat = o.etat, ch = o.chapitre, E = M.etat, rap = o.rappels;
    vider(sortie);

    if (sc.choix && sc.choix.length) {
      var liste = el('div', { class: 'choix-liste', role: 'list' });
      var visibles = 0;
      sc.choix.forEach(function (c, i) {
        if (!c) return;
        var manques = E.manques(c.si, etat, ch);
        var possible = manques.length === 0;
        if (!possible && c.cacherSiImpossible) return;
        visibles++;
        var b = el('button', {
          class: 'choix' + (possible ? '' : ' choix-verrouille'),
          type: 'button', role: 'listitem', test: 'choix',
          'aria-disabled': possible ? 'false' : 'true',
          data: { index: i, vers: c.vers || '', possible: possible ? 'oui' : 'non' }
        }, [
          el('span', { class: 'choix-numero', texte: String(visibles) }),
          el('span', { class: 'choix-corps' }, [
            el('span', { class: 'choix-texte', texte: E.interpoler(c.texte || '…', etat) }),
            possible ? null : el('span', { class: 'choix-raison' }, [icone('cadenas'), el('span', { texte: c.raison || manques.join(' ') })])
          ])
        ]);
        b.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (!possible) {
            b.classList.remove('secoue'); void b.offsetWidth; b.classList.add('secoue');
            return;
          }
          // on fige tous les choix pour éviter le double-tap
          Array.prototype.forEach.call(liste.querySelectorAll('.choix'), function (x) { x.disabled = true; });
          b.classList.add('choisi');
          rap.choix(i);
        });
        liste.appendChild(b);
      });
      if (!visibles) {
        sortie.appendChild(el('p', { class: 'paragraphe note', texte: 'Plus aucune piste… Victor rentre se coucher.' }));
        sortie.appendChild(boutonPrincipal('Retour au menu', 'menu-secours', rap.menu));
      } else {
        sortie.appendChild(liste);
      }
      return;
    }

    if (sc.minijeu) {
      var def = sur(function () { return NOIR.minijeux.obtenir(sc.minijeu.id); }, null);
      var titre = (def && def.titre) || 'Épreuve mystère';
      var consigne = (def && def.consigne) || '';
      sortie.appendChild(el('div', { class: 'carte-minijeu' }, [
        el('div', { class: 'carte-minijeu-sur', texte: 'Épreuve' }),
        el('h3', { class: 'carte-minijeu-titre', texte: titre }),
        consigne ? el('p', { class: 'carte-minijeu-consigne', texte: consigne }) : null,
        boutonPrincipal('Commencer', 'minijeu-commencer', rap.minijeu)
      ]));
      return;
    }

    if (sc.fin) {
      var mauvaise = sc.fin.type === 'mauvaise';
      sortie.appendChild(boutonPrincipal(mauvaise ? 'Et alors ?' : 'Clore le dossier', 'continuer', rap.fin));
      return;
    }

    if (sc.suite) {
      sortie.appendChild(boutonPrincipal('Continuer', 'continuer', rap.suite));
      return;
    }

    // Scène sans sortie : erreur de scénario, on propose une issue
    sortie.appendChild(el('p', { class: 'paragraphe note', texte: 'Le dossier s’arrête net ici. (Scène sans suite.)' }));
    sortie.appendChild(boutonPrincipal('Retour au menu', 'menu-secours', rap.menu));
  }

  function boutonPrincipal(texte, test, fn) {
    var b = el('button', { class: 'bouton bouton-principal bouton-large', type: 'button', test: test }, [el('span', { texte: texte }), icone('fleche')]);
    var fait = false;
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (fait) return;   // évite le double-tap
      fait = true;
      b.disabled = true;
      if (fn) fn();
    });
    return b;
  }
  R.boutonPrincipal = boutonPrincipal;

  /* =================================================================
     Carnet d'enquête
     ================================================================= */
  // etat peut être null (aucune partie) ; chapitre peut être null.
  R.ouvrirCarnet = function (etat, chapitre) {
    var ch = chapitre || {};
    var defsIndices = ch.indices || {};
    var defsObjets = ch.objets || {};
    var defsPersos = ch.personnages || {};
    var E = M.etat;

    function fiche(titre, texte, extra) {
      return el('article', { class: 'fiche' }, [
        extra || null,
        el('div', { class: 'fiche-corps' }, [
          el('h3', { class: 'fiche-titre', texte: titre }),
          texte ? el('p', { class: 'fiche-texte', texte: texte }) : null
        ])
      ]);
    }
    function vide(t) { return el('p', { class: 'carnet-vide', texte: t }); }

    var ongletsDef = [
      { id: 'indices', nom: 'Indices', liste: etat ? etat.indices : [], rendre: function (id) {
        var d = defsIndices[id] || {};
        return fiche(d.titre || d.nom || id, E.interpoler(d.texte || '', etat));
      }, vide: 'Pas le moindre indice. Même pas une miette de croissant.' },
      { id: 'objets', nom: 'Objets', liste: etat ? etat.objets : [], rendre: function (id) {
        var d = defsObjets[id] || {};
        return fiche(d.nom || d.titre || id, E.interpoler(d.texte || '', etat));
      }, vide: 'Les poches sont vides. Comme le frigo.' },
      { id: 'personnages', nom: 'Personnages', liste: etat ? etat.personnages : [], rendre: function (id) {
        var d = defsPersos[id] || {};
        var p = sur(function () { return NOIR.art.portrait(id); }, '');
        var nom = d.nom || id;
        var port = el('div', { class: 'fiche-portrait' + (p ? '' : ' sans-portrait'), html: p || '' });
        if (!p) port.textContent = nom.charAt(0);
        var f = fiche(nom, d.description || d.texte || '', port);
        if (d.couleur) f.querySelector('.fiche-titre').style.color = d.couleur;
        return f;
      }, vide: 'Personne. Victor parle tout seul, ça arrive.' }
    ];

    var barre = el('div', { class: 'onglets', role: 'tablist' });
    var panneau = el('div', { class: 'carnet-panneau' });
    var boutons = [];
    function montrer(i) {
      boutons.forEach(function (b, j) { b.classList.toggle('actif', i === j); b.setAttribute('aria-selected', i === j ? 'true' : 'false'); });
      vider(panneau);
      var o = ongletsDef[i];
      if (!etat && i === 0) panneau.appendChild(vide('Aucune enquête en cours. Le carnet attend sa première affaire.'));
      else if (!o.liste.length) panneau.appendChild(vide(o.vide));
      else o.liste.forEach(function (id) { panneau.appendChild(o.rendre(id)); });
      if (i === 0 && etat && defsIndices) {
        var total = Object.keys(defsIndices).length;
        if (total) panneau.insertBefore(el('p', { class: 'carnet-compteur', texte: 'Indices trouvés : ' + etat.indices.length + ' / ' + total }), panneau.firstChild);
      }
      panneau.scrollTop = 0;
    }
    ongletsDef.forEach(function (o, i) {
      var b = el('button', { class: 'onglet', type: 'button', role: 'tab', test: 'carnet-onglet-' + o.id, surClic: function () { montrer(i); } }, [
        el('span', { texte: o.nom }),
        el('span', { class: 'onglet-nombre', texte: String(o.liste.length) })
      ]);
      boutons.push(b);
      barre.appendChild(b);
    });
    montrer(0);
    return R.modale({ titre: 'Carnet d’enquête', contenu: [barre, panneau], classe: 'modale-carnet', test: 'carnet' });
  };

  /* =================================================================
     Écran de fin
     ================================================================= */
  function formaterTemps(ms) {
    var s = Math.round((ms || 0) / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (h) return h + ' h ' + (m < 10 ? '0' : '') + m + ' min';
    if (m) return m + ' min ' + (sec < 10 ? '0' : '') + sec + ' s';
    return sec + ' s';
  }
  R.formaterTemps = formaterTemps;

  var BLAGUES_GAME_OVER = [
    'Victor a vu trente-six chandelles. Elles n’éclairaient rien.',
    'Le commissaire classe l’affaire. Et Victor avec.',
    'Même Ginette n’arrive pas à expliquer ça au téléphone.',
    'Paris est une ville magnifique pour se tromper de piste.'
  ];

  // d : { type, titre, texte, stats: { indices, total, argent, reputation, temps }, suivant: {titre}|null, bientot: 'Chapitre 2' }
  // rappels : { menu(), recharger(), suivant(), rejouer() }
  R.ecranFin = function (d, rap) {
    var mauvaise = d.type === 'mauvaise';
    var contenu;
    if (mauvaise) {
      var blague = BLAGUES_GAME_OVER[Math.floor(Math.random() * BLAGUES_GAME_OVER.length)];
      contenu = [
        el('div', { class: 'fin-tampon' }, el('span', { class: 'tampon tampon-pose', texte: 'Affaire foirée' })),
        el('h1', { class: 'fin-titre', texte: d.titre || 'Rideau.' }),
        d.texte ? el('p', { class: 'fin-texte', texte: d.texte }) : null,
        el('p', { class: 'fin-blague', texte: blague }),
        el('div', { class: 'fin-boutons' }, [
          el('button', { class: 'bouton bouton-principal bouton-large', type: 'button', test: 'fin-recharger', texte: 'Revenir au dernier point de sauvegarde', surClic: rap.recharger }),
          el('button', { class: 'bouton bouton-large', type: 'button', test: 'fin-menu', texte: 'Menu', surClic: rap.menu })
        ])
      ];
    } else {
      var s = d.stats || {};
      function stat(ic, libelle, valeur, test) {
        return el('div', { class: 'stat', test: test }, [icone(ic), el('span', { class: 'stat-libelle', texte: libelle }), el('strong', { class: 'stat-valeur', texte: valeur })]);
      }
      contenu = [
        el('div', { class: 'fin-tampon' }, el('span', { class: 'tampon tampon-vert tampon-pose', texte: 'Affaire classée' })),
        el('p', { class: 'fin-sur', texte: d.chapitre || '' }),
        el('h1', { class: 'fin-titre', texte: d.titre || 'Fin du chapitre' }),
        d.texte ? el('p', { class: 'fin-texte', texte: d.texte }) : null,
        el('div', { class: 'fin-stats' }, [
          stat('loupe', 'Indices trouvés', (s.indices || 0) + ' / ' + (s.total || 0), 'fin-stat-indices'),
          stat('piece', 'Argent', (s.argent || 0) + ' F', 'fin-stat-argent'),
          stat('etoile', 'Réputation', formaterReput(s.reputation || 0), 'fin-stat-reputation'),
          stat('horloge', 'Temps', formaterTemps(s.temps), 'fin-stat-temps')
        ]),
        el('div', { class: 'fin-boutons' }, [
          d.suivant
            ? el('button', { class: 'bouton bouton-principal bouton-large', type: 'button', test: 'fin-suivant', texte: 'Chapitre suivant : ' + d.suivant.titre, surClic: rap.suivant })
            : el('button', { class: 'bouton bouton-large bouton-bientot', type: 'button', disabled: true, test: 'fin-bientot' }, [icone('cadenas'), el('span', { texte: (d.bientot || 'Chapitre suivant') + ' — Bientôt' })]),
          el('button', { class: 'bouton bouton-large', type: 'button', test: 'fin-rejouer', texte: 'Rejouer le chapitre', surClic: rap.rejouer }),
          el('button', { class: 'bouton bouton-large', type: 'button', test: 'fin-menu', texte: 'Menu principal', surClic: rap.menu })
        ])
      ];
    }
    var racine = el('div', { class: 'ecran-fin ' + (mauvaise ? 'fin-mauvaise' : 'fin-chapitre'), test: 'fin-ecran', data: { type: mauvaise ? 'mauvaise' : 'chapitre' } },
      el('div', { class: 'fin-carte' }, contenu));
    jeu = null;
    return R.afficherEcran(racine, 'fin');
  };

  /* ---------- écran d'erreur (jamais d'écran blanc) ---------- */
  R.ecranErreur = function (message, rapMenu) {
    var racine = el('div', { class: 'ecran-erreur', test: 'ecran-erreur' }, el('div', { class: 'fin-carte' }, [
      el('h1', { class: 'fin-titre', texte: 'Le dossier est taché d’encre' }),
      el('p', { class: 'fin-texte', texte: 'Une page manque ou s’est déchirée. Victor hausse les épaules et rallume sa pipe.' }),
      el('p', { class: 'erreur-detail', texte: String(message || '') }),
      el('div', { class: 'fin-boutons' }, el('button', { class: 'bouton bouton-principal bouton-large', type: 'button', test: 'erreur-menu', texte: 'Retour au menu', surClic: rapMenu }))
    ]));
    jeu = null;
    return R.afficherEcran(racine, 'erreur');
  };

  R.el = el;
  R.vider = vider;
  R.icone = icone;
  R.sur = sur;
  R.son = son;
  R.delai = delai;
})();
