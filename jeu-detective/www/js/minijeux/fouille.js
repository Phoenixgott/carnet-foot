/* L'Œil de Bastille — mini-jeu « fouille »
   Toucher des zones d'un décor (NOIR.art.decor, viewBox 0 0 400 300) pour trouver des objets cachés.
   La nuit, seule la zone autour du doigt (lampe torche) est éclairée.
   params : { decor: 'parc', objets: [{ id, nom, x, y, r }] (x, y, r en % de la largeur/hauteur ; r en % de la largeur),
              aTrouver: 3, coups: 8 } */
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

  var DEFAUT_OBJETS = [
    { id: 'tetine', nom: 'Une tétine', x: 24, y: 80, r: 7 },
    { id: 'ticket', nom: 'Un ticket de métro', x: 70, y: 66, r: 7 },
    { id: 'megot', nom: 'Un mégot de Gitane', x: 50, y: 90, r: 6 },
    { id: 'bouton', nom: 'Un bouton de manchette', x: 86, y: 86, r: 6 }
  ];
  var RIEN = ['Un vieux chewing-gum.', 'De la poussière de 1968.', 'Un pigeon te juge.', 'Rien. Même pas un indice.',
    'Une capsule de bière.', 'Une feuille morte. Très morte.', 'Une araignée qui te dit bonjour.', 'Ton propre reflet. Pas mal.'];

  NOIR.minijeux.enregistrer('fouille', {
    titre: 'Fouille',
    consigne: 'Touche les endroits suspects pour fouiller. Chaque coup de loupe compte !',
    demarrer: function (conteneur, params, api) {
      params = params || {};
      var S = O.session(conteneur, api, 'fouille');
      var d = S.difficulte;
      var decorId = O.texte(params.decor, 'parc');
      var objets = (Array.isArray(params.objets) ? params.objets : []).map(function (o, i) {
        if (!o || typeof o !== 'object') return null;
        var x = O.nombre(o.x, NaN, 0, 100), y = O.nombre(o.y, NaN, 0, 100);
        if (isNaN(x) || isNaN(y)) return null;
        return { id: O.texte(o.id, 'objet' + i), nom: O.texte(o.nom, O.texte(o.id, 'Un objet')), x: x, y: y, r: O.nombre(o.r, 7, 2, 30) };
      }).filter(Boolean);
      if (!objets.length) objets = DEFAUT_OBJETS.map(function (o) { return { id: o.id, nom: o.nom, x: o.x, y: o.y, r: o.r }; });
      var aTrouver = O.entier(params.aTrouver, Math.min(3, objets.length), 1, objets.length);
      var coupsMax = O.entier(O.entier(params.coups, 8, 1, 40) + [0, 3, 0, -2][d], 8, aTrouver, 50);
      var tol = [0, 1.4, 1.15, 1][d];
      var coups = coupsMax, trouves = 0;

      var R = S.racine;
      var hud = O.el('div', 'mj-hud');
      var b1 = O.el('div', 'mj-hud-bloc');
      b1.appendChild(O.el('span', 'mj-etiquette', 'Trouvés'));
      var vT = O.el('span', 'mj-valeur'); vT.setAttribute('data-test', 'fouille-trouves');
      b1.appendChild(vT);
      var b2 = O.el('div', 'mj-hud-bloc mj-droite');
      b2.appendChild(O.el('span', 'mj-etiquette', 'Coups'));
      var vC = O.el('span', 'mj-fou-coups'); vC.setAttribute('data-test', 'fouille-coups');
      b2.appendChild(vC);
      hud.appendChild(b1); hud.appendChild(b2);
      R.appendChild(hud);

      var scene = O.el('div', 'mj-fou-scene');
      scene.setAttribute('data-test', 'fouille-scene');
      var decorSvg = O.art('decor', decorId, S.nuit ? 'nuit' : 'jour') || decorRepli(decorId, S.nuit);
      var couche = O.el('div', 'mj-fou-decor');
      couche.innerHTML = decorSvg;
      normaliserSvg(couche.querySelector('svg'));
      scene.appendChild(couche);
      var marques = O.el('div', 'mj-fou-marques');
      scene.appendChild(marques);
      // zones invisibles (hooks QA)
      objets.forEach(function (o) {
        var z = O.el('i', 'mj-zone mj-fou-zone');
        z.setAttribute('data-objet', o.id);
        z.style.left = o.x + '%'; z.style.top = o.y + '%';
        z.style.width = (o.r * 2) + '%';
        z.style.height = (o.r * 2 * 4 / 3) + '%';
        marques.appendChild(z);
      });
      var torche = null;
      if (S.nuit) { torche = O.el('div', 'mj-fou-torche'); scene.appendChild(torche); }
      var loupe = O.el('div', 'mj-fou-loupe');
      var loupeVue = O.el('div', 'mj-fou-loupe-vue');
      loupeVue.innerHTML = decorSvg;
      normaliserSvg(loupeVue.querySelector('svg'));
      loupe.appendChild(loupeVue);
      scene.appendChild(loupe);
      R.appendChild(scene);

      var msg = O.el('p', 'mj-message', S.nuit ? 'Il fait noir comme dans un four. Promène ta lampe, puis touche pour fouiller.' : 'Ouvre l’œil, Bastille. Le bon.');
      msg.setAttribute('aria-live', 'polite'); msg.setAttribute('data-test', 'mj-message');
      R.appendChild(msg);
      var liste = O.el('ul', 'mj-fou-liste');
      liste.setAttribute('data-test', 'fouille-liste');
      R.appendChild(liste);

      function maj() {
        vT.textContent = trouves + ' / ' + aTrouver;
        var h = '';
        if (coupsMax > 9) h = '<i class="mj-fou-coup"></i><b class="mj-valeur">\u00a0' + coups + ' / ' + coupsMax + '</b>';
        else for (var i = 0; i < coupsMax; i++) h += '<i class="mj-fou-coup' + (i >= coups ? ' mj-fou-coup-use' : '') + '"></i>';
        vC.innerHTML = h;
        vC.setAttribute('aria-label', coups + ' coups restants');
        R.setAttribute('data-coups', String(coups));
        R.setAttribute('data-trouves', String(trouves));
      }

      // ----- lampe torche -----
      var rayon = 0;
      function eclairer(px, py) {
        if (!torche) return;
        var r = scene.getBoundingClientRect();
        rayon = r.width * [0, 0.26, 0.21, 0.17][d];
        torche.style.background = 'radial-gradient(circle at ' + px + 'px ' + py + 'px, rgba(255,240,200,0) 0, rgba(255,240,200,0) ' + (rayon * 0.55) + 'px, rgba(3,5,14,.55) ' + (rayon * 0.85) + 'px, rgba(3,5,14,.965) ' + (rayon * 1.15) + 'px)';
      }
      if (torche) S.apres(0, function () { var r = scene.getBoundingClientRect(); eclairer(r.width / 2, r.height / 2); });

      // ----- loupe -----
      var loupeMinuteur = null;
      function montrerLoupe(px, py, trouve) {
        var r = scene.getBoundingClientRect();
        var taille = Math.max(90, r.width * 0.34), zoom = 2;
        loupe.style.width = loupe.style.height = taille + 'px';
        loupe.style.left = (px - taille / 2) + 'px';
        loupe.style.top = (py - taille / 2) + 'px';
        loupeVue.style.width = (r.width * zoom) + 'px';
        loupeVue.style.height = (r.height * zoom) + 'px';
        loupeVue.style.left = (taille / 2 - px * zoom) + 'px';
        loupeVue.style.top = (taille / 2 - py * zoom) + 'px';
        loupe.classList.toggle('mj-fou-loupe-ok', !!trouve);
        loupe.classList.remove('mj-fou-loupe-on'); void loupe.offsetWidth; loupe.classList.add('mj-fou-loupe-on');
        if (loupeMinuteur) S.annuler(loupeMinuteur);
        loupeMinuteur = S.apres(950, function () { loupe.classList.remove('mj-fou-loupe-on'); });
      }

      function revele(o, rate) {
        var m = O.el('div', 'mj-fou-objet' + (rate ? ' mj-fou-objet-rate' : ''));
        m.setAttribute('data-trouve', o.id);
        m.style.left = o.x + '%'; m.style.top = o.y + '%';
        m.innerHTML = icone(o.id + ' ' + o.nom);
        var etiq = O.el('span', 'mj-fou-etiquette', o.nom);
        if (o.x > 55) etiq.classList.add('mj-fou-etiquette-gauche');
        if (o.y < 12) etiq.classList.add('mj-fou-etiquette-bas');
        m.appendChild(etiq);
        marques.appendChild(m);
      }

      function fouiller(px, py) {
        if (!S.actif()) return;
        var r = scene.getBoundingClientRect();
        var xp = px / r.width * 100, yp = py / r.height * 100;
        var meilleur = null, best = Infinity;
        objets.forEach(function (o) {
          if (o.trouve) return;
          var dx = (xp - o.x), dy = (yp - o.y) * r.height / r.width;  // distances en % de la largeur
          var dd = Math.sqrt(dx * dx + dy * dy);
          if (dd <= o.r * tol + 1.5 && dd < best) { best = dd; meilleur = o; }
        });
        // toucher un objet déjà trouvé ne coûte rien
        var deja = objets.filter(function (o) { if (!o.trouve) return false; var dx = xp - o.x, dy = (yp - o.y) * r.height / r.width; return Math.sqrt(dx * dx + dy * dy) <= o.r * tol; })[0];
        if (!meilleur && deja) { msg.className = 'mj-message'; msg.textContent = 'Déjà dans ta poche : ' + deja.nom.toLowerCase() + '.'; return; }
        coups--;
        montrerLoupe(px, py, !!meilleur);
        if (meilleur) {
          meilleur.trouve = true; trouves++;
          revele(meilleur);
          var li = O.el('li', 'mj-apparait', meilleur.nom);
          li.setAttribute('data-objet', meilleur.id);
          liste.appendChild(li);
          S.son('indice'); S.vibrer(35);
          msg.className = 'mj-message mj-ok';
          msg.textContent = 'Trouvé : ' + meilleur.nom.toLowerCase() + ' !';
        } else {
          var x = O.el('i', 'mj-fou-rate');
          x.style.left = xp + '%'; x.style.top = yp + '%';
          marques.appendChild(x);
          S.son('pas'); S.vibrer(15);
          msg.className = 'mj-message';
          msg.textContent = O.choisir(RIEN);
        }
        maj();
        if ((trouves >= aTrouver || coups <= 0) && torche) torche.classList.add('mj-fou-torche-off');
        if (trouves >= aTrouver) {
          S.finir(true, { titre: 'Bien vu !', texte: trouves + ' pièce' + (trouves > 1 ? 's' : '') + ' à conviction.', score: trouves * 20 + coups * 10 });
        } else if (coups <= 0) {
          objets.forEach(function (o) { if (!o.trouve) revele(o, true); });
          msg.className = 'mj-message mj-ko';
          msg.textContent = 'Plus le temps de fouiller : quelqu’un arrive !';
          S.finir(false, { titre: 'Bredouille', texte: 'Les indices étaient là, sous ton nez.' });
        }
      }

      // ----- gestes : glisser = déplacer la lampe ; toucher = fouiller -----
      var depart = null;
      function local(e) { var r = scene.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      S.ecouter(scene, 'pointerdown', function (e) {
        if (!S.actif()) return;
        e.preventDefault();
        var p = local(e);
        depart = { x: p.x, y: p.y, id: e.pointerId, bouge: false };
        try { scene.setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
        eclairer(p.x, p.y);
      });
      S.ecouter(scene, 'pointermove', function (e) {
        var p = local(e);
        if (depart && e.pointerId === depart.id && Math.hypot(p.x - depart.x, p.y - depart.y) > 12) depart.bouge = true;
        if (depart || e.pointerType === 'mouse') eclairer(p.x, p.y);
      });
      S.ecouter(scene, 'pointerup', function (e) {
        if (!depart || e.pointerId !== depart.id) return;
        var p = local(e), bouge = depart.bouge;
        depart = null;
        if (!bouge || !torche) fouiller(p.x, p.y);
      });
      S.ecouter(scene, 'pointercancel', function () { depart = null; });

      maj();
      return S.nettoyer;
    }
  });

  function normaliserSvg(svg) {
    if (!svg) return;
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 400 300');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  }

  function icone(t) {
    var n = O.normaliser(t), c = '';
    if (/tetine|sucette/.test(n)) c = '<circle cx="20" cy="27" r="7" fill="none" stroke="#e58fa8" stroke-width="3"/><path d="M8 16 C8 8 32 8 32 16 C32 21 8 21 8 16Z" fill="#7fc4e8" stroke="#2b5f80" stroke-width="1.2"/><path d="M15 15 q5 -10 10 0" fill="#f1d9a0" stroke="#a07a2a"/><circle cx="26" cy="15" r="2.2" fill="#f2c230"/><path d="M27.5 15 l2 .6 l-2 .6z" fill="#e07a20"/>';
    else if (/billet|argent|franc|liasse/.test(n)) c = '<rect x="5" y="11" width="30" height="18" rx="2" fill="#cfe0b0" stroke="#3f6b5a" stroke-width="1.5"/><circle cx="20" cy="20" r="5" fill="none" stroke="#3f6b5a"/><text x="20" y="23" text-anchor="middle" font-size="7" font-weight="bold" fill="#3f6b5a">100</text>';
    else if (/cle|clef/.test(n)) c = '<circle cx="12" cy="20" r="6" fill="none" stroke="#e8b04a" stroke-width="3"/><path d="M18 20 h16 M30 20 v5 M26 20 v4" stroke="#e8b04a" stroke-width="3"/>';
    else if (/ticket|metro|billet de/.test(n)) c = '<rect x="7" y="12" width="26" height="16" rx="1.5" fill="#e9dca0" stroke="#7a5a2a"/><path d="M10 17 h14 M10 21 h10" stroke="#7a5a2a"/><circle cx="28" cy="20" r="2" fill="#2b1d10"/>';
    else if (/megot|cigarette|gitane/.test(n)) c = '<rect x="6" y="18" width="22" height="5" fill="#f4f0e6" stroke="#7a6a5a" stroke-width=".8"/><rect x="28" y="18" width="7" height="5" fill="#d08a3a"/><path d="M6 20.5 h-2" stroke="#ff7a3a" stroke-width="3"/><path d="M4 16 q-2 -4 2 -7" stroke="#bbb" fill="none"/>';
    else if (/bouton/.test(n)) c = '<circle cx="20" cy="20" r="9" fill="#e8c06a" stroke="#7a5a1a" stroke-width="1.5"/><circle cx="17" cy="18" r="1.5" fill="#5a3a10"/><circle cx="23" cy="18" r="1.5" fill="#5a3a10"/><circle cx="17" cy="23" r="1.5" fill="#5a3a10"/><circle cx="23" cy="23" r="1.5" fill="#5a3a10"/>';
    else if (/photo/.test(n)) c = '<rect x="7" y="8" width="26" height="24" fill="#f4efe2" stroke="#5a4a3a"/><rect x="10" y="11" width="20" height="15" fill="#6a7a8a"/><circle cx="20" cy="17" r="3.5" fill="#2a2a2a"/><path d="M14 26 q6 -8 12 0" fill="#2a2a2a"/>';
    else if (/encre|flacon|bouteille/.test(n)) c = '<path d="M16 8 h8 v6 l4 4 v14 h-16 v-14 l4 -4z" fill="#2a3a7a" stroke="#101a40" stroke-width="1.2"/><rect x="15" y="6" width="10" height="4" fill="#3a2a1a"/>';
    else if (/plaque|cliche|planche|matrice/.test(n)) c = '<rect x="6" y="10" width="28" height="20" rx="1" fill="#9aa3a8" stroke="#3b4248" stroke-width="1.4"/><path d="M10 14 h20 M10 18 h14 M10 22 h18 M10 26 h10" stroke="#3b4248" stroke-width="1.2"/>';
    else if (/allumette/.test(n)) c = '<rect x="8" y="13" width="24" height="14" fill="#c23a2a" stroke="#5a120c"/><rect x="11" y="16" width="18" height="8" fill="#f2d27a"/>';
    else if (/lettre|papier|note|carte|adresse|message|tract/.test(n)) c = '<path d="M9 7 h16 l6 6 v20 h-22z" fill="#f4ecd6" stroke="#6a5a3a" stroke-width="1.2"/><path d="M12 15 h14 M12 19 h16 M12 23 h12 M12 27 h15" stroke="#3a4a7a" stroke-width="1"/>';
    else if (/canard/.test(n)) c = '<ellipse cx="21" cy="25" rx="11" ry="7" fill="#f2c230" stroke="#8a6a10"/><circle cx="13" cy="15" r="6" fill="#f2c230" stroke="#8a6a10"/><path d="M7 15 l-5 1.5 l5 1.5z" fill="#e07a20"/><circle cx="12" cy="13.5" r="1" fill="#000"/>';
    else c = '<circle cx="17" cy="17" r="9" fill="rgba(255,255,255,.15)" stroke="#e8b04a" stroke-width="3"/><path d="M24 24 l9 9" stroke="#e8b04a" stroke-width="4" stroke-linecap="round"/><text x="17" y="21" text-anchor="middle" font-size="11" font-weight="bold" fill="#f3e6c8">?</text>';
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' + c + '</svg>';
  }

  // Décor de repli si NOIR.art.decor ne fournit rien.
  function decorRepli(id, nuit) {
    var dehors = /parc|quai|rue|jardin|toit/.test(String(id));
    var s = '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Décor">';
    if (dehors) {
      s += '<defs><linearGradient id="mjFouCiel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (nuit ? '#0c1330' : '#c9d8d0') + '"/><stop offset="1" stop-color="' + (nuit ? '#24304f' : '#efe2c4') + '"/></linearGradient></defs>';
      s += '<rect width="400" height="300" fill="url(#mjFouCiel)"/>';
      s += '<path d="M0 120 L30 120 L30 90 L60 90 L60 110 L95 110 L95 70 L110 60 L125 70 L125 115 L170 115 L170 95 L215 95 L215 120 L260 120 L260 85 L300 85 L300 118 L340 118 L340 100 L400 100 L400 150 L0 150Z" fill="' + (nuit ? '#141a30' : '#a8a89a') + '"/>';
      s += '<rect y="140" width="400" height="160" fill="' + (nuit ? '#1d2a22' : '#7f9a5e') + '"/>';
      s += '<path d="M150 300 C170 230 200 190 230 150 L262 150 C250 190 240 240 250 300Z" fill="' + (nuit ? '#3a3528' : '#d9c79a') + '"/>';
      s += '<ellipse cx="330" cy="215" rx="52" ry="16" fill="' + (nuit ? '#1a2a44' : '#8fb4c4') + '" stroke="' + (nuit ? '#2a3a54' : '#6a8a94') + '" stroke-width="3"/>';
      s += '<g fill="' + (nuit ? '#0f1a14' : '#4f6e3a') + '"><circle cx="60" cy="110" r="38"/><circle cx="95" cy="95" r="34"/><circle cx="30" cy="95" r="28"/><circle cx="360" cy="110" r="34"/><circle cx="385" cy="90" r="26"/></g>';
      s += '<rect x="70" y="125" width="10" height="40" fill="#4a3220"/><rect x="365" y="130" width="9" height="34" fill="#4a3220"/>';
      s += '<g><rect x="40" y="200" width="90" height="8" fill="#6a4a2a"/><rect x="40" y="185" width="90" height="6" fill="#6a4a2a"/><rect x="40" y="174" width="90" height="6" fill="#6a4a2a"/><rect x="46" y="208" width="5" height="18" fill="#2a2a2a"/><rect x="119" y="208" width="5" height="18" fill="#2a2a2a"/></g>';
      s += '<g><rect x="196" y="60" width="5" height="120" fill="#22262a"/><path d="M188 60 h21 l-4 -14 h-13z" fill="#22262a"/><circle cx="198.5" cy="56" r="5" fill="' + (nuit ? '#ffe7a0' : '#f4efe0') + '"/></g>';
      s += '<g><path d="M270 230 h26 l-3 40 h-20z" fill="#3c4a3a"/><rect x="268" y="226" width="30" height="5" fill="#2a352a"/></g>';
      s += '<g fill="' + (nuit ? '#16241a' : '#5f7d44') + '"><ellipse cx="20" cy="260" rx="40" ry="22"/><ellipse cx="120" cy="280" rx="45" ry="20"/><ellipse cx="380" cy="275" rx="40" ry="22"/></g>';
      s += '<g fill="#f2c230"><ellipse cx="320" cy="212" rx="8" ry="5"/><circle cx="314" cy="206" r="3.5"/></g>';
    } else {
      s += '<rect width="400" height="300" fill="' + (nuit ? '#1a1410' : '#5a3e2a') + '"/>';
      for (var i = 0; i < 12; i++) for (var j = 0; j < 9; j++) s += '<rect x="' + (j * 46 + (i % 2) * 23 - 10) + '" y="' + (i * 16) + '" width="42" height="13" fill="' + (nuit ? '#2a1d16' : '#7a4a32') + '" opacity=".8"/>';
      s += '<rect y="190" width="400" height="110" fill="' + (nuit ? '#120d0a' : '#3a2a1e') + '"/>';
      for (var k = 0; k < 8; k++) s += '<line x1="' + (k * 60 - 40) + '" y1="300" x2="' + (k * 50 + 20) + '" y2="190" stroke="#000" opacity=".25"/>';
      s += '<g><rect x="20" y="60" width="110" height="8" fill="#6a4a2a"/><rect x="20" y="110" width="110" height="8" fill="#6a4a2a"/><rect x="34" y="40" width="16" height="20" fill="#8a7a5a"/><rect x="56" y="46" width="22" height="14" fill="#a08a5a"/><rect x="90" y="92" width="30" height="18" fill="#7a6a4a"/></g>';
      s += '<g><rect x="200" y="120" width="120" height="90" fill="#2b2f33" stroke="#111" stroke-width="2"/><circle cx="260" cy="150" r="26" fill="#3b4045" stroke="#111" stroke-width="3"/><rect x="190" y="205" width="140" height="12" fill="#1b1f22"/><path d="M320 130 l40 -30" stroke="#2b2f33" stroke-width="8"/></g>';
      s += '<g><rect x="30" y="215" width="60" height="45" fill="#7a5a32" stroke="#3a2a16" stroke-width="2"/><path d="M30 215 l60 45 M90 215 l-60 45" stroke="#3a2a16" stroke-width="2"/><rect x="100" y="235" width="50" height="35" fill="#8a6a3a" stroke="#3a2a16" stroke-width="2"/></g>';
      s += '<g><line x1="160" y1="0" x2="160" y2="40" stroke="#111" stroke-width="2"/><circle cx="160" cy="46" r="8" fill="' + (nuit ? '#5a4a2a' : '#ffe7a0') + '"/></g>';
      s += '<g><rect x="340" y="200" width="40" height="70" fill="#4a3a2a" stroke="#2a1a0a" stroke-width="2"/><rect x="345" y="205" width="30" height="20" fill="#5a4a3a"/></g>';
    }
    s += '</svg>';
    return s;
  }
})();
