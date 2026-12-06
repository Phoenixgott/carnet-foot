/* L'Œil de Bastille — mini-jeu « filature »
   Maintiens « Avancer » pour suivre le suspect ; lâche quand il tousse / se retourne.
   S'il te voit bouger, le soupçon monte (100 % = repéré). Trop loin = perdu. Tenir jusqu'au bout = réussite.
   params : { duree: 25 (secondes, 8..180), suspect: 'Raymond' } */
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

  var TOUX = ['Hum… hum…', 'Kof ! Kof !', 'Atchoum !', '*sifflote*', 'Tiens…'];
  var PAUSES = ['(rallume sa cigarette)', '(refait son lacet)', '(regarde une vitrine)'];

  function svgUrl(s) { return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s) + '")'; }

  function bandeLointaine(nuit) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="160" viewBox="0 0 480 160">';
    var c = nuit ? '#141a33' : '#6a6070';
    var hs = [70, 95, 60, 110, 80, 100, 65, 90];
    for (var i = 0; i < 8; i++) {
      var x = i * 60, h = hs[i];
      s += '<rect x="' + x + '" y="' + (160 - h) + '" width="58" height="' + h + '" fill="' + c + '"/>';
      s += '<path d="M' + x + ' ' + (160 - h) + ' l29 -14 l29 14z" fill="' + c + '"/>';
      s += '<rect x="' + (x + 12) + '" y="' + (160 - h - 22) + '" width="5" height="12" fill="' + c + '"/>';
      for (var j = 0; j < 3; j++) if ((i + j) % 3 === 0) s += '<rect x="' + (x + 10 + j * 15) + '" y="' + (160 - h + 14) + '" width="6" height="8" fill="' + (nuit ? '#e8b04a' : '#b8a888') + '" opacity="' + (nuit ? '.55' : '.4') + '"/>';
    }
    return s + '</svg>';
  }
  function bandeProche(nuit) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="220" viewBox="0 0 600 220">';
    var murs = nuit ? ['#2a2440', '#33283a', '#262c44'] : ['#9a8468', '#a8927a', '#8e7e6a'];
    for (var i = 0; i < 4; i++) {
      var x = i * 150, m = murs[i % 3];
      s += '<rect x="' + x + '" y="20" width="148" height="200" fill="' + m + '"/>';
      s += '<rect x="' + x + '" y="20" width="148" height="10" fill="#000" opacity=".3"/>';
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
        var allume = nuit ? ((i * 7 + r * 3 + c * 5) % 4 === 0) : false;
        s += '<rect x="' + (x + 18 + c * 42) + '" y="' + (42 + r * 40) + '" width="24" height="30" fill="' + (allume ? '#f2c46a' : (nuit ? '#0e1022' : '#4a5260')) + '"/>';
        s += '<rect x="' + (x + 16 + c * 42) + '" y="' + (72 + r * 40) + '" width="28" height="3" fill="#000" opacity=".35"/>';
        if (allume) s += '<rect x="' + (x + 18 + c * 42) + '" y="' + (42 + r * 40) + '" width="24" height="30" fill="#fff3c0" opacity=".25"/>';
      }
      // rez-de-chaussée : boutique ou porte
      if (i === 1) {
        s += '<rect x="' + (x + 10) + '" y="168" width="128" height="52" fill="' + (nuit ? '#3a1a22' : '#5a3a2a') + '"/>';
        s += '<rect x="' + (x + 20) + '" y="176" width="70" height="44" fill="' + (nuit ? '#ffb070' : '#c8b898') + '" opacity="' + (nuit ? '.55' : '.7') + '"/>';
        s += '<text x="' + (x + 74) + '" y="164" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="bold" font-size="17" fill="' + (nuit ? '#ff3d5a' : '#a02a2a') + '">Bar Tabac</text>';
      } else if (i === 3) {
        s += '<rect x="' + (x + 14) + '" y="160" width="120" height="14" fill="#1a3a2a"/>';
        s += '<text x="' + (x + 74) + '" y="171" text-anchor="middle" font-family="Courier New,monospace" font-weight="bold" font-size="10" fill="#e8d8a8">IMPRIMERIE</text>';
        s += '<rect x="' + (x + 50) + '" y="178" width="48" height="42" fill="#1a1410"/>';
      } else {
        s += '<rect x="' + (x + 55) + '" y="168" width="38" height="52" rx="18" fill="' + (nuit ? '#15121c' : '#4a3a2a') + '"/>';
      }
    }
    return s + '</svg>';
  }
  function bandeLampes(nuit) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="220" viewBox="0 0 300 220">';
    if (nuit) s += '<path d="M150 58 L100 220 L200 220Z" fill="#ffd98a" opacity=".16"/><ellipse cx="150" cy="216" rx="52" ry="6" fill="#ffd98a" opacity=".28"/>';
    s += '<rect x="148" y="56" width="4" height="164" fill="#12141a"/>';
    s += '<path d="M140 56 h20 l-4 -16 h-12z" fill="#12141a"/>';
    s += '<rect x="144" y="44" width="12" height="10" fill="' + (nuit ? '#ffe9a8' : '#d8d0b8') + '"/>';
    s += '<path d="M146 220 h8 l2 -8 h-12z" fill="#12141a"/>';
    return s + '</svg>';
  }
  function bonhomme(cls, chapeau, couleur, journal) {
    var s = '<svg class="' + cls + '" viewBox="0 0 40 90" aria-hidden="true">';
    s += '<g class="mj-fil-jambe mj-fil-jambe-a"><path d="M17 58 l-3 28 h5 l2 -28z" fill="' + couleur + '"/><path d="M12 86 h8 v3 h-9z" fill="#0a0a0a"/></g>';
    s += '<g class="mj-fil-jambe mj-fil-jambe-b"><path d="M21 58 l1 28 h5 l-1 -28z" fill="' + couleur + '"/><path d="M21 86 h9 v3 h-9z" fill="#0a0a0a"/></g>';
    s += '<path d="M10 26 C10 20 30 20 30 26 L33 64 L7 64Z" fill="' + couleur + '"/>';
    s += '<path d="M19 26 l1 30" stroke="#000" stroke-width=".8" opacity=".5"/>';
    s += '<rect x="7" y="40" width="26" height="3" fill="#000" opacity=".35"/>';
    s += '<circle cx="20" cy="15" r="7" fill="#d8b890"/>';
    s += '<path d="M23 15 l4 2 l-4 1z" fill="#c8a880"/>';
    if (chapeau) s += '<path d="M9 11 h22 v2 h-22z M13 11 c0 -8 14 -8 14 0z" fill="#111"/>';
    if (journal) s += '<g class="mj-fil-journal"><rect x="16" y="6" width="22" height="26" fill="#efe6cf" stroke="#555" stroke-width=".6"/><rect x="18" y="8" width="18" height="3" fill="#222"/><path d="M18 14 h18 M18 17 h12 M18 20 h18 M18 23 h10 M18 26 h16" stroke="#777" stroke-width=".8"/></g>';
    return s + '</svg>';
  }

  NOIR.minijeux.enregistrer('filature', {
    titre: 'Filature',
    consigne: 'Maintiens « Avancer » pour le suivre. Quand il tousse, lâche tout : il va se retourner ! Ni trop près, ni trop loin.',
    demarrer: function (conteneur, params, api) {
      params = params || {};
      var S = O.session(conteneur, api, 'filature');
      var d = S.difficulte;
      var duree = O.nombre(params.duree, 25, 8, 180);
      var nom = O.texte(params.suspect, 'le suspect');
      var DMAX = [0, 46, 40, 34][d];
      var TROP_PRES = 6;
      var alerteDuree = [0, 1.15, 0.8, 0.55][d];
      var intervalle = [null, [3.6, 6.2], [2.6, 5], [1.9, 4]][d];
      var tauxVu = [0, 55, 75, 95][d];
      var VP = 2.3;

      var t = 0, dist = 16, pos = 0, soupcon = 0, appui = false;
      var dureeRetourne = O.hasard(1.3, 2.2);
      var etat = 'marche', etatT = 0, prochain = 2.2 + O.hasard(intervalle[0], intervalle[1]) * 0.6, vs = 1.35;

      var R = S.racine;
      // HUD
      var hud = O.el('div', 'mj-hud');
      var b1 = O.el('div', 'mj-hud-bloc');
      b1.appendChild(O.el('span', 'mj-etiquette', 'Temps'));
      var vT = O.el('span', 'mj-valeur'); vT.setAttribute('data-test', 'filature-temps');
      b1.appendChild(vT);
      var b2 = O.el('div', 'mj-hud-bloc mj-droite mj-fil-soupcon');
      b2.appendChild(O.el('span', 'mj-etiquette', 'Soupçon'));
      var jS = O.el('div', 'mj-jauge mj-rouge'); jS.appendChild(O.el('i')); jS.setAttribute('data-test', 'filature-soupcon');
      b2.appendChild(jS);
      hud.appendChild(b1); hud.appendChild(b2);
      R.appendChild(hud);

      var distBloc = O.el('div', 'mj-fil-distance');
      distBloc.setAttribute('data-test', 'filature-distance');
      distBloc.innerHTML = '<span class="mj-fil-zone-pres"></span><span class="mj-fil-zone-loin"></span><i class="mj-fil-marqueur"></i>' +
        '<span class="mj-fil-legende mj-fil-l1">trop près</span><span class="mj-fil-legende mj-fil-l2">bonne distance</span><span class="mj-fil-legende mj-fil-l3">perdu</span>';
      distBloc.querySelector('.mj-fil-zone-pres').style.width = (TROP_PRES / DMAX * 100) + '%';
      distBloc.querySelector('.mj-fil-zone-loin').style.width = (100 - 0.82 * 100) + '%';
      var marqueur = distBloc.querySelector('.mj-fil-marqueur');
      R.appendChild(distBloc);

      // rue
      var rue = O.el('div', 'mj-fil-rue');
      rue.setAttribute('data-test', 'filature-rue');
      var lLoin = O.el('div', 'mj-fil-couche mj-fil-loin'); lLoin.style.backgroundImage = svgUrl(bandeLointaine(S.nuit));
      var lProche = O.el('div', 'mj-fil-couche mj-fil-proche'); lProche.style.backgroundImage = svgUrl(bandeProche(S.nuit));
      var lLampes = O.el('div', 'mj-fil-couche mj-fil-lampes'); lLampes.style.backgroundImage = svgUrl(bandeLampes(S.nuit));
      var trottoir = O.el('div', 'mj-fil-trottoir');
      rue.appendChild(O.el('div', 'mj-fil-ciel'));
      rue.appendChild(lLoin); rue.appendChild(lProche); rue.appendChild(trottoir); rue.appendChild(lLampes);
      var victor = O.el('div', 'mj-fil-perso mj-fil-victor');
      victor.innerHTML = bonhomme('mj-fil-corps', true, '#7a5a3a', true);
      var suspect = O.el('div', 'mj-fil-perso mj-fil-suspect');
      suspect.setAttribute('data-test', 'filature-suspect');
      suspect.innerHTML = bonhomme('mj-fil-corps', true, '#1e2330', false);
      var bulle = O.el('div', 'mj-fil-bulle');
      suspect.appendChild(bulle);
      var nomEl = O.el('div', 'mj-fil-nom', nom);
      suspect.appendChild(nomEl);
      rue.appendChild(victor); rue.appendChild(suspect);
      var oeil = O.el('div', 'mj-fil-oeil');
      rue.appendChild(oeil);
      R.appendChild(rue);

      var msg = O.el('p', 'mj-message', 'Il démarre. Reste dans son sillage…');
      msg.setAttribute('aria-live', 'polite'); msg.setAttribute('data-test', 'mj-message');
      R.appendChild(msg);
      var actions = O.el('div', 'mj-actions');
      var btn = O.bouton('mj-btn-principal mj-btn-large mj-fil-btn', 'Avancer', 'filature-avancer');
      btn.setAttribute('aria-pressed', 'false');
      actions.appendChild(btn);
      R.appendChild(actions);

      // ----- contrôles (maintenir) -----
      var pointeurs = {};
      function majAppui() {
        var n = Object.keys(pointeurs).length;
        appui = n > 0 && S.actif();
        btn.classList.toggle('mj-appuye', appui);
        btn.setAttribute('aria-pressed', appui ? 'true' : 'false');
      }
      function bas(e) {
        if (!S.actif()) return;
        e.preventDefault();
        pointeurs[e.pointerId] = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
        majAppui();
      }
      function haut(e) { delete pointeurs[e.pointerId]; majAppui(); }
      [btn, rue].forEach(function (cible) {
        S.ecouter(cible, 'pointerdown', bas);
        S.ecouter(cible, 'pointerup', haut);
        S.ecouter(cible, 'pointercancel', haut);
        S.ecouter(cible, 'lostpointercapture', haut);
        S.ecouter(cible, 'contextmenu', function (e) { e.preventDefault(); });
      });
      var TOUCHES = { ' ': 1, ArrowRight: 1, ArrowUp: 1, Enter: 1 };
      S.ecouter(window, 'keydown', function (e) {
        if (!TOUCHES[e.key]) return;
        e.preventDefault();
        if (!S.actif()) return;
        pointeurs.clavier = true; majAppui();
      });
      S.ecouter(window, 'keyup', function (e) { if (TOUCHES[e.key]) { delete pointeurs.clavier; majAppui(); } });
      S.ecouter(window, 'blur', function () { pointeurs = {}; majAppui(); });

      function changer(e) {
        etat = e; etatT = 0;
        suspect.className = 'mj-fil-perso mj-fil-suspect mj-fil-' + e;
        R.setAttribute('data-suspect', e);
        if (e === 'alerte') { bulle.textContent = O.choisir(TOUX); S.son('pas'); }
        else if (e === 'retourne') { bulle.textContent = '?'; S.vibrer(20); }
        else if (e === 'pause') bulle.textContent = O.choisir(PAUSES);
        else bulle.textContent = '';
      }
      changer('marche');

      var dernierPas = 0, lw = 0;
      function rendu() {
        var w = rue.clientWidth || 360;
        if (w !== lw) lw = w;
        var pxM = w * 0.8 / 50;
        var off = pos * pxM;
        lLoin.style.backgroundPosition = (-off * 0.3).toFixed(1) + 'px 100%';
        lProche.style.backgroundPosition = (-off).toFixed(1) + 'px 100%';
        lLampes.style.backgroundPosition = (-off * 1.25).toFixed(1) + 'px 100%';
        trottoir.style.backgroundPosition = (-off * 1.25).toFixed(1) + 'px 0';
        suspect.style.left = (w * 0.14 + dist * pxM) + 'px';
        victor.classList.toggle('mj-fil-avance', appui);
        var reste = Math.max(0, duree - t);
        vT.textContent = Math.ceil(reste) + ' s';
        jS.firstChild.style.width = soupcon + '%';
        marqueur.style.left = Math.min(100, dist / DMAX * 100) + '%';
        marqueur.classList.toggle('mj-fil-danger', dist < TROP_PRES || dist > DMAX * 0.82);
        oeil.style.opacity = etat === 'retourne' ? Math.min(1, 0.4 + soupcon / 100) : 0;
        R.setAttribute('data-distance', dist.toFixed(1));
        R.setAttribute('data-soupcon', String(Math.round(soupcon)));
        R.setAttribute('data-temps', String(Math.ceil(reste)));
      }

      S.boucle(function (dt) {
        if (!S.actif()) return false;
        t += dt; etatT += dt;
        // comportement du suspect
        if (etat === 'marche') {
          vs = 1.35 + Math.sin(t * 0.7) * 0.2;
          prochain -= dt;
          if (prochain <= 0) {
            if (Math.random() < 0.22) changer('pause');
            else changer('alerte');
          }
        } else if (etat === 'alerte') {
          vs = 0.55;
          if (etatT >= alerteDuree) {
            if (d === 3 && Math.random() < 0.2) { changer('marche'); prochain = O.hasard(1, 2); }
            else changer('retourne');
          }
        } else if (etat === 'retourne') {
          vs = 0;
          if (etatT >= dureeRetourne) { changer('marche'); prochain = O.hasard(intervalle[0], intervalle[1]); dureeRetourne = O.hasard(1.3, 2.2); }
        } else if (etat === 'pause') {
          vs = 0;
          if (etatT >= 1.6) { changer('marche'); prochain = O.hasard(intervalle[0], intervalle[1]); }
        }
        var vp = appui ? VP : 0;
        dist += (vs - vp) * dt;
        if (dist < 1.5) dist = 1.5;
        pos += vp * dt;
        if (appui) { dernierPas += dt; if (dernierPas > 0.45) { dernierPas = 0; S.son('pas'); } }
        // soupçon
        var vu = false;
        if (etat === 'retourne' && etatT > 0.18 && appui) {
          soupcon += tauxVu * (1 + Math.max(0, (20 - dist) / 20)) * dt; vu = true;
        } else if (dist < TROP_PRES) {
          soupcon += 28 * dt; vu = true;
        } else soupcon = Math.max(0, soupcon - 6 * dt);
        soupcon = Math.min(100, soupcon);
        if (vu && Math.floor((t - dt) * 4) !== Math.floor(t * 4)) S.vibrer(30);
        // messages
        if (etat === 'retourne' && appui) msg.textContent = 'Il te regarde ! Fige-toi !';
        else if (etat === 'retourne') msg.textContent = 'Tu lis ton journal. Très naturel.';
        else if (etat === 'alerte') msg.textContent = 'Il tousse… attention !';
        else if (dist < TROP_PRES) msg.textContent = 'Trop près ! Tu sens son eau de Cologne.';
        else if (dist > DMAX * 0.82) msg.textContent = 'Il s’éloigne… presse le pas !';
        else if (etat === 'pause') msg.textContent = 'Il s’arrête. Profites-en, mais pas trop.';
        else msg.textContent = 'Reste dans son sillage…';
        msg.className = 'mj-message' + ((etat === 'retourne' && appui) || dist < TROP_PRES || dist > DMAX * 0.82 ? ' mj-ko' : '');
        rendu();
        // fin ?
        if (soupcon >= 100) {
          pointeurs = {}; majAppui();
          changer('retourne'); bulle.textContent = '!';
          S.finir(false, { titre: 'Repéré !', texte: nom.charAt(0).toUpperCase() + nom.slice(1) + ' te fait un petit signe… et file.' });
          return false;
        }
        if (dist >= DMAX) {
          pointeurs = {}; majAppui();
          S.finir(false, { titre: 'Perdu de vue', texte: 'Paris est grand, et lui, il est petit.' });
          return false;
        }
        if (t >= duree) {
          pointeurs = {}; majAppui();
          S.finir(true, { titre: 'Filé !', texte: 'Il ne t’a pas vu. Tu sais où il va.', score: Math.round(100 - soupcon) });
          return false;
        }
      });
      rendu();
      return S.nettoyer;
    }
  });
})();
