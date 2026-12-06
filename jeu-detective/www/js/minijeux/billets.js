/* L'Œil de Bastille — mini-jeu « billets »
   Jeu des différences entre un vrai billet de 100 F (inventé : « Banque de Lutèce ») et un faux.
   On touche le FAUX. Une des différences est toujours le petit canard dans le filigrane.
   params : { differences: 5 (3..8), temps: 60 (secondes, 15..300) }
   Erreur = pénalité de temps (3 / 5 / 8 s selon la difficulté). */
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

  // zones en unités du SVG (viewBox 0 0 320 160)
  var DIFFS = {
    canard: { x: 58, y: 82, r: 28, msg: 'Un canard dans le filigrane ! Le faussaire a de l’humour.' },
    moustache: { x: 250, y: 84, r: 15, msg: 'Le grand homme s’est rasé la moustache. Impardonnable.' },
    numero: { x: 52, y: 33, r: 14, msg: 'Le numéro de série ne colle pas.' },
    coin: { x: 30, y: 130, r: 17, msg: '« 106 » francs ? Elle est bonne, celle-là.' },
    etoiles: { x: 160, y: 100, r: 26, msg: 'Il manque une étoile. Le faussaire sait pas compter.' },
    sceau: { x: 214, y: 134, r: 13, msg: 'Le sceau rouge a disparu.' },
    colonne: { x: 103, y: 40, r: 14, msg: 'Le Génie de la Bastille s’est envolé du haut de la colonne !' },
    titre: { x: 160, y: 86, r: 30, msg: '« FRANS » ? Il manque un C. Amateur.' },
    signature: { x: 186, y: 136, r: 16, msg: 'Cette signature est un gribouillis de cancre.' },
    rosette: { x: 290, y: 30, r: 17, msg: 'La rosette du coin n’est pas de la bonne couleur.' }
  };
  var RATES = ['Rien de louche ici.', 'Ça, c’est pareil, Bastille.', 'Tu regardes une tache de café.', 'Non. Concentre-toi.'];

  NOIR.minijeux.enregistrer('billets', {
    titre: 'Vrai ou faux billet',
    consigne: 'Compare les deux billets de 100 F et touche sur le FAUX chaque différence. Chaque erreur coûte du temps.',
    demarrer: function (conteneur, params, api) {
      params = params || {};
      var S = O.session(conteneur, api, 'billets');
      var d = S.difficulte;
      var n = O.entier(params.differences, 5, 3, 8);
      var tempsMax = Math.round(O.nombre(params.temps, 60, 15, 300) * [0, 1.4, 1, 0.75][d]);
      var penalite = [0, 3, 5, 8][d];
      var autres = O.melanger(Object.keys(DIFFS).filter(function (k) { return k !== 'canard'; }));
      var choisies = ['canard'].concat(autres.slice(0, n - 1));
      var actives = {}; choisies.forEach(function (k) { actives[k] = true; });
      var trouvees = {}, nbTrouvees = 0, reste = tempsMax, erreurs = 0;

      var R = S.racine;
      var hud = O.el('div', 'mj-hud');
      var b1 = O.el('div', 'mj-hud-bloc');
      b1.appendChild(O.el('span', 'mj-etiquette', 'Différences'));
      var vD = O.el('span', 'mj-valeur'); vD.setAttribute('data-test', 'billets-compteur');
      b1.appendChild(vD);
      var b2 = O.el('div', 'mj-hud-bloc mj-droite');
      b2.appendChild(O.el('span', 'mj-etiquette', 'Temps'));
      var vT = O.el('span', 'mj-valeur'); vT.setAttribute('data-test', 'billets-temps');
      b2.appendChild(vT);
      hud.appendChild(b1); hud.appendChild(b2);
      R.appendChild(hud);
      var barre = O.el('div', 'mj-jauge mj-bil-temps'); barre.appendChild(O.el('i'));
      R.appendChild(barre);

      var table = O.el('div', 'mj-bil-table');
      var cVrai = O.el('figure', 'mj-bil-carte');
      cVrai.appendChild(O.el('figcaption', null, 'Vrai — billet de la Banque'));
      var wVrai = O.el('div', 'mj-bil-billet');
      wVrai.setAttribute('data-test', 'billet-vrai');
      wVrai.innerHTML = dessinerBillet({}, 'v');
      cVrai.appendChild(wVrai);
      var cFaux = O.el('figure', 'mj-bil-carte mj-bil-suspect');
      cFaux.appendChild(O.el('figcaption', null, 'Faux ? — touche les différences ici'));
      var wFaux = O.el('div', 'mj-bil-billet');
      wFaux.setAttribute('data-test', 'billet-faux');
      wFaux.innerHTML = dessinerBillet(actives, 'f');
      cFaux.appendChild(wFaux);
      table.appendChild(cVrai); table.appendChild(cFaux);
      R.appendChild(table);
      var svgFaux = wFaux.querySelector('svg'), svgVrai = wVrai.querySelector('svg');

      // zones (invisibles) : aussi utiles pour la QA
      choisies.forEach(function (k) {
        var z = document.createElementNS(O.SVGNS, 'circle');
        z.setAttribute('class', 'mj-zone'); z.setAttribute('data-diff', k);
        z.setAttribute('cx', DIFFS[k].x); z.setAttribute('cy', DIFFS[k].y); z.setAttribute('r', DIFFS[k].r);
        svgFaux.appendChild(z);
      });

      var msg = O.el('p', 'mj-message', 'Le faussaire est doué, mais pas parfait.');
      msg.setAttribute('aria-live', 'polite'); msg.setAttribute('data-test', 'mj-message');
      R.appendChild(msg);

      function maj() {
        vD.textContent = nbTrouvees + ' / ' + n;
        var s = Math.max(0, Math.ceil(reste));
        vT.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
        vT.classList.toggle('mj-alerte', reste <= 10);
        barre.firstChild.style.width = Math.max(0, 100 * reste / tempsMax) + '%';
        barre.classList.toggle('mj-rouge', reste <= 10);
        R.setAttribute('data-trouvees', String(nbTrouvees));
        R.setAttribute('data-temps', String(s));
      }

      function entourer(svg, k, cls) {
        var z = DIFFS[k];
        var e = document.createElementNS(O.SVGNS, 'ellipse');
        e.setAttribute('class', cls);
        e.setAttribute('cx', z.x); e.setAttribute('cy', z.y);
        e.setAttribute('rx', z.r + 2); e.setAttribute('ry', z.r * 0.82 + 2);
        e.setAttribute('transform', 'rotate(' + (-8 + Math.random() * 16).toFixed(1) + ' ' + z.x + ' ' + z.y + ')');
        svg.appendChild(e);
      }
      function marque(svg, x, y) {
        var g = document.createElementNS(O.SVGNS, 'g');
        g.setAttribute('class', 'mj-bil-croix');
        g.innerHTML = '<path d="M' + (x - 6) + ' ' + (y - 6) + 'l12 12M' + (x + 6) + ' ' + (y - 6) + 'l-12 12"/>';
        svg.appendChild(g);
        S.apres(700, function () { if (g.parentNode) g.parentNode.removeChild(g); });
      }

      function versSvg(e) {
        var pt = svgFaux.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        var m = svgFaux.getScreenCTM();
        if (!m) return null;
        return pt.matrixTransform(m.inverse());
      }

      S.ecouter(wFaux, 'pointerdown', function (e) {
        if (!S.actif()) return;
        e.preventDefault();
        var p = versSvg(e);
        if (!p) return;
        var meilleur = null, dist = Infinity;
        choisies.forEach(function (k) {
          var z = DIFFS[k], dd = Math.hypot(p.x - z.x, p.y - z.y);
          if (dd <= Math.max(14, z.r * 1.25) && dd / z.r < dist) { dist = dd / z.r; meilleur = k; }
        });
        if (meilleur && trouvees[meilleur]) { msg.className = 'mj-message'; msg.textContent = 'Déjà repéré, ça.'; return; }
        if (meilleur) {
          trouvees[meilleur] = true; nbTrouvees++;
          entourer(svgFaux, meilleur, 'mj-bil-cercle'); entourer(svgVrai, meilleur, 'mj-bil-cercle mj-bil-cercle-vrai');
          S.son(meilleur === 'canard' ? 'indice' : 'clic'); S.vibrer(25);
          msg.className = 'mj-message mj-ok';
          msg.textContent = DIFFS[meilleur].msg;
          maj();
          if (nbTrouvees >= n) S.finir(true, { titre: 'Faux démasqué', texte: 'Avec ' + Math.ceil(reste) + ' s d’avance.', score: Math.ceil(reste) * 2 + Math.max(0, 30 - erreurs * 10) });
          return;
        }
        erreurs++;
        reste -= penalite;
        marque(svgFaux, p.x, p.y);
        S.son('echec'); S.vibrer(70);
        S.effet(cFaux, 'mj-secoue', 400);
        msg.className = 'mj-message mj-ko';
        msg.textContent = O.choisir(RATES) + ' −' + penalite + ' s';
        maj();
        if (reste <= 0) perdu();
      });
      S.ecouter(wVrai, 'pointerdown', function () {
        if (!S.actif()) return;
        msg.className = 'mj-message';
        msg.textContent = 'Celui-là est le vrai, Bastille. Touche l’autre.';
      });

      function perdu() {
        reste = 0; maj();
        // montrer ce qui manquait
        choisies.forEach(function (k) { if (!trouvees[k]) entourer(svgFaux, k, 'mj-bil-cercle mj-bil-cercle-rate'); });
        S.finir(false, { titre: 'Trop tard', texte: 'Le faux t’a filé entre les doigts.' });
      }

      maj();
      S.boucle(function (dt) {
        if (!S.actif()) return false;
        var avant = Math.ceil(reste);
        reste -= dt;
        if (Math.ceil(reste) !== avant) maj();
        if (reste <= 0) { perdu(); return false; }
      });
      return S.nettoyer;
    }
  });

  function rosace(cx, cy, R, a, n, ph) {
    var s = '';
    for (var i = 0; i <= 120; i++) {
      var t = i / 120 * Math.PI * 2, r = R + a * Math.sin(n * t + ph);
      s += (i ? 'L' : 'M') + (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1);
    }
    return s + 'Z';
  }
  function etoile(x, y, r) {
    var s = '';
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      s += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1);
    }
    return s + 'Z';
  }

  // Billet inventé (aucune reproduction réelle). f = différences actives du faux ; p = préfixe d'id.
  function dessinerBillet(f, p) {
    var brun = '#5a3a1e', vert = '#3f6b5a', s = '';
    s += '<svg viewBox="0 0 320 160" role="img" aria-label="Billet de cent francs de la Banque de Lutèce">';
    s += '<defs><linearGradient id="mjBil' + p + 'Fond" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efe3c2"/><stop offset=".5" stop-color="#e0d6b0"/><stop offset="1" stop-color="#d3c79c"/></linearGradient>' +
      '<radialGradient id="mjBil' + p + 'Fili" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fbf6e6"/><stop offset="1" stop-color="#ece2c4"/></radialGradient></defs>';
    s += '<rect x="2" y="2" width="316" height="156" rx="7" fill="url(#mjBil' + p + 'Fond)" stroke="' + brun + '" stroke-width="1.5"/>';
    // vagues de fond
    for (var w = 0; w < 9; w++) {
      var y0 = 18 + w * 15, d = 'M8 ' + y0;
      for (var x = 8; x <= 312; x += 8) d += ' L' + x + ' ' + (y0 + Math.sin(x / 13 + w) * 3).toFixed(1);
      s += '<path d="' + d + '" fill="none" stroke="' + vert + '" stroke-width=".35" opacity=".45"/>';
    }
    // grande rosace centrale (guilloché)
    for (var g = 0; g < 4; g++) s += '<path d="' + rosace(160, 80, 44 + g * 4, 6, 12, g * 0.7) + '" fill="none" stroke="' + vert + '" stroke-width=".4" opacity=".55"/>';
    s += '<rect x="9" y="9" width="302" height="142" rx="4" fill="none" stroke="' + brun + '" stroke-width="1"/>';
    s += '<rect x="12" y="12" width="296" height="136" rx="3" fill="none" stroke="' + brun + '" stroke-width=".4" stroke-dasharray="1.5 1.5"/>';
    // filigrane
    s += '<ellipse cx="58" cy="82" rx="27" ry="34" fill="url(#mjBil' + p + 'Fili)" stroke="' + brun + '" stroke-width=".4" opacity=".95"/>';
    if (f.canard) {
      s += '<g opacity=".3" fill="#7a6a4a"><ellipse cx="60" cy="92" rx="15" ry="9"/><circle cx="49" cy="78" r="7"/><path d="M42 77 l-7 2 l7 2z"/><path d="M64 86 q8 -6 10 2" fill="none" stroke="#7a6a4a" stroke-width="1.4"/></g><circle cx="47.5" cy="76.5" r="1" fill="#5a4a2a" opacity=".5"/>';
    } else {
      s += '<path d="M66 106 C62 98 66 94 64 90 C61 88 58 89 56 86 C58 84 55 82 56 80 C53 79 54 76 55 74 C54 68 56 60 63 58 C70 56 76 62 74 72 C73 80 75 92 78 106Z" fill="#7a6a4a" opacity=".22"/>';
    }
    // colonne de Juillet
    s += '<g fill="' + brun + '"><rect x="96" y="122" width="14" height="5"/><rect x="98" y="117" width="10" height="5"/><rect x="100.5" y="52" width="5" height="65"/>' +
      '<rect x="99" y="50" width="8" height="3"/><rect x="99" y="70" width="8" height="1.5"/><rect x="99" y="90" width="8" height="1.5"/></g>';
    if (!f.colonne) s += '<g fill="#a07a2a"><circle cx="103" cy="42" r="2.2"/><path d="M103 44 l-2 6 h4z"/><path d="M101 45 l-6 -4 M105 45 l6 -4" stroke="#a07a2a" stroke-width="1.4"/><path d="M103 40 l0 -6" stroke="#a07a2a" stroke-width=".8"/></g>';
    // textes
    s += '<text x="160" y="25" text-anchor="middle" font-family="Georgia, serif" font-size="9" letter-spacing="1.6" fill="' + brun + '">BANQUE DE LUTÈCE</text>';
    s += '<text x="160" y="63" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="23" letter-spacing="2" fill="' + brun + '">CENT</text>';
    s += '<text x="160" y="87" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="17" letter-spacing="1.5" fill="' + brun + '">' + (f.titre ? 'FRANS' : 'FRANCS') + '</text>';
    var nbEt = f.etoiles ? 4 : 5;
    for (var e = 0; e < nbEt; e++) s += '<path d="' + etoile(136 + e * 12, 100, 4) + '" fill="#a07a2a"/>';
    s += '<text x="160" y="113" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="4.4" fill="' + brun + '">Le contrefacteur sera puni des travaux forcés</text>';
    s += '<text x="160" y="119" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="4.4" fill="' + brun + '">et privé de dessert à perpétuité.</text>';
    // numéros
    s += '<text x="18" y="25" font-family="Courier New, monospace" font-weight="bold" font-size="8" fill="#8a2a1a">A.1974</text>';
    s += '<text x="18" y="35" font-family="Courier New, monospace" font-weight="bold" font-size="8" fill="#8a2a1a">N° ' + (f.numero ? '048218' : '048213') + '</text>';
    s += '<text x="304" y="146" text-anchor="end" font-family="Courier New, monospace" font-weight="bold" font-size="7" fill="#8a2a1a">048213</text>';
    // coins « 100 »
    s += '<path d="' + rosace(290, 30, 14, 2.5, 8, 0) + '" fill="' + (f.rosette ? '#d9a3a0' : '#e8dcb5') + '" stroke="' + (f.rosette ? '#a0302a' : brun) + '" stroke-width=".7"/>';
    s += '<text x="290" y="34.5" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="12" fill="' + brun + '">100</text>';
    s += '<path d="' + rosace(30, 130, 14, 2.5, 8, 0.4) + '" fill="#e8dcb5" stroke="' + brun + '" stroke-width=".7"/>';
    s += '<text x="30" y="134.5" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="12" fill="' + brun + '">' + (f.coin ? '106' : '100') + '</text>';
    // médaillon
    s += '<path d="' + rosace(250, 80, 44, 2, 30, 0) + '" fill="none" stroke="' + vert + '" stroke-width=".5" opacity=".7"/>';
    s += '<ellipse cx="250" cy="80" rx="35" ry="42" fill="#efe6cc" stroke="' + brun + '" stroke-width="1.2"/>';
    for (var h = 0; h < 14; h++) s += '<path d="M' + (218 + h * 5) + ' 44 l-8 74" stroke="' + vert + '" stroke-width=".3" opacity=".5"/>';
    s += '<path d="M219 118 C222 100 236 96 250 96 C264 96 278 100 281 118 C270 122 230 122 219 118Z" fill="#5a3a1e"/>';
    s += '<path d="M244 96 l6 10 l6 -10" fill="#efe6cc" stroke="' + brun + '" stroke-width=".6"/>';
    s += '<rect x="245" y="86" width="10" height="11" fill="#d8c59a"/>';
    s += '<ellipse cx="250" cy="72" rx="14" ry="18" fill="#e2cfa4" stroke="' + brun + '" stroke-width=".8"/>';
    s += '<path d="M236 70 C235 56 243 52 250 52 C258 52 266 56 264 70 C262 62 256 59 250 60 C244 59 238 62 236 70Z" fill="#6a4a2a"/>';
    s += '<path d="M236 70 C234 76 236 80 238 82 M264 70 C266 76 264 80 262 82" stroke="#6a4a2a" stroke-width="2" fill="none"/>';
    s += '<path d="M243 70 h4 M253 70 h4" stroke="#3a2a1a" stroke-width="1.2"/>';
    s += '<path d="M250 72 l-1.5 6 h3" fill="none" stroke="#8a6a4a" stroke-width=".6"/>';
    if (f.moustache) s += '<path d="M247 84 h6" stroke="#8a5a3a" stroke-width=".8"/>';
    else s += '<path d="M236 80 C239 85 244 80 250 81 C256 80 261 85 264 80 C262 86 256 84 250 83.5 C244 84 238 86 236 80Z" fill="#4a3018"/>';
    // signatures
    s += '<path d="M122 136 c4 -8 6 4 10 -4 s4 6 8 -2 s6 4 10 -1" fill="none" stroke="#2a1a0c" stroke-width=".8"/>';
    if (f.signature) s += '<path d="M174 137 l6 -5 l4 5 l5 -6 l4 6 l5 -5" fill="none" stroke="#2a1a0c" stroke-width=".8"/>';
    else s += '<path d="M174 134 c3 -6 8 -6 6 0 c-2 6 6 4 8 -3 c2 -5 4 2 7 1 c3 -1 4 -4 6 -2" fill="none" stroke="#2a1a0c" stroke-width=".8"/>';
    s += '<text x="137" y="146" text-anchor="middle" font-family="Georgia, serif" font-size="4.2" fill="' + brun + '">Le Caissier général</text>';
    s += '<text x="186" y="146" text-anchor="middle" font-family="Georgia, serif" font-size="4.2" fill="' + brun + '">Le Contrôleur</text>';
    // sceau
    if (f.sceau) s += '<circle cx="214" cy="134" r="9" fill="none" stroke="#c9b48a" stroke-width=".6" stroke-dasharray="1 1"/>';
    else s += '<circle cx="214" cy="134" r="9" fill="#b3261e" opacity=".85"/><circle cx="214" cy="134" r="6.5" fill="none" stroke="#f3d0c0" stroke-width=".5"/><text x="214" y="136.5" text-anchor="middle" font-family="Georgia, serif" font-size="6" font-weight="bold" fill="#f3d0c0">BL</text>';
    s += '</svg>';
    return s;
  }
})();
