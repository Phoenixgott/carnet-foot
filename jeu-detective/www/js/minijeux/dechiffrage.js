/* L'Œil de Bastille — mini-jeu « dechiffrage »
   Le moteur fournit le message EN CLAIR ; il est affiché chiffré (César sur A-Z, accents enlevés).
   Le joueur tourne la roue de décalage (aperçu en direct), puis valide quand c'est lisible
   — ou tape `reponse` si elle est fournie.
   params : { message: 'texte en clair', decalage: 3 (1..25), reponse: '...' (facultatif), essais: 3 (1..6) } */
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

  var MESSAGE_DEFAUT = 'Rendez-vous ce soir à minuit, quai de la Tournelle. Apportez le canard.';
  var FREQ = { A: 7.6, B: 0.9, C: 3.3, D: 3.7, E: 14.7, F: 1.1, G: 0.9, H: 0.7, I: 7.5, J: 0.6, K: 0.1, L: 5.5, M: 3, N: 7.1, O: 5.8, P: 3, Q: 1.4, R: 6.7, S: 7.9, T: 7.2, U: 6.3, V: 1.8, W: 0.1, X: 0.4, Y: 0.3, Z: 0.1 };
  var RATES = [
    'Ça ressemble à du flamand de Lorraine.',
    'Même un typographe ivre n’écrirait pas ça.',
    'C’est du chinois. Et tu ne lis pas le chinois.',
    'Si c’est du français, c’est celui du commissaire.'
  ];

  function sansAccents(s) {
    return String(s).replace(/[Œœ]/g, function (c) { return c === 'Œ' ? 'OE' : 'oe'; })
      .replace(/[Ææ]/g, function (c) { return c === 'Æ' ? 'AE' : 'ae'; })
      .normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  }
  function decaler(s, k) {
    return s.replace(/[A-Z]/g, function (c) { return String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + k) % 26 + 26) % 26); });
  }
  function score(s) {
    var n = 0, tot = 0, c = {};
    s.replace(/[A-Z]/g, function (x) { c[x] = (c[x] || 0) + 1; n++; return x; });
    if (!n) return 0;
    for (var l in FREQ) tot += FREQ[l] * (c[l] || 0) / n;
    return tot;
  }

  NOIR.minijeux.enregistrer('dechiffrage', {
    titre: 'Message codé',
    consigne: 'Tourne la roue : chaque lettre du message est décalée dans l’alphabet. Quand le texte devient lisible, valide !',
    demarrer: function (conteneur, params, api) {
      params = params || {};
      var S = O.session(conteneur, api, 'dechiffrage');
      var d = S.difficulte;
      var clair = sansAccents(O.texte(params.message, MESSAGE_DEFAUT));
      if (!/[A-Z]/.test(clair)) clair = sansAccents(MESSAGE_DEFAUT);
      var dec = ((O.entier(params.decalage, 3, -1000, 1000) % 26) + 26) % 26;
      if (dec === 0) dec = 3;
      var reponse = O.texte(params.reponse, '');
      var repN = reponse ? O.normaliser(reponse) : '';
      var essaisMax = O.entier(O.entier(params.essais, 3, 1, 6) + [0, 1, 0, -1][d], 3, 1, 7);
      var chiffre = decaler(clair, dec);
      var k = 0, erreurs = 0;
      // lisibilité de chaque décalage (pour le « flair » en facile)
      var scores = [], smin = Infinity, smax = -Infinity;
      for (var t = 0; t < 26; t++) { var sc = score(decaler(chiffre, -t)); scores.push(sc); smin = Math.min(smin, sc); smax = Math.max(smax, sc); }

      var R = S.racine;
      var hud = O.el('div', 'mj-hud');
      var b1 = O.el('div', 'mj-hud-bloc');
      b1.appendChild(O.el('span', 'mj-etiquette', 'Essais'));
      var pts = O.el('span', 'mj-points'); pts.setAttribute('data-test', 'dechiffrage-essais');
      b1.appendChild(pts); hud.appendChild(b1);
      var b2 = O.el('div', 'mj-hud-bloc mj-droite');
      b2.appendChild(O.el('span', 'mj-etiquette', 'Décalage'));
      var vDec = O.el('span', 'mj-valeur mj-dec-valeur'); vDec.setAttribute('data-test', 'dechiffrage-valeur');
      b2.appendChild(vDec); hud.appendChild(b2);
      R.appendChild(hud);

      var bande = O.el('div', 'mj-dec-bande');
      bande.appendChild(O.el('div', 'mj-dec-titre', 'Message intercepté'));
      var txtChiffre = O.el('p', 'mj-dec-texte mj-dec-chiffre', chiffre);
      txtChiffre.setAttribute('data-test', 'dechiffrage-chiffre');
      bande.appendChild(txtChiffre);
      bande.appendChild(O.el('div', 'mj-dec-titre mj-dec-titre-lecture', d === 3 ? 'Ta lecture (début seulement)' : 'Ta lecture'));
      var apercu = O.el('p', 'mj-dec-texte mj-dec-apercu');
      apercu.setAttribute('data-test', 'dechiffrage-apercu');
      apercu.setAttribute('aria-live', 'polite');
      bande.appendChild(apercu);
      var flair = null;
      if (d === 1) {
        var fl = O.el('div', 'mj-dec-flair');
        fl.appendChild(O.el('span', 'mj-etiquette', 'Flair de Bastille'));
        flair = O.el('div', 'mj-jauge'); flair.appendChild(O.el('i'));
        fl.appendChild(flair);
        bande.appendChild(fl);
      }
      R.appendChild(bande);

      var ligne = O.el('div', 'mj-dec-ligne');
      var moins = O.bouton('mj-cof-fleche', '◀', 'dechiffrage-moins'); moins.setAttribute('aria-label', 'Décalage moins un');
      var plus = O.bouton('mj-cof-fleche', '▶', 'dechiffrage-plus'); plus.setAttribute('aria-label', 'Décalage plus un');
      var roue = O.el('div', 'mj-dec-roue');
      roue.setAttribute('data-test', 'dechiffrage-roue');
      roue.innerHTML = dessinerRoue();
      var disque = roue.querySelector('.mj-dec-disque');
      var centre = roue.querySelector('.mj-dec-centre');
      ligne.appendChild(moins); ligne.appendChild(roue); ligne.appendChild(plus);
      R.appendChild(ligne);

      var msg = O.el('p', 'mj-message', 'Lis la lettre du disque intérieur, remplace-la par celle du cercle extérieur.');
      msg.setAttribute('aria-live', 'polite'); msg.setAttribute('data-test', 'mj-message');
      R.appendChild(msg);

      var champ = null, valider;
      if (repN) {
        var form = O.el('form', 'mj-enigme-form');
        form.setAttribute('autocomplete', 'off'); form.setAttribute('novalidate', '');
        champ = O.el('input', 'mj-champ');
        champ.type = 'text'; champ.placeholder = 'Ta réponse…';
        champ.setAttribute('aria-label', 'Réponse cachée dans le message');
        champ.setAttribute('data-test', 'dechiffrage-champ');
        champ.setAttribute('autocapitalize', 'off'); champ.setAttribute('autocorrect', 'off');
        champ.setAttribute('spellcheck', 'false'); champ.setAttribute('enterkeyhint', 'done');
        champ.maxLength = 80;
        valider = O.el('button', 'mj-btn mj-btn-principal', 'Valider');
        valider.type = 'submit'; valider.setAttribute('data-test', 'dechiffrage-valider');
        form.appendChild(champ); form.appendChild(valider);
        R.appendChild(form);
        S.ecouter(form, 'submit', function (e) { e.preventDefault(); verifier(); });
        S.ecouter(champ, 'focus', function () { S.apres(250, function () { try { form.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { /* rien */ } }); });
      } else {
        var actions = O.el('div', 'mj-actions');
        valider = O.bouton('mj-btn-principal mj-btn-large', 'C’est lisible !', 'dechiffrage-valider');
        actions.appendChild(valider);
        R.appendChild(actions);
        S.ecouter(valider, 'click', verifier);
      }

      function majHud() {
        var h = '';
        for (var i = 0; i < essaisMax; i++) h += '<i class="mj-point' + (i < erreurs ? ' mj-point-perdu' : ' mj-point-ok') + '"></i>';
        pts.innerHTML = h;
        vDec.textContent = String(k);
        centre.textContent = String(k);
        R.setAttribute('data-decalage', String(k));
        R.setAttribute('data-erreurs', String(erreurs));
        var lu = decaler(chiffre, -k);
        if (d === 3) {
          var coupe = Math.min(lu.length, 14);
          apercu.textContent = lu.slice(0, coupe) + (coupe < lu.length ? ' …' : '');
        } else apercu.textContent = lu;
        apercu.classList.toggle('mj-dec-lisible', k === dec && d === 1);
        if (flair) flair.firstChild.style.width = (smax > smin ? Math.round(100 * (scores[k] - smin) / (smax - smin)) : 0) + '%';
      }
      function regler(nk) {
        nk = ((nk % 26) + 26) % 26;
        if (nk !== k) { k = nk; S.son('clic'); S.vibrer(5); majHud(); }
      }

      function verifier() {
        if (!S.actif()) return;
        var ok;
        if (repN) {
          var v = O.normaliser(champ.value);
          if (!v) { msg.className = 'mj-message'; msg.textContent = 'Déchiffre, puis tape ce que le message t’apprend.'; return; }
          var art = /^(le|la|les|l|un|une|des|du|de|d) /;
          ok = v === repN || v.replace(art, '') === repN.replace(art, '') || v.replace(/ /g, '') === repN.replace(/ /g, '');
        } else ok = k === dec;
        if (ok) {
          k = dec; majHud(); apercu.textContent = clair;
          apercu.classList.add('mj-dec-lisible');
          msg.className = 'mj-message mj-ok';
          msg.textContent = 'Lu et approuvé. Le typographe n’a qu’à bien se tenir.';
          if (champ) { champ.disabled = true; champ.classList.add('mj-juste'); try { champ.blur(); } catch (x) { /* rien */ } }
          valider.disabled = true;
          S.finir(true, { titre: 'Déchiffré !', texte: 'Décalage de ' + dec + '.', score: Math.max(10, 100 - erreurs * 30) });
          return;
        }
        erreurs++;
        majHud();
        S.son('echec'); S.vibrer(80);
        S.effet(bande, 'mj-secoue', 450);
        msg.className = 'mj-message mj-ko';
        if (erreurs >= essaisMax) {
          valider.disabled = true;
          if (champ) { champ.disabled = true; try { champ.blur(); } catch (x) { /* rien */ } }
          msg.textContent = 'Le message garde son secret. Il faudra un vrai typographe.';
          S.finir(false, { titre: 'Illisible', texte: 'Le papier finit en cocotte.' });
          return;
        }
        msg.textContent = O.choisir(RATES);
        if (champ) champ.select();
      }

      // roue : animation + glisser
      var angle = 0, glisse = false, a0 = 0, ang0 = 0, pid = null, PAS = 360 / 26;
      S.boucle(function (dt) {
        if (!glisse) angle += (-k * PAS - angle) * Math.min(1, dt * 12);
        // le chemin le plus court
        disque.setAttribute('transform', 'rotate(' + angle.toFixed(2) + ' 100 100)');
      });
      function angleDu(e) {
        var r = roue.getBoundingClientRect();
        return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
      }
      S.ecouter(roue, 'pointerdown', function (e) {
        if (!S.actif()) return;
        glisse = true; pid = e.pointerId; a0 = angleDu(e); ang0 = angle;
        try { roue.setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
        e.preventDefault();
      });
      S.ecouter(roue, 'pointermove', function (e) {
        if (!glisse || e.pointerId !== pid) return;
        var da = angleDu(e) - a0;
        if (da > 180) da -= 360; if (da < -180) da += 360;
        a0 += da; ang0 += da; angle = ang0;
        regler(Math.round(-angle / PAS));
      });
      function lacher(e) {
        if (!glisse || (e && e.pointerId !== pid)) return;
        glisse = false;
        // recaler l'angle sur la position k la plus proche de l'angle actuel
        var tours = Math.round((angle + k * PAS) / 360);
        angle -= tours * 360;
      }
      S.ecouter(roue, 'pointerup', lacher);
      S.ecouter(roue, 'pointercancel', lacher);
      S.ecouter(plus, 'click', function () { if (S.actif()) { regler(k + 1); recaler(); } });
      S.ecouter(moins, 'click', function () { if (S.actif()) { regler(k - 1); recaler(); } });
      function recaler() {
        // évite que la roue fasse un tour complet en passant de 25 à 0
        var cible = -k * PAS;
        while (angle - cible > 180) angle -= 360;
        while (cible - angle > 180) angle += 360;
      }
      S.ecouter(window, 'keydown', function (e) {
        if (!S.actif()) return;
        var tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); regler(k + 1); recaler(); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); regler(k - 1); recaler(); }
        else if (e.key === 'Enter' && !repN && tag !== 'BUTTON') { e.preventDefault(); verifier(); }
      });

      majHud();
      return S.nettoyer;
    }
  });

  function dessinerRoue() {
    var s = '<svg viewBox="0 0 200 200" aria-hidden="true">';
    s += '<circle cx="100" cy="100" r="98" fill="#e9d9b2" stroke="#5a3e22" stroke-width="2"/>';
    s += '<circle cx="100" cy="100" r="76" fill="none" stroke="#5a3e22" stroke-width="1"/>';
    var pas = 360 / 26, i, a, x, y;
    for (i = 0; i < 26; i++) {
      a = i * pas; x = 100 + Math.sin(a * Math.PI / 180) * 87; y = 100 - Math.cos(a * Math.PI / 180) * 87;
      s += '<text x="' + x.toFixed(1) + '" y="' + (y + 4.5).toFixed(1) + '" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="13" fill="#2a1a0c" transform="rotate(' + a.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')">' + String.fromCharCode(65 + i) + '</text>';
    }
    s += '<g class="mj-dec-disque">';
    s += '<circle cx="100" cy="100" r="75" fill="#2a1a12" stroke="#c99a3e" stroke-width="2"/>';
    for (i = 0; i < 26; i++) {
      a = i * pas; x = 100 + Math.sin(a * Math.PI / 180) * 63; y = 100 - Math.cos(a * Math.PI / 180) * 63;
      s += '<text x="' + x.toFixed(1) + '" y="' + (y + 4.5).toFixed(1) + '" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="12.5" fill="#f0c86a" transform="rotate(' + a.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')">' + String.fromCharCode(65 + i) + '</text>';
      s += '<line x1="' + (100 + Math.sin((a + pas / 2) * Math.PI / 180) * 75).toFixed(1) + '" y1="' + (100 - Math.cos((a + pas / 2) * Math.PI / 180) * 75).toFixed(1) + '" x2="' + (100 + Math.sin((a + pas / 2) * Math.PI / 180) * 54).toFixed(1) + '" y2="' + (100 - Math.cos((a + pas / 2) * Math.PI / 180) * 54).toFixed(1) + '" stroke="#5a3e22" stroke-width=".8"/>';
    }
    s += '</g>';
    s += '<circle cx="100" cy="100" r="52" fill="#3a271b" stroke="#c99a3e" stroke-width="1"/>';
    s += '<text x="100" y="80" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="10" fill="#c9b18c">décalage</text>';
    s += '<text class="mj-dec-centre" x="100" y="118" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="38" fill="#f0c86a">0</text>';
    s += '<text x="100" y="136" text-anchor="middle" font-family="Georgia, serif" font-size="8.5" fill="#8a6a4a">dedans : codé · dehors : clair</text>';
    s += '<path d="M100 0 L106 9 L94 9 Z" fill="#e2483d"/>';
    s += '<rect x="91" y="2" width="18" height="56" rx="4" fill="rgba(232,176,74,.18)" stroke="#e8b04a" stroke-width="1.5"/>';
    s += '</svg>';
    return s;
  }
})();
