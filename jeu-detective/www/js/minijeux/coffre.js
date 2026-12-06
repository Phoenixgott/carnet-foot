/* L'Œil de Bastille — mini-jeu « coffre »
   Molette de coffre-fort, code à 4 chiffres, retours façon Mastermind.
   params : { code: '1974' (4 chiffres ; aléatoire si absent/invalide), essais: 8 (3..15),
              indices: ['...'] (facultatif : révélés au fil des essais ratés) } */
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

  var RATES = [
    'Le coffre reste de marbre. Enfin, d’acier.',
    'Rien. Même pas un grincement de politesse.',
    'Le cadran a l’air de se moquer de toi.',
    'Presque ? Peut-être. Le coffre ne dit rien.',
    'On n’entend que ton cœur. Et la pendule.'
  ];

  NOIR.minijeux.enregistrer('coffre', {
    titre: 'Le coffre-fort',
    indicesInternes: true,
    consigne: 'Tourne la molette pour composer 4 chiffres, puis essaie. Voyant vert : bon chiffre bien placé. Voyant ambre : bon chiffre mal placé.',
    demarrer: function (conteneur, params, api) {
      params = params || {};
      var S = O.session(conteneur, api, 'coffre');
      var d = S.difficulte;
      var code = String(params.code == null ? '' : params.code).replace(/\D/g, '');
      if (code.length !== 4) {
        code = code.length > 4 ? code.slice(0, 4) : '';
        while (code.length < 4) code += String(Math.floor(Math.random() * 10));
      }
      var essaisMax = O.entier(O.entier(params.essais, 8, 1, 20) + [0, 2, 0, -2][d], 8, 3, 15);
      var indices = Array.isArray(params.indices) ? params.indices.filter(function (x) { return typeof x === 'string' && x.trim(); }) : [];
      var chiffres = [0, 0, 0, 0], sel = 0, essais = 0, indicesVus = 0, indicesDemandes = 0, occupe = false;

      var R = S.racine;
      // HUD
      var hud = O.el('div', 'mj-hud');
      var b1 = O.el('div', 'mj-hud-bloc');
      b1.appendChild(O.el('span', 'mj-etiquette', 'Essais'));
      var vEssais = O.el('span', 'mj-valeur'); vEssais.setAttribute('data-test', 'coffre-essais');
      b1.appendChild(vEssais);
      var b2 = O.el('div', 'mj-hud-bloc mj-droite mj-cof-legende');
      b2.innerHTML = '<i class="mj-voyant mj-voyant-bien"></i><span>bien placé</span><i class="mj-voyant mj-voyant-mal"></i><span>mal placé</span>';
      hud.appendChild(b1); hud.appendChild(b2);
      R.appendChild(hud);

      // porte du coffre
      var porte = O.el('div', 'mj-cof-porte');
      porte.setAttribute('data-test', 'coffre-porte');
      var rivets = O.el('div', 'mj-cof-rivets'); porte.appendChild(rivets);
      porte.appendChild(O.el('div', 'mj-cof-plaque', 'Fichet & Fils — Paris'));
      var compteur = O.el('div', 'mj-cof-compteur');
      var slots = [];
      for (var i = 0; i < 4; i++) {
        var sl = O.bouton('mj-cof-chiffre', '0', 'coffre-chiffre-' + i);
        sl.setAttribute('aria-label', 'Chiffre ' + (i + 1));
        (function (k) { S.ecouter(sl, 'click', function () { if (!S.actif()) return; choisirSlot(k); S.son('clic'); }); })(i);
        slots.push(sl); compteur.appendChild(sl);
      }
      porte.appendChild(compteur);

      var ligneMolette = O.el('div', 'mj-cof-ligne-molette');
      var moins = O.bouton('mj-cof-fleche', '−', 'coffre-moins'); moins.setAttribute('aria-label', 'Chiffre précédent');
      var plus = O.bouton('mj-cof-fleche', '+', 'coffre-plus'); plus.setAttribute('aria-label', 'Chiffre suivant');
      var molette = O.el('div', 'mj-cof-molette');
      molette.setAttribute('data-test', 'coffre-molette');
      molette.innerHTML = dessinerMolette();
      var disque = molette.querySelector('.mj-cof-disque');
      var suivant = O.bouton('mj-cof-ok', 'OK', 'coffre-suivant'); suivant.setAttribute('aria-label', 'Chiffre suivant de la combinaison');
      molette.appendChild(suivant);
      ligneMolette.appendChild(moins); ligneMolette.appendChild(molette); ligneMolette.appendChild(plus);
      porte.appendChild(ligneMolette);
      R.appendChild(porte);

      var msg = O.el('p', 'mj-message', 'Fais tourner la molette. Doucement, c’est du Fichet.');
      msg.setAttribute('aria-live', 'polite'); msg.setAttribute('data-test', 'mj-message');
      R.appendChild(msg);

      var note = O.el('div', 'mj-cof-note');
      note.setAttribute('data-test', 'coffre-indices');
      note.hidden = true;
      R.appendChild(note);

      var actions = O.el('div', 'mj-actions');
      var essayer = O.bouton('mj-btn-principal mj-btn-large', 'Essayer', 'coffre-essayer');
      actions.appendChild(essayer);
      var btnIndice = null;
      if (indices.length) {
        btnIndice = O.bouton('mj-btn-discret mj-btn-ginette', 'Indice', 'coffre-indice');
        btnIndice.setAttribute('aria-label', 'Révéler un indice');
        actions.appendChild(btnIndice);
      }
      R.appendChild(actions);

      var histo = O.el('ol', 'mj-cof-historique');
      histo.setAttribute('data-test', 'coffre-historique');
      R.appendChild(histo);

      // ----- état de la molette -----
      var angle = 0, angleCible = 0;
      function chiffreDeAngle(a) { return ((Math.round(-a / 36) % 10) + 10) % 10; }
      function majSlots() {
        for (var i = 0; i < 4; i++) {
          slots[i].textContent = String(chiffres[i]);
          slots[i].classList.toggle('mj-actif', i === sel);
        }
        vEssais.textContent = (essaisMax - essais) + ' / ' + essaisMax;
        vEssais.classList.toggle('mj-alerte', essaisMax - essais <= 2);
        R.setAttribute('data-essais', String(essaisMax - essais));
        R.setAttribute('data-saisie', chiffres.join(''));
      }
      function tournerVers(ch) {
        // amène l'angle au plus proche équivalent du chiffre voulu
        var cur = chiffreDeAngle(angleCible);
        var delta = ((cur - ch) % 10 + 10) % 10; if (delta > 5) delta -= 10;
        angleCible += delta * 36;
      }
      function choisirSlot(k) { sel = (k + 4) % 4; tournerVers(chiffres[sel]); majSlots(); }
      function regler(ch) {
        ch = ((ch % 10) + 10) % 10;
        if (ch !== chiffres[sel]) { chiffres[sel] = ch; S.son('clic'); S.vibrer(6); }
        majSlots();
      }

      S.boucle(function (dt) {
        if (glisse) return;
        angle += (angleCible - angle) * Math.min(1, dt * 12);
        disque.setAttribute('transform', 'rotate(' + angle.toFixed(2) + ' 100 100)');
      });

      // glisser la molette
      var glisse = false, angleDepart = 0, angleInitial = 0, pid = null;
      function angleDu(e) {
        var r = molette.getBoundingClientRect();
        return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
      }
      S.ecouter(molette, 'pointerdown', function (e) {
        if (!S.actif() || e.target === suivant) return;
        glisse = true; pid = e.pointerId; angleDepart = angleDu(e); angleInitial = angle;
        try { molette.setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
        e.preventDefault();
      });
      S.ecouter(molette, 'pointermove', function (e) {
        if (!glisse || e.pointerId !== pid) return;
        var da = angleDu(e) - angleDepart;
        if (da > 180) da -= 360; if (da < -180) da += 360;
        angle = angleInitial + da;
        disque.setAttribute('transform', 'rotate(' + angle.toFixed(2) + ' 100 100)');
        regler(chiffreDeAngle(angle));
      });
      function lacher(e) {
        if (!glisse || (e && e.pointerId !== pid)) return;
        glisse = false;
        angleCible = Math.round(angle / 36) * 36;
        regler(chiffreDeAngle(angleCible));
      }
      S.ecouter(molette, 'pointerup', lacher);
      S.ecouter(molette, 'pointercancel', lacher);

      function pas(delta) { if (!S.actif() || occupe) return; angleCible -= delta * 36; regler(chiffres[sel] + delta); }
      S.ecouter(plus, 'click', function () { pas(1); });
      S.ecouter(moins, 'click', function () { pas(-1); });
      S.ecouter(suivant, 'click', function (e) { e.stopPropagation(); if (!S.actif()) return; S.son('clic'); choisirSlot(sel + 1); });
      S.ecouter(essayer, 'click', function () { tenter(); });
      S.ecouter(window, 'keydown', function (e) {
        if (!S.actif()) return;
        var tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (/^[0-9]$/.test(e.key)) { e.preventDefault(); tournerVers(+e.key); regler(+e.key); choisirSlot(sel + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); pas(1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); pas(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); choisirSlot(sel + 1); }
        else if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); choisirSlot(sel - 1); }
        else if (e.key === 'Enter' && tag !== 'BUTTON') { e.preventDefault(); tenter(); }
      });

      function montrerIndice() {
        if (indicesVus >= indices.length) return;
        indicesVus++;
        note.hidden = false;
        note.innerHTML = '';
        note.appendChild(O.el('strong', null, 'Pense-bête'));
        for (var j = 0; j < indicesVus; j++) note.appendChild(O.el('p', null, indices[j]));
        R.setAttribute('data-indices', String(indicesVus));
        S.son('indice');
        S.effet(note, 'mj-apparait', 400);
        if (btnIndice && indicesVus >= indices.length) btnIndice.disabled = true;
      }
      if (btnIndice) S.ecouter(btnIndice, 'click', function () { if (S.actif()) { montrerIndice(); indicesDemandes++; } });

      function evaluer(prop) {
        var bien = 0, mal = 0, restC = {}, restP = {};
        for (var i = 0; i < 4; i++) {
          if (prop[i] === code[i]) bien++;
          else { restC[code[i]] = (restC[code[i]] || 0) + 1; restP[prop[i]] = (restP[prop[i]] || 0) + 1; }
        }
        for (var k in restP) if (restC[k]) mal += Math.min(restP[k], restC[k]);
        return { bien: bien, mal: mal };
      }

      function tenter() {
        if (!S.actif() || occupe) return;
        occupe = true;
        essayer.disabled = true;
        var prop = chiffres.join('');
        var r = evaluer(prop);
        essais++;
        var li = O.el('li', 'mj-cof-ligne');
        li.setAttribute('data-bien', String(r.bien));
        li.setAttribute('data-mal', String(r.mal));
        li.setAttribute('data-code', prop);
        li.appendChild(O.el('span', 'mj-cof-num', String(essais) + '.'));
        li.appendChild(O.el('span', 'mj-cof-prop', prop));
        var voy = O.el('span', 'mj-cof-voyants');
        var types = [];
        for (var i = 0; i < 4; i++) types.push(i < r.bien ? 'bien' : (i < r.bien + r.mal ? 'mal' : 'eteint'));
        var lampes = types.map(function () { var v = O.el('i', 'mj-voyant'); voy.appendChild(v); return v; });
        li.appendChild(voy);
        histo.insertBefore(li, histo.firstChild);
        majSlots();
        S.effet(porte, 'mj-cof-tac', 300);
        // les voyants s'allument un par un
        types.forEach(function (t, k) {
          S.apres(140 * (k + 1), function () {
            lampes[k].className = 'mj-voyant mj-voyant-' + t;
            if (t !== 'eteint') S.son('clic');
          });
        });
        S.apres(140 * 5 + 60, function () {
          occupe = false;
          essayer.disabled = false;
          if (r.bien === 4) {
            msg.className = 'mj-message mj-ok';
            msg.textContent = 'Clac-clac-clonk. Le coffre s’ouvre !';
            porte.classList.add('mj-cof-ouvert');
            S.son('porte');
            S.finir(true, { titre: 'Ouvert\u00a0!', texte: 'Combinaison ' + code + '.', score: Math.max(10, (essaisMax - essais + 1) * 10 - indicesDemandes * 5) });
            return;
          }
          if (essais >= essaisMax) {
            msg.className = 'mj-message mj-ko';
            msg.textContent = 'La molette se bloque. C’était ' + code + '.';
            S.finir(false, { titre: 'Bloqué', texte: 'C’était ' + code + '. Le coffre garde ses secrets.' });
            return;
          }
          msg.className = 'mj-message';
          msg.textContent = r.bien + r.mal === 0 ? 'Aucun de ces chiffres. Ça élimine, au moins.' : O.choisir(RATES);
          S.vibrer(30);
          // indices révélés automatiquement après quelques ratés
          if (indicesVus < indices.length && essais >= 2 + indicesVus * 2) montrerIndice();
          choisirSlot(0);
        });
      }

      majSlots();
      return S.nettoyer;
    }
  });

  function dessinerMolette() {
    var s = '<svg viewBox="0 0 200 200" aria-hidden="true">';
    s += '<defs><radialGradient id="mjCofMetal" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#d9dde0"/><stop offset=".55" stop-color="#8d969d"/><stop offset="1" stop-color="#3b4248"/></radialGradient>' +
      '<radialGradient id="mjCofCentre" cx=".4" cy=".35" r=".9"><stop offset="0" stop-color="#4a5359"/><stop offset="1" stop-color="#15191c"/></radialGradient></defs>';
    s += '<circle cx="100" cy="100" r="98" fill="#111" opacity=".55"/>';
    s += '<g class="mj-cof-disque">';
    s += '<circle cx="100" cy="100" r="94" fill="url(#mjCofMetal)" stroke="#2a2f33" stroke-width="2"/>';
    for (var k = 0; k < 60; k++) {
      var a = k * 6 * Math.PI / 180;
      s += '<line x1="' + (100 + Math.sin(a) * 94).toFixed(1) + '" y1="' + (100 - Math.cos(a) * 94).toFixed(1) + '" x2="' + (100 + Math.sin(a) * 88).toFixed(1) + '" y2="' + (100 - Math.cos(a) * 88).toFixed(1) + '" stroke="#2a2f33" stroke-width="1.4"/>';
    }
    s += '<circle cx="100" cy="100" r="84" fill="#20262b" stroke="#6d767d" stroke-width="1"/>';
    for (var i = 0; i < 10; i++) {
      var b = i * 36 * Math.PI / 180;
      var x = 100 + Math.sin(b) * 66, y = 100 - Math.cos(b) * 66;
      s += '<text x="' + x.toFixed(1) + '" y="' + (y + 7).toFixed(1) + '" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="21" fill="#f0e2c0" transform="rotate(' + (i * 36) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')">' + i + '</text>';
      for (var m = 1; m < 4; m++) {
        var c = (i * 36 + m * 9) * Math.PI / 180;
        s += '<line x1="' + (100 + Math.sin(c) * 84).toFixed(1) + '" y1="' + (100 - Math.cos(c) * 84).toFixed(1) + '" x2="' + (100 + Math.sin(c) * 79).toFixed(1) + '" y2="' + (100 - Math.cos(c) * 79).toFixed(1) + '" stroke="#b9a57e" stroke-width="1"/>';
      }
      s += '<line x1="' + (100 + Math.sin(b) * 84).toFixed(1) + '" y1="' + (100 - Math.cos(b) * 84).toFixed(1) + '" x2="' + (100 + Math.sin(b) * 76).toFixed(1) + '" y2="' + (100 - Math.cos(b) * 76).toFixed(1) + '" stroke="#f0e2c0" stroke-width="2"/>';
    }
    s += '<circle cx="100" cy="100" r="42" fill="url(#mjCofCentre)" stroke="#8d969d" stroke-width="2"/>';
    s += '</g>';
    s += '<path d="M92 0 L108 0 L100 14 Z" fill="#e2483d" stroke="#5a120c" stroke-width="1"/>';
    s += '</svg>';
    return s;
  }
})();
