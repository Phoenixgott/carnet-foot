/* L'Œil de Bastille — mini-jeu « enigme »
   Fiche dactylographiée, question, réponse libre comparée via NOIR.normaliser.
   params : { question: '...', reponses: ['...'], indices: ['...'], essais: 3 (1..6) }
   Sans question ou sans réponses valides, une énigme par défaut est utilisée. */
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

  var DEFAUT = {
    question: 'Je suis plein de trous, et pourtant je retiens l’eau. Qui suis-je ?',
    reponses: ['éponge', 'une éponge'],
    indices: ['On me trouve près de l’évier.', 'Je bois comme un trou, mais je ne fréquente pas les bistrots.']
  };
  var RATES = [
    'Ginette lève un sourcil. Un seul. C’est mauvais signe.',
    '« Non, patron. » Ginette ne lève même pas les yeux de son tricot.',
    'Quelque part, un commissaire ricane.',
    'Même le chat de la concierge aurait trouvé. Et il est mort.',
    'Tu sens le dossier qui s’éloigne.'
  ];
  var BRAVO = [
    'Ginette applaudit. Mollement, mais elle applaudit.',
    'Bastille, tu es un génie. Ne le répète à personne.',
    'Élémentaire. Enfin, après coup.'
  ];
  var ARTICLES = /^(le|la|les|l|un|une|des|du|de|d|au|aux) /;

  NOIR.minijeux.enregistrer('enigme', {
    titre: 'Énigme',
    indicesInternes: true,
    consigne: 'Lis la fiche, tape ta réponse. Ginette peut t’aider, mais elle tient les comptes.',
    demarrer: function (conteneur, params, api) {
      params = params || {};
      var S = O.session(conteneur, api, 'enigme');
      var d = S.difficulte;
      var reps = params.reponses;
      if (typeof reps === 'string' || typeof reps === 'number') reps = [String(reps)];
      reps = Array.isArray(reps) ? reps.map(function (r) { return O.normaliser(r); }).filter(Boolean) : [];
      var question = O.texte(params.question, '');
      var indices = Array.isArray(params.indices) ? params.indices.filter(function (x) { return typeof x === 'string' && x.trim(); }) : [];
      if (!question || !reps.length) {
        question = DEFAUT.question;
        reps = DEFAUT.reponses.map(O.normaliser);
        indices = DEFAUT.indices.slice();
      }
      question = question.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
      var essaisMax = O.entier(O.entier(params.essais, 3, 1, 6) + (d === 1 ? 1 : 0), 3, 1, 7);
      var erreurs = 0, indicesDonnes = 0;
      var auto = indicesAuto(reps[0]);
      var tousIndices = indices.concat(auto);

      var R = S.racine;
      var hud = O.el('div', 'mj-hud');
      var b1 = O.el('div', 'mj-hud-bloc');
      b1.appendChild(O.el('span', 'mj-etiquette', 'Essais'));
      var pts = O.el('span', 'mj-points'); pts.setAttribute('data-test', 'enigme-essais');
      b1.appendChild(pts);
      hud.appendChild(b1);
      R.appendChild(hud);

      var fiche = O.el('div', 'mj-fiche');
      var num = 'N° 74-' + (100 + Math.floor(Math.random() * 900));
      var entete = O.el('div', 'mj-fiche-entete');
      entete.appendChild(O.el('span', null, 'Agence Bastille — enquêtes discrètes'));
      entete.appendChild(O.el('span', 'mj-fiche-num', num));
      fiche.appendChild(entete);
      fiche.appendChild(O.el('div', 'mj-fiche-objet', 'Objet : énigme à résoudre'));
      var q = O.el('p', 'mj-fiche-question');
      q.setAttribute('data-test', 'enigme-question');
      q.setAttribute('aria-label', question);
      fiche.appendChild(q);
      var listeIndices = O.el('ul', 'mj-fiche-indices');
      listeIndices.setAttribute('data-test', 'enigme-indices');
      fiche.appendChild(listeIndices);
      var tampon = O.el('div', 'mj-fiche-tampon', 'Confidentiel');
      fiche.appendChild(tampon);
      R.appendChild(fiche);

      var form = O.el('form', 'mj-enigme-form');
      form.setAttribute('autocomplete', 'off');
      form.setAttribute('novalidate', '');
      var champ = O.el('input', 'mj-champ');
      champ.type = 'text';
      champ.setAttribute('data-test', 'enigme-champ');
      champ.setAttribute('aria-label', 'Ta réponse');
      champ.placeholder = 'Ta réponse…';
      champ.setAttribute('autocapitalize', 'off');
      champ.setAttribute('autocorrect', 'off');
      champ.setAttribute('spellcheck', 'false');
      champ.setAttribute('enterkeyhint', 'done');
      champ.maxLength = 80;
      var valider = O.el('button', 'mj-btn mj-btn-principal', 'Valider');
      valider.type = 'submit';
      valider.setAttribute('data-test', 'enigme-valider');
      form.appendChild(champ); form.appendChild(valider);
      R.appendChild(form);

      var msg = O.el('p', 'mj-message', '');
      msg.setAttribute('aria-live', 'polite'); msg.setAttribute('data-test', 'mj-message');
      R.appendChild(msg);

      var actions = O.el('div', 'mj-actions');
      var btnIndice = O.bouton('mj-btn-discret mj-btn-ginette', 'Un indice, Ginette ?', 'enigme-indice');
      actions.appendChild(btnIndice);
      R.appendChild(actions);

      function majHud() {
        var h = '';
        for (var i = 0; i < essaisMax; i++) h += '<i class="mj-point' + (i < erreurs ? ' mj-point-perdu' : ' mj-point-ok') + '"></i>';
        pts.innerHTML = h;
        R.setAttribute('data-erreurs', String(erreurs));
        R.setAttribute('data-indices', String(indicesDonnes));
      }

      // machine à écrire
      var i = 0, pasMs = Math.max(8, Math.min(32, 1500 / Math.max(1, question.length)));
      var frappe = null;
      function finirFrappe() { if (frappe !== null) { S.arreter(frappe); frappe = null; } q.textContent = question; q.classList.remove('mj-frappe'); }
      if (S.reduit) finirFrappe();
      else {
        S.son('machine');
        q.classList.add('mj-frappe');
        frappe = S.repeter(pasMs, function () {
          i += 1 + (Math.random() < 0.3 ? 1 : 0);
          q.textContent = question.slice(0, i);
          if (i >= question.length) finirFrappe();
        });
      }
      S.ecouter(fiche, 'pointerdown', finirFrappe);

      function correspond(saisie) {
        var n = O.normaliser(saisie);
        if (!n) return false;
        var sans = n.replace(ARTICLES, '');
        for (var k = 0; k < reps.length; k++) {
          var r = reps[k], rs = r.replace(ARTICLES, '');
          if (n === r || sans === rs || sans.replace(/ /g, '') === rs.replace(/ /g, '')) return true;
          if (rs.length >= 4 && (' ' + n + ' ').indexOf(' ' + rs + ' ') >= 0 && n.split(' ').length <= rs.split(' ').length + 3 && !/\b(pas|non|jamais)\b/.test(n)) return true;
        }
        return false;
      }

      S.ecouter(form, 'submit', function (e) {
        e.preventDefault();
        if (!S.actif()) return;
        finirFrappe();
        var v = champ.value;
        if (!O.normaliser(v)) { msg.className = 'mj-message'; msg.textContent = 'Faut écrire quelque chose, patron.'; champ.focus(); return; }
        if (correspond(v)) {
          champ.disabled = true; valider.disabled = true; btnIndice.disabled = true;
          champ.classList.add('mj-juste');
          msg.className = 'mj-message mj-ok';
          msg.textContent = O.choisir(BRAVO);
          try { champ.blur(); } catch (x) { /* rien */ }
          S.finir(true, { titre: 'Bingo !', texte: 'Ginette tamponne la fiche.', score: Math.max(10, 100 - erreurs * 25 - indicesDonnes * 10) });
          return;
        }
        erreurs++;
        majHud();
        S.son('echec'); S.vibrer(80);
        S.effet(form, 'mj-secoue', 450);
        msg.className = 'mj-message mj-ko';
        if (erreurs >= essaisMax) {
          champ.disabled = true; valider.disabled = true; btnIndice.disabled = true;
          try { champ.blur(); } catch (x) { /* rien */ }
          msg.textContent = 'Ginette range la fiche sous « Mystères », entre la recette du clafoutis et ta feuille d’impôts.';
          S.finir(false, { titre: 'Classé sans suite', texte: 'Même Ginette n’y croyait plus.' });
          return;
        }
        msg.textContent = '« ' + v.trim().slice(0, 30) + ' » ? ' + O.choisir(RATES);
        champ.select();
      });

      S.ecouter(btnIndice, 'click', function () {
        if (!S.actif()) return;
        finirFrappe();
        if (indicesDonnes >= tousIndices.length) {
          msg.className = 'mj-message';
          msg.textContent = 'Ginette : « J’ai plus rien, patron. Même mon horoscope est vide. »';
          btnIndice.disabled = true;
          return;
        }
        var li = O.el('li', 'mj-apparait');
        li.appendChild(O.el('b', null, 'Ginette : '));
        li.appendChild(document.createTextNode(tousIndices[indicesDonnes]));
        listeIndices.appendChild(li);
        indicesDonnes++;
        S.son('indice');
        majHud();
        if (indicesDonnes >= tousIndices.length) btnIndice.textContent = 'Plus d’indice';
      });

      // clavier mobile : garder le champ visible
      function montrerChamp() {
        S.apres(250, function () {
          try { form.scrollIntoView({ block: 'center', behavior: S.reduit ? 'auto' : 'smooth' }); } catch (x) { form.scrollIntoView(); }
        });
      }
      S.ecouter(champ, 'focus', montrerChamp);
      if (window.visualViewport) S.ecouter(window.visualViewport, 'resize', function () { if (document.activeElement === champ) montrerChamp(); });

      majHud();
      return S.nettoyer;
    }
  });

  // Indices automatiques tirés de la réponse : longueur, première lettre, dernière lettre.
  function indicesAuto(r) {
    if (!r) return [];
    var mot = r.replace(ARTICLES, '');
    var lettres = mot.replace(/ /g, '').length;
    var mots = mot.split(' ').length;
    var out = [];
    out.push(mots > 1 ? 'Ça tient en ' + mots + ' mots, ' + lettres + ' lettres en tout.' : 'Ça s’écrit en ' + lettres + ' lettres.');
    out.push('Ça commence par « ' + mot.charAt(0).toUpperCase() + ' ».');
    if (lettres > 3) out.push('« ' + mot.charAt(0).toUpperCase() + ' », puis ' + (lettres - 2) + ' lettres, et ça finit par « ' + mot.charAt(mot.length - 1).toUpperCase() + ' ». Plus, c’est de la triche.');
    return out;
  }
})();
