/* L'Œil de Bastille — mini-jeu « crochetage »
   Un curseur oscille ; il faut « Lever » quand il est dans la zone dorée pour caler chaque goupille.
   params : { goupilles: 3 (1..7), vitesse: 1 (0.3..3) }
   Raté = une goupille calée retombe ; 3 ratés = crochet cassé (échec). */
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

  var RIPE = ['Le crochet ripe.', 'Raté. La serrure ricane.', 'Trop tôt. Ou trop tard.', 'Clac ! Ça, c’était pas le bon clac.'];
  var BIEN = ['Clic.', 'Une de calée.', 'Joli doigté.', 'Comme dans du beurre.'];

  NOIR.minijeux.enregistrer('crochetage', {
    titre: 'Crochetage',
    consigne: 'Appuie sur « Lever » quand le crochet passe dans la zone dorée. Chaque goupille calée te rapproche du clic final.',
    demarrer: function (conteneur, params, api) {
      params = params || {};
      var S = O.session(conteneur, api, 'crochetage');
      var d = S.difficulte;
      var n = O.entier(params.goupilles, 3, 1, 7);
      var vitesse = O.nombre(params.vitesse, 1, 0.3, 3);
      var largeurBase = [0, 0.26, 0.17, 0.11][d];
      var multVitesse = [0, 0.8, 1, 1.3][d];
      var MAX_ERREURS = 3;

      var calees = 0, erreurs = 0, parfaits = 0;
      var zone = { debut: 0, fin: 0 };
      var t = Math.random() * 3, pos = 0, gel = 0;

      // ---------- interface ----------
      var R = S.racine;
      var hud = O.el('div', 'mj-hud');
      var hudG = O.el('div', 'mj-hud-bloc');
      hudG.appendChild(O.el('span', 'mj-etiquette', 'Goupilles'));
      var points = O.el('span', 'mj-points');
      points.setAttribute('data-test', 'crochetage-goupilles');
      hudG.appendChild(points);
      var hudD = O.el('div', 'mj-hud-bloc mj-droite');
      hudD.appendChild(O.el('span', 'mj-etiquette', 'Crochets'));
      var crochets = O.el('span', 'mj-crochets');
      crochets.setAttribute('data-test', 'crochetage-crochets');
      hudD.appendChild(crochets);
      hud.appendChild(hudG); hud.appendChild(hudD);
      R.appendChild(hud);

      var scene = O.el('div', 'mj-cro-scene');
      scene.innerHTML = dessinerSerrure(n);
      R.appendChild(scene);
      var svg = scene.querySelector('svg');
      var pick = svg.querySelector('.mj-cro-pick');

      var jauge = O.el('div', 'mj-cro-jauge');
      jauge.setAttribute('data-test', 'crochetage-jauge');
      var zoneEl = O.el('div', 'mj-cro-zone');
      zoneEl.setAttribute('data-test', 'crochetage-zone');
      var curseur = O.el('div', 'mj-cro-curseur');
      curseur.setAttribute('data-test', 'crochetage-curseur');
      for (var g = 1; g < 10; g++) {
        var tick = O.el('i', 'mj-cro-graduation'); tick.style.left = (g * 10) + '%'; jauge.appendChild(tick);
      }
      jauge.appendChild(zoneEl); jauge.appendChild(curseur);
      R.appendChild(jauge);

      var msg = O.el('p', 'mj-message', 'Doucement, Bastille. Écoute la serrure.');
      msg.setAttribute('aria-live', 'polite');
      msg.setAttribute('data-test', 'mj-message');
      R.appendChild(msg);

      var actions = O.el('div', 'mj-actions');
      var lever = O.bouton('mj-btn-principal mj-btn-large', 'Lever', 'crochetage-lever');
      actions.appendChild(lever);
      R.appendChild(actions);

      function majHud() {
        var h = '';
        for (var i = 0; i < n; i++) h += '<i class="mj-point' + (i < calees ? ' mj-point-ok' : (i === calees ? ' mj-point-actif' : '')) + '"></i>';
        points.innerHTML = h;
        var c = '';
        for (var j = 0; j < MAX_ERREURS; j++) c += '<i class="mj-crochet' + (j < erreurs ? ' mj-crochet-casse' : '') + '"></i>';
        crochets.innerHTML = c;
        R.setAttribute('data-goupille', String(calees));
        R.setAttribute('data-erreurs', String(erreurs));
        for (var k = 0; k < n; k++) cibles[k] = k < calees ? Number(pins[k].getAttribute('data-lift')) : 0;
        var cible = pins[Math.min(calees, n - 1)];
        pickCible = Number(cible.getAttribute('data-x')) - 60;
      }

      // animation des goupilles et du crochet (attributs SVG, interpolés dans la boucle)
      var pins = [], cibles = [], levees = [], pickX = 0, pickCible = 0, poussee = 0;
      for (var q = 0; q < n; q++) { pins.push(svg.querySelector('[data-pin="' + q + '"]')); cibles.push(0); levees.push(0); }
      function animerSerrure(dt) {
        var k = Math.min(1, dt * 14);
        for (var i = 0; i < n; i++) {
          levees[i] += (cibles[i] - levees[i]) * k;
          var lift = levees[i], pin = pins[i];
          pin.setAttribute('class', 'mj-cro-pin' + (i < calees ? ' mj-cro-calee' : '') + (i === calees ? ' mj-cro-active' : ''));
          pin.querySelector('.mj-cro-pile').setAttribute('transform', 'translate(0 ' + (-lift).toFixed(2) + ')');
          var x = pin.getAttribute('data-x'), longueur = Number(pin.getAttribute('data-haut')) - 18;
          pin.querySelector('.mj-cro-ressort').setAttribute('transform', 'translate(' + x + ' 18) scale(1 ' + ((longueur - lift) / longueur).toFixed(3) + ') translate(' + (-x) + ' -18)');
        }
        pickX += (pickCible - pickX) * k;
        if (poussee > 0) poussee = Math.max(0, poussee - dt);
        var haut = poussee > 0 ? Math.sin((1 - poussee / 0.28) * Math.PI) * 7 : 0;
        pick.setAttribute('transform', 'translate(' + pickX.toFixed(2) + ' ' + (-haut).toFixed(2) + ')');
      }

      function nouvelleZone() {
        var w = Math.max(0.06, largeurBase * (1 - 0.06 * calees));
        var c = O.hasard(w / 2 + 0.04, 1 - w / 2 - 0.04);
        zone.debut = c - w / 2; zone.fin = c + w / 2;
        zoneEl.style.left = (zone.debut * 100) + '%';
        zoneEl.style.width = (w * 100) + '%';
        zoneEl.setAttribute('data-debut', zone.debut.toFixed(3));
        zoneEl.setAttribute('data-fin', zone.fin.toFixed(3));
        S.effet(zoneEl, 'mj-apparait', 400);
      }

      function periode() { return 2.3 / (vitesse * multVitesse * (1 + 0.08 * calees)); }

      function tenter() {
        if (!S.actif() || gel > 0) return;
        gel = 0.35;
        poussee = 0.28;
        var tol = 0.012;
        if (pos >= zone.debut - tol && pos <= zone.fin + tol) {
          var centre = (zone.debut + zone.fin) / 2;
          var parfait = Math.abs(pos - centre) < (zone.fin - zone.debut) * 0.18;
          if (parfait) parfaits++;
          calees++;
          S.son('clic'); S.vibrer(25);
          S.effet(jauge, 'mj-flash-ok', 400);
          msg.textContent = parfait ? 'Parfait ! Pile au centre.' : O.choisir(BIEN);
          majHud();
          if (calees >= n) {
            S.son('porte');
            S.finir(true, { titre: 'Clic !', texte: 'La serrure cède.', score: Math.max(0, 100 - erreurs * 25 + parfaits * 5) });
            return;
          }
          nouvelleZone();
        } else {
          erreurs++;
          S.son('echec'); S.vibrer(90);
          S.effet(scene, 'mj-secoue', 450);
          S.effet(jauge, 'mj-flash-ko', 400);
          if (calees > 0) { calees--; msg.textContent = 'Une goupille retombe !'; }
          else msg.textContent = O.choisir(RIPE);
          majHud();
          if (erreurs >= MAX_ERREURS) {
            S.finir(false, { titre: 'Crochet cassé', texte: 'Il reste plus qu’à frapper poliment.', score: calees * 10 });
            return;
          }
          nouvelleZone();
        }
      }

      S.ecouter(lever, 'pointerdown', function (e) { e.preventDefault(); tenter(); });
      S.ecouter(jauge, 'pointerdown', function (e) { e.preventDefault(); tenter(); });
      S.ecouter(window, 'keydown', function (e) {
        if (e.repeat) return;
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') {
          var tag = e.target && e.target.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA') return;
          e.preventDefault(); tenter();
        }
      });

      majHud();
      nouvelleZone();
      S.boucle(function (dt) {
        if (!S.actif()) return false;
        animerSerrure(dt);
        if (gel > 0) { gel -= dt; return; }
        t += dt / periode();
        var f = t % 1;
        pos = f < 0.5 ? f * 2 : 2 - f * 2;
        curseur.style.left = (pos * 100) + '%';
        curseur.setAttribute('data-pos', pos.toFixed(3));
        curseur.classList.toggle('mj-dans-zone', pos >= zone.debut && pos <= zone.fin);
      });

      return S.nettoyer;
    }
  });

  function ressortPoints(x, y0, y1) {
    var pts = [], tours = 7, h = (y1 - y0) / (tours * 2);
    pts.push(x + ',' + y0);
    for (var i = 1; i < tours * 2; i++) pts.push((x + (i % 2 ? -6 : 6)) + ',' + (y0 + h * i).toFixed(1));
    pts.push(x + ',' + y1);
    return pts.join(' ');
  }

  function dessinerSerrure(n) {
    var x0 = 78, x1 = 268, s = '';
    s += '<svg viewBox="0 0 300 170" role="img" aria-label="Coupe d’une serrure à goupilles" preserveAspectRatio="xMidYMid meet">';
    s += '<defs>' +
      '<linearGradient id="mjCroLaiton" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c99a3e"/><stop offset=".5" stop-color="#9c7127"/><stop offset="1" stop-color="#6e4c17"/></linearGradient>' +
      '<linearGradient id="mjCroBarillet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7c06a"/><stop offset=".6" stop-color="#b98a35"/><stop offset="1" stop-color="#7b561c"/></linearGradient>' +
      '<linearGradient id="mjCroAcier" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d7680"/><stop offset=".45" stop-color="#d2d9e0"/><stop offset="1" stop-color="#5a626b"/></linearGradient>' +
      '<linearGradient id="mjCroGoupille" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5f1d"/><stop offset=".45" stop-color="#f3d07c"/><stop offset="1" stop-color="#7a5418"/></linearGradient>' +
      '</defs>';
    s += '<rect x="14" y="6" width="282" height="158" rx="14" fill="url(#mjCroLaiton)" stroke="#3a2608" stroke-width="2"/>';
    s += '<rect x="22" y="96" width="266" height="58" rx="8" fill="url(#mjCroBarillet)" stroke="#4a3210" stroke-width="1.5"/>';
    s += '<line class="mj-cro-cisaillement" x1="22" y1="96" x2="288" y2="96" stroke="#ffe7a8" stroke-width="1.2" stroke-dasharray="4 3" opacity=".7"/>';
    // vis décoratives
    s += '<circle cx="30" cy="20" r="4" fill="#5b3f12"/><circle cx="280" cy="20" r="4" fill="#5b3f12"/>';
    s += '<path d="M27 20h6M280 17v6" stroke="#2a1c06" stroke-width="1.4"/>';
    // canal de clé
    s += '<rect x="22" y="134" width="266" height="12" fill="#1b120c" opacity=".85"/>';
    for (var i = 0; i < n; i++) {
      var x = n === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1);
      var lk = 20 + ((i * 7 + 5) % 19);          // longueur goupille basse (variée)
      var hautCle = 134 - lk;                     // haut de la goupille basse au repos
      var hautMenante = hautCle - 28;             // haut de la goupille menante
      var lift = hautCle - 96;                    // pour amener la jonction sur la ligne de cisaillement
      s += '<g class="mj-cro-pin" data-pin="' + i + '" data-x="' + x + '" data-lift="' + lift + '" data-haut="' + hautMenante + '">';
      s += '<rect x="' + (x - 10) + '" y="14" width="20" height="120" rx="3" fill="#1b120c" opacity=".88"/>';
      s += '<polyline class="mj-cro-ressort" points="' + ressortPoints(x, 18, hautMenante) + '" fill="none" stroke="#b9c2cb" stroke-width="1.6"/>';
      s += '<g class="mj-cro-pile">';
      s += '<rect x="' + (x - 7) + '" y="' + hautMenante + '" width="14" height="28" rx="3" fill="url(#mjCroAcier)"/>';
      s += '<path d="M' + (x - 7) + ' ' + hautCle + 'h14v' + (lk - 5) + 'l-7 5l-7 -5z" class="mj-cro-cle" fill="url(#mjCroGoupille)"/>';
      s += '</g></g>';
    }
    // crochet + clé de tension
    s += '<g class="mj-cro-pick"><g><path d="M-40 146 L48 146 L54 138 L58 140 L54 148 L-40 150 Z" fill="url(#mjCroAcier)" stroke="#2b3036" stroke-width=".8"/></g></g>';
    s += '<path d="M0 158 L44 158 L44 152 L50 152 L50 164 L0 164Z" fill="#5a626b" opacity=".9"/>';
    s += '</svg>';
    return s;
  }
})();
