/* L'Œil de Bastille — mini-jeu « interrogatoire »
   Jauges Patience / Nervosité. À chaque tour : Gentil, Menaçant, Bluff ou Preuve.
   Le point faible (params.faible) fait grimper la nervosité ; 100 % = il craque (réussite).
   Patience à 0 ou tours épuisés = échec.
   params : { suspect: 'Raymond', suspectId: 'raymond' (portrait), faible: 'preuve' (aléatoire si absent),
              tours: 6 (3..12), repliques: { gentil, menacant, bluff, preuve } (texte ou liste de textes) } */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};
  /* @@OUTILS-DEBUT@@ — bloc identique dans chaque mini-jeu (le premier chargé est partagé) */
  var O = NOIR._mjOutils = NOIR._mjOutils || (function () {
    var SVGNS = 'http://www.w3.org/2000/svg';
    function el(tag, cls, txt) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (txt != null) e.textContent = txt;
      return e;
    }
    function bouton(cls, txt, test) {
      var b = el('button', 'mj-btn' + (cls ? ' ' + cls : ''), txt);
      b.type = 'button';
      if (test) b.setAttribute('data-test', test);
      return b;
    }
    function nombre(v, def, min, max) {
      if (typeof v === 'string') v = parseFloat(v.replace(',', '.'));
      if (typeof v !== 'number' || !isFinite(v)) v = def;
      return Math.min(max, Math.max(min, v));
    }
    function entier(v, def, min, max) { return Math.round(nombre(v, def, min, max)); }
    function texte(v, def) {
      if (typeof v === 'number' && isFinite(v)) return String(v);
      return (typeof v === 'string' && v.trim()) ? v.trim() : def;
    }
    function hasard(a, b) { return a + Math.random() * (b - a); }
    function choisir(t) { return t[Math.floor(Math.random() * t.length)]; }
    function melanger(t) {
      t = t.slice();
      for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = t[i]; t[i] = t[j]; t[j] = x; }
      return t;
    }
    function echapper(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
    function reduit() { try { return !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
    function art(fn, a, b) {
      try {
        var r = NOIR.art && typeof NOIR.art[fn] === 'function' ? NOIR.art[fn](a, b) : '';
        return (typeof r === 'string' && r.indexOf('<svg') >= 0) ? r : '';
      } catch (e) { return ''; }
    }
    function normaliser(s) {
      if (typeof NOIR.normaliser === 'function') return NOIR.normaliser(s);
      return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function retirer(t, x) { var i = t.indexOf(x); if (i >= 0) t.splice(i, 1); }

    /* Une session = une partie : timers, écouteurs, fin unique, nettoyage total. */
    function session(conteneur, api, nom) {
      api = api || {};
      var d = Math.round(Number(api.difficulte));
      if (!(d >= 1 && d <= 3)) d = 2;
      var nuit = api.moment === 'nuit';
      var minuteurs = [], intervalles = [], rafs = [], ecouteurs = [];
      var fini = false, mort = false;
      var racine = el('div', 'mj mj-' + nom + ' ' + (nuit ? 'mj-nuit' : 'mj-jour') + ' mj-d' + d);
      racine.setAttribute('data-test', 'mj-' + nom);
      racine.setAttribute('data-etat', 'en-cours');
      if (conteneur && typeof conteneur.appendChild === 'function') conteneur.appendChild(racine);
      var s = {
        racine: racine, difficulte: d, nuit: nuit, reduit: reduit(),
        actif: function () { return !fini && !mort; },
        son: function (id) {
          if (mort) return;
          try { if (typeof api.son === 'function') api.son(id); else if (NOIR.audio && NOIR.audio.son) NOIR.audio.son(id); } catch (e) { /* muet */ }
        },
        vibrer: function (ms) {
          if (mort) return;
          try { if (typeof api.vibrer === 'function') api.vibrer(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* rien */ }
        },
        apres: function (ms, fn) {
          var id = setTimeout(function () { retirer(minuteurs, id); if (!mort) fn(); }, ms);
          minuteurs.push(id); return id;
        },
        annuler: function (id) { clearTimeout(id); retirer(minuteurs, id); },
        repeter: function (ms, fn) {
          var id = setInterval(function () { if (!mort) fn(); }, ms);
          intervalles.push(id); return id;
        },
        arreter: function (id) { clearInterval(id); retirer(intervalles, id); },
        /* boucle(fn(dt, t)) : requestAnimationFrame ; fn renvoie false pour s'arrêter. */
        boucle: function (fn) {
          var dernier = null, vivante = true, id = 0;
          function pas(t) {
            retirer(rafs, id);
            if (!vivante || mort) return;
            var dt = dernier === null ? 0 : Math.min(0.1, Math.max(0, (t - dernier) / 1000));
            dernier = t;
            if (fn(dt, t) === false) { vivante = false; return; }
            id = requestAnimationFrame(pas); rafs.push(id);
          }
          id = requestAnimationFrame(pas); rafs.push(id);
          return function () { vivante = false; cancelAnimationFrame(id); retirer(rafs, id); };
        },
        ecouter: function (cible, type, fn, o) {
          if (!cible || !cible.addEventListener) return;
          cible.addEventListener(type, fn, o);
          ecouteurs.push([cible, type, fn, o]);
        },
        /* petite animation CSS ponctuelle (classe retirée ensuite) */
        effet: function (elt, cls, ms) {
          if (!elt) return;
          elt.classList.remove(cls); void elt.offsetWidth; elt.classList.add(cls);
          s.apres(ms || 500, function () { elt.classList.remove(cls); });
        },
        /* fin de partie : tampon, son, puis api.terminer UNE seule fois */
        finir: function (reussite, o) {
          if (fini || mort) return false;
          o = o || {};
          fini = true;
          racine.setAttribute('data-etat', reussite ? 'reussite' : 'echec');
          racine.classList.add(reussite ? 'mj-gagne' : 'mj-perdu');
          s.son(reussite ? 'succes' : 'echec');
          s.vibrer(reussite ? 60 : 220);
          var t = el('div', 'mj-tampon ' + (reussite ? 'mj-tampon-ok' : 'mj-tampon-ko'));
          t.setAttribute('data-test', 'mj-resultat');
          t.setAttribute('role', 'status');
          t.appendChild(el('strong', null, o.titre || (reussite ? 'Affaire réglée' : 'Raté')));
          if (o.texte) t.appendChild(el('span', null, o.texte));
          racine.appendChild(t);
          var res = { reussite: !!reussite };
          if (typeof o.score === 'number' && isFinite(o.score)) res.score = Math.round(o.score);
          var id = setTimeout(function () {
            retirer(minuteurs, id);
            if (mort) return;
            try { if (typeof api.terminer === 'function') api.terminer(res); } catch (e) { if (window.console) console.error(e); }
          }, o.delai == null ? 1700 : o.delai);
          minuteurs.push(id);
          return true;
        },
        nettoyer: function () {
          if (mort) return;
          mort = true;
          minuteurs.forEach(clearTimeout); intervalles.forEach(clearInterval); rafs.forEach(cancelAnimationFrame);
          ecouteurs.forEach(function (e) { try { e[0].removeEventListener(e[1], e[2], e[3]); } catch (x) { /* rien */ } });
          minuteurs = []; intervalles = []; rafs = []; ecouteurs = [];
          if (racine.parentNode) racine.parentNode.removeChild(racine);
        }
      };
      return s;
    }
    return {
      SVGNS: SVGNS, el: el, bouton: bouton, nombre: nombre, entier: entier, texte: texte,
      hasard: hasard, choisir: choisir, melanger: melanger, echapper: echapper, art: art,
      normaliser: normaliser, session: session
    };
  })();
  /* @@OUTILS-FIN@@ */

  var APPROCHES = ['gentil', 'menacant', 'bluff', 'preuve'];
  var NOMS = { gentil: 'Gentil', menacant: 'Menaçant', bluff: 'Bluff', preuve: 'Preuve' };
  var VICTOR = {
    gentil: ['Une cigarette ? Un café ? Un mouchoir ?', 'Allez, on est entre amis. Enfin, presque.', 'Je vous ai apporté un croissant. Il est d’hier, mais c’est l’intention.'],
    menacant: ['Écoute-moi bien, toi…', 'Tu sais combien pèse l’annuaire de Paris ? Moi oui.', 'Je peux devenir très désagréable. Plus que d’habitude.'],
    bluff: ['Ton copain a déjà tout balancé.', 'On a tes empreintes partout. Même sur le canard.', 'Le commissaire arrive avec un mandat. Grand comme ça.'],
    preuve: ['Et ça, c’est quoi ? (Tu poses une pièce à conviction sur la table.)', 'Regarde bien cette photo. Prends ton temps.', 'Ce bout de papier a beaucoup de choses à raconter.']
  };
  var TOUCHE = ['Je… je… c’est pas ce que vous croyez !', 'Il fait chaud ici, non ? Très chaud.', '(Il se ronge un ongle. Puis un deuxième.)', 'Qui… qui vous a dit ça ?', 'J’ai… j’ai le droit de pas répondre, hein ?'];
  var NEUTRE = {
    gentil: ['Merci pour le café. Je dirai rien quand même.', 'Vous êtes bien aimable. Et bien naïf.', 'Il est bon, votre café. Pour un café de flic.'],
    menacant: ['Vous me faites pas peur, j’ai été catcheur à Pigalle.', 'Ma mère criait plus fort que vous.', 'Oh là là. Je tremble. Regardez, je tremble.'],
    bluff: ['Ah ouais ? Quel copain ? J’en ai pas.', 'Bien essayé, Bastille.', 'Et moi je suis l’archiduc d’Autriche.'],
    preuve: ['Ça prouve rien. Ça prouve que dalle.', 'Joli. Vous la mettrez dans un cadre.', 'Jamais vu. Ni d’Ève ni d’Adam.']
  };

  function texteRep(v) {
    if (Array.isArray(v)) { v = v.filter(function (x) { return typeof x === 'string' && x.trim(); }); return v.length ? O.choisir(v) : ''; }
    return typeof v === 'string' ? v.trim() : '';
  }
  function cleApproche(x) {
    var n = O.normaliser(x).replace(/ /g, '');
    if (n === 'menace' || n === 'menaces' || n === 'menacer') n = 'menacant';
    if (n === 'gentille' || n === 'douceur') n = 'gentil';
    if (n === 'preuves') n = 'preuve';
    return APPROCHES.indexOf(n) >= 0 ? n : '';
  }

  NOIR.minijeux.enregistrer('interrogatoire', {
    titre: 'Interrogatoire',
    consigne: 'Choisis ton approche à chaque tour. Trouve son point faible et fais-le craquer avant que sa patience ne lâche.',
    demarrer: function (conteneur, params, api) {
      params = params || {};
      var S = O.session(conteneur, api, 'interrogatoire');
      var d = S.difficulte;
      var nom = O.texte(params.suspect, 'Le suspect');
      var faible = cleApproche(params.faible) || O.choisir(APPROCHES);
      var toursMax = O.entier(O.entier(params.tours, 6, 1, 20) + [0, 2, 0, -1][d], 6, 3, 12);
      var repliques = (params.repliques && typeof params.repliques === 'object') ? params.repliques : {};
      var rep = {};
      Object.keys(repliques).forEach(function (k) { var c = cleApproche(k); if (c) rep[c] = repliques[k]; });
      var patience = 100, nervosite = [0, 10, 0, 0][d], tour = 0, derniere = '', ratesDeSuite = 0, occupe = false;
      var multFaible = [0, 1.2, 1, 0.85][d];
      var derniereReplique = '';

      var R = S.racine;

      // HUD
      var hud = O.el('div', 'mj-int-jauges');
      function jauge(lbl, cls, test) {
        var l = O.el('div', 'mj-int-jauge');
        l.appendChild(O.el('span', 'mj-etiquette', lbl));
        var j = O.el('div', 'mj-jauge ' + cls); j.setAttribute('data-test', test);
        j.appendChild(O.el('i'));
        l.appendChild(j);
        var v = O.el('span', 'mj-int-pct');
        l.appendChild(v);
        hud.appendChild(l);
        return { j: j, v: v };
      }
      var jP = jauge('Patience', '', 'interrogatoire-patience');
      var jN = jauge('Nervosité', 'mj-rouge', 'interrogatoire-nervosite');
      var toursEl = O.el('div', 'mj-hud');
      var tb = O.el('div', 'mj-hud-bloc');
      tb.appendChild(O.el('span', 'mj-etiquette', 'Tours'));
      var tp = O.el('span', 'mj-points'); tp.setAttribute('data-test', 'interrogatoire-tours');
      tb.appendChild(tp); toursEl.appendChild(tb);
      R.appendChild(toursEl);
      R.appendChild(hud);

      // salle
      var salle = O.el('div', 'mj-int-salle');
      var lampe = O.el('div', 'mj-int-lampe');
      salle.appendChild(lampe);
      var cadre = O.el('div', 'mj-int-portrait');
      // portrait : suspectId, sinon déduit du nom (« Raymond la Rotative » → raymond)
      var candidats = [O.texte(params.suspectId, ''), O.normaliser(nom).replace(/ /g, '_')].concat(O.normaliser(nom).split(' '));
      var svgP = '';
      for (var c = 0; c < candidats.length && !svgP; c++) if (candidats[c] && candidats[c].length > 2) svgP = O.art('portrait', candidats[c]);
      cadre.innerHTML = svgP || silhouette();
      var gouttes = O.el('div', 'mj-int-gouttes');
      for (var g = 0; g < 5; g++) { var go = O.el('i', 'mj-int-goutte'); go.style.left = (18 + g * 15) + '%'; go.style.animationDelay = (g * 0.37) + 's'; gouttes.appendChild(go); }
      cadre.appendChild(gouttes);
      salle.appendChild(cadre);
      salle.appendChild(O.el('div', 'mj-int-nom', nom));
      var bulleV = O.el('p', 'mj-int-bulle mj-int-victor');
      bulleV.setAttribute('data-test', 'interrogatoire-victor');
      var bulleS = O.el('p', 'mj-int-bulle mj-int-suspect', '« J’ai rien à vous dire. »');
      bulleS.setAttribute('data-test', 'interrogatoire-replique');
      bulleS.setAttribute('aria-live', 'polite');
      R.appendChild(salle);
      var dialogue = O.el('div', 'mj-int-dialogue');
      dialogue.appendChild(bulleV); dialogue.appendChild(bulleS);
      R.appendChild(dialogue);

      var msg = O.el('p', 'mj-message', 'Observe ses réactions : quand ça touche, ça se voit.');
      msg.setAttribute('aria-live', 'polite'); msg.setAttribute('data-test', 'mj-message');
      R.appendChild(msg);

      var grille = O.el('div', 'mj-int-approches');
      var boutons = {};
      APPROCHES.forEach(function (a) {
        var b = O.bouton('mj-int-btn', '', 'interrogatoire-' + a);
        b.innerHTML = icone(a) + '<span>' + NOMS[a] + '</span>';
        S.ecouter(b, 'click', function () { jouer(a); });
        boutons[a] = b; grille.appendChild(b);
      });
      R.appendChild(grille);

      function maj() {
        patience = Math.max(0, Math.min(100, patience));
        nervosite = Math.max(0, Math.min(100, nervosite));
        jP.j.firstChild.style.width = patience + '%';
        jN.j.firstChild.style.width = nervosite + '%';
        jP.v.textContent = Math.round(patience) + '%';
        jN.v.textContent = Math.round(nervosite) + '%';
        jP.j.classList.toggle('mj-int-critique', patience <= 25);
        var h = '';
        for (var i = 0; i < toursMax; i++) h += '<i class="mj-point' + (i < tour ? ' mj-point-perdu' : ' mj-point-ok') + '"></i>';
        tp.innerHTML = h;
        var niveau = nervosite >= 75 ? 3 : nervosite >= 50 ? 2 : nervosite >= 25 ? 1 : 0;
        cadre.className = 'mj-int-portrait mj-int-n' + niveau;
        R.setAttribute('data-patience', String(Math.round(patience)));
        R.setAttribute('data-nervosite', String(Math.round(nervosite)));
        R.setAttribute('data-tours', String(toursMax - tour));
      }

      function jouer(a) {
        if (!S.actif() || occupe) return;
        occupe = true;
        tour++;
        Object.keys(boutons).forEach(function (k) { boutons[k].disabled = true; boutons[k].classList.toggle('mj-choisi', k === a); });
        S.son('clic');
        bulleV.textContent = O.choisir(VICTOR[a]);
        bulleS.textContent = '…';
        bulleS.classList.remove('mj-touche');
        var dn = 0, dp = 0, touche = false, info = '';
        var repetition = a === derniere;
        if (a === faible) {
          touche = true;
          dn = O.hasard(30, 40) * multFaible; dp = -6;
          info = 'Touché ! Il a avalé sa salive de travers.';
        } else if (a === 'gentil') {
          dn = O.hasard(-6, 4); dp = 8;
          info = 'Il se détend. Il apprécie, mais il ne lâche rien.';
        } else if (a === 'menacant') {
          dn = O.hasard(6, 12); dp = -O.hasard(20, 28);
          info = 'Il serre les dents. Sa patience fond comme un sucre.';
        } else if (a === 'bluff') {
          if (Math.random() < 0.55) { dn = O.hasard(10, 16); dp = -8; info = 'Il hésite… le bluff passe, un peu.'; }
          else { dn = -5; dp = -22; info = 'Il a flairé le bluff. Il te regarde de haut.'; }
        } else {
          dn = O.hasard(8, 14); dp = -12;
          info = 'Il regarde la pièce, mais ça ne le démonte pas.';
        }
        if (!touche && repetition) { dn = dn / 2; info = 'Encore ? Il s’y habitue.'; }
        if (!touche && Math.random() < 0.15) { dn -= 6; info = 'Il se reprend et rallume une cigarette.'; }
        derniere = a;
        ratesDeSuite = touche ? 0 : ratesDeSuite + 1;
        S.apres(S.reduit ? 50 : 480, function () {
          var r = texteRep(rep[a]);
          if (!r || r === derniereReplique) r = touche ? O.choisir(TOUCHE) : O.choisir(NEUTRE[a]);
          derniereReplique = r;
          bulleS.textContent = '« ' + r.replace(/^[«"\s]+|[»"\s]+$/g, '') + ' »';
          nervosite += dn; patience += dp;
          maj();
          msg.className = 'mj-message' + (touche ? ' mj-ok' : '');
          msg.textContent = info;
          if (touche) { bulleS.classList.add('mj-touche'); S.effet(cadre, 'mj-secoue', 450); S.son('indice'); S.vibrer(40); }
          else S.vibrer(10);
          if (nervosite >= 100) {
            bulleS.textContent = '« D’accord ! D’accord ! Je vais tout vous dire ! »';
            S.finir(true, { titre: 'Il craque !', texte: nom + ' se met à table.', score: Math.round(patience + (toursMax - tour) * 10) });
            return;
          }
          if (patience <= 0) {
            bulleS.textContent = '« J’en ai assez. Je veux mon avocat. Et un sandwich. »';
            S.finir(false, { titre: 'Avocat !', texte: nom + ' ne dira plus un mot.' });
            return;
          }
          if (tour >= toursMax) {
            bulleS.textContent = '« Il est tard. Si vous m’arrêtez pas, je rentre. »';
            S.finir(false, { titre: 'Relâché', texte: 'Faute de temps. Et d’aveux.' });
            return;
          }
          if (d === 1 && ratesDeSuite >= 2) {
            msg.className = 'mj-message';
            msg.textContent = info + ' Ton flair te souffle : essaie « ' + NOMS[faible] + ' ».';
          }
          occupe = false;
          Object.keys(boutons).forEach(function (k) { boutons[k].disabled = false; boutons[k].classList.remove('mj-choisi'); });
        });
      }

      maj();
      return S.nettoyer;
    }
  });

  function silhouette() {
    return '<svg viewBox="0 0 100 100" role="img" aria-label="Silhouette du suspect">' +
      '<defs><radialGradient id="mjIntFond" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#5a4630"/><stop offset="1" stop-color="#140d08"/></radialGradient></defs>' +
      '<rect width="100" height="100" fill="url(#mjIntFond)"/>' +
      '<path d="M14 100 C16 78 30 70 50 70 C70 70 84 78 86 100Z" fill="#0b0806"/>' +
      '<path d="M44 66 h12 v8 h-12z" fill="#0b0806"/>' +
      '<ellipse cx="50" cy="48" rx="17" ry="21" fill="#120c08"/>' +
      '<path d="M26 34 C30 30 70 30 74 34 L68 36 C64 22 36 22 32 36Z" fill="#0b0806"/>' +
      '<rect x="22" y="33" width="56" height="4" rx="2" fill="#0b0806"/>' +
      '<g class="mj-int-yeux"><circle cx="43" cy="47" r="1.8" fill="#e8b04a"/><circle cx="57" cy="47" r="1.8" fill="#e8b04a"/></g>' +
      '<path d="M58 60 l14 -2" stroke="#ddd" stroke-width="1.6"/><circle cx="73" cy="57.6" r="1.4" fill="#ff7a3a"/>' +
      '</svg>';
  }
  function icone(a) {
    var p = {
      gentil: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 11h2a2 2 0 0 1 0 4h-2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 3c0 2 2 2 2 4M12 3c0 2 2 2 2 4" fill="none" stroke="currentColor" stroke-width="1.5"/>',
      menacant: '<path d="M6 10V7a2 2 0 0 1 4 0v3M10 9V6a2 2 0 0 1 4 0v4M14 9V7a2 2 0 0 1 4 0v6c0 4-3 7-7 7s-6-3-6-6v-3a2 2 0 0 1 3-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
      bluff: '<rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7c-3 3-4 4-4 6a2 2 0 0 0 4 0a2 2 0 0 0 4 0c0-2-1-3-4-6z" fill="currentColor"/><path d="M12 13v4" stroke="currentColor" stroke-width="1.5"/>',
      preuve: '<path d="M3 6h7l2 2h9v11H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M14 15.5l3 3" stroke="currentColor" stroke-width="1.8"/>'
    };
    return '<svg class="mj-int-icone" viewBox="0 0 24 24" aria-hidden="true">' + p[a] + '</svg>';
  }
})();
