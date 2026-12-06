/* =====================================================================
   L'Œil de Bastille — illustrations SVG générées par code (NOIR.art)
   Style : affiche / BD ligne claire années 70 — aplats, contours encrés,
   ombres dures, palette limitée. Jour : lumière dorée. Nuit : filtre
   « bleu nuit » + lumières (réverbères, fenêtres, néons) qui révèlent
   le décor en couleurs chaudes grâce à un masque.
   API (docs/ARCHITECTURE.md §5) :
     NOIR.art.scene(id, moment)   → SVG 400×220
     NOIR.art.portrait(id)        → SVG 100×100 ('' si inconnu)
     NOIR.art.icone([options])    → SVG 100×100
     NOIR.art.decor(id[, moment]) → SVG 400×300 (mini-jeu « fouille »)
   Aucun id SVG global : chaque image a un préfixe unique.
   ===================================================================== */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};

  /* ------------------------------------------------------------------
     Outils de base
     ------------------------------------------------------------------ */
  var compteur = 0;
  var sel = Math.floor(Math.random() * 46655).toString(36);
  function uid() { compteur += 1; return 'oeb' + sel + compteur.toString(36) + '-'; }

  function alea(graine) {               // PRNG déterministe (mulberry32)
    var a = (graine >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function n(v) { return Math.round(v * 10) / 10; }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ex(e) { return e ? ' ' + e : ''; }
  function R(x, y, w, h, f, e) {
    return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + f + '"' + ex(e) + '/>';
  }
  function P(d, f, e) { return '<path d="' + d + '" fill="' + f + '"' + ex(e) + '/>'; }
  function C(x, y, r, f, e) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + f + '"' + ex(e) + '/>'; }
  function E(x, y, rx, ry, f, e) {
    return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + f + '"' + ex(e) + '/>';
  }
  function L(x1, y1, x2, y2, s, w, e) {
    return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + s +
      '" stroke-width="' + (w || 1) + '"' + ex(e) + '/>';
  }
  function PG(pts, f, e) { return '<polygon points="' + pts.map(n).join(' ') + '" fill="' + f + '"' + ex(e) + '/>'; }
  function T(x, y, s, taille, f, e, police) {
    return '<text x="' + n(x) + '" y="' + n(y) + '" font-size="' + taille + '" fill="' + f + '" font-family="' +
      (police || FT) + '"' + ex(e) + '>' + esc(s) + '</text>';
  }
  function G(contenu, e) { return '<g' + ex(e) + '>' + contenu + '</g>'; }
  function tr(x, y, s, sy) {
    var t = 'translate(' + n(x) + ' ' + n(y) + ')';
    if (s != null && (s !== 1 || (sy != null && sy !== 1))) t += ' scale(' + s + (sy != null ? ' ' + sy : '') + ')';
    return 'transform="' + t + '"';
  }
  function ST(c, w) { return 'stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"'; }
  function op(v) { return 'opacity="' + v + '"'; }

  var FT = "Georgia,'Times New Roman',serif";
  var FTT = "'Playfair Display',Georgia,'Times New Roman',serif";
  var FM = "'Courier New',Courier,monospace";
  var INK = '#2a1a12';
  var K = 'stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"';
  var K2 = 'stroke="' + INK + '" stroke-width="0.7" stroke-linejoin="round"';
  var K3 = 'stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';

  // Palette de base (aplats sépia « ligne claire »)
  var CO = {
    creme: '#f4e4bf', papier: '#f1e6cc', pierre: '#e6caa0', pierre2: '#d6b688', pierreOmbre: '#b48f66',
    zinc: '#7f8b98', zinc2: '#5f6a77', zinc3: '#a3adb8', vitre: '#3a3846', vitreReflet: '#c4d3d8',
    brique: '#b0603f', pot: '#d27c4c', bois: '#8b5a2b', bois2: '#6b4226', bois3: '#a8743d', boisSombre: '#4a2d1c',
    rouge: '#b8352a', rouge2: '#8c271f', vert: '#5e7b47', vert2: '#45603a', vert3: '#88a55f', vertFonce: '#2f4630',
    bleu: '#3f5f86', bleu2: '#2c4565', beige: '#d2ab6c', beige2: '#a8834e', peau: '#ecbc93', peau2: '#cf9a74',
    noir: '#1c1410', gris: '#8c8276', gris2: '#6b625a', gris3: '#b9b0a2', or: '#e8b04a', cuivre: '#c58b3a',
    fonte: '#27302c', sable: '#dcc08f', ambre: '#f5b94a', neon: '#ff3d5a', rose: '#ff6fb7'
  };

  /* ------------------------------------------------------------------
     Contexte de dessin : calques ciel / base / lumières + masque
     ------------------------------------------------------------------ */
  function Ctx(moment, W, H, graine, opts) {
    opts = opts || {};
    this.nuit = moment === 'nuit';
    this.sombre = !!opts.sombre;          // intérieur sombre même le jour (cave)
    this.W = W; this.H = H;
    this.u = uid(); this.k = 0;
    this.defs = []; this.ciel = []; this.b = []; this.l = []; this.masque = []; this.fin = [];
    this.rnd = alea(graine || 1);
    this.cache = {};
  }
  Ctx.prototype.id = function (p) { this.k += 1; return this.u + (p || 'g') + this.k; };
  function stopS(s) {
    return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] == null ? '' : ' stop-opacity="' + s[2] + '"') + '/>';
  }
  Ctx.prototype.lin = function (stops, x1, y1, x2, y2) {
    var id = this.id('l');
    this.defs.push('<linearGradient id="' + id + '" x1="' + (x1 || 0) + '" y1="' + (y1 || 0) + '" x2="' +
      (x2 == null ? 0 : x2) + '" y2="' + (y2 == null ? 1 : y2) + '">' + stops.map(stopS).join('') + '</linearGradient>');
    return 'url(#' + id + ')';
  };
  Ctx.prototype.rad = function (stops, cx, cy, r) {
    var id = this.id('r');
    this.defs.push('<radialGradient id="' + id + '" cx="' + (cx == null ? 0.5 : cx) + '" cy="' + (cy == null ? 0.5 : cy) +
      '" r="' + (r == null ? 0.5 : r) + '">' + stops.map(stopS).join('') + '</radialGradient>');
    return 'url(#' + id + ')';
  };
  Ctx.prototype.halo = function (coul, o) {            // dégradé radial mémorisé
    var cle = 'h' + coul + o;
    if (!this.cache[cle]) this.cache[cle] = this.rad([[0, coul, o], [0.35, coul, o * 0.45], [1, coul, 0]]);
    return this.cache[cle];
  };
  Ctx.prototype.motif = function (w, h, contenu) {
    var id = this.id('p');
    this.defs.push('<pattern id="' + id + '" patternUnits="userSpaceOnUse" width="' + w + '" height="' + h + '">' + contenu + '</pattern>');
    return 'url(#' + id + ')';
  };
  Ctx.prototype.clip = function (forme) {
    var id = this.id('c');
    this.defs.push('<clipPath id="' + id + '">' + forme + '</clipPath>');
    return 'clip-path="url(#' + id + ')"';
  };
  Ctx.prototype.vitreLum = function () {
    if (!this.cache.vl) this.cache.vl = this.lin([[0, '#ffe3a0'], [1, '#eb9b3c']]);
    return this.cache.vl;
  };
  // Zone éclairée (la nuit) : le décor y reprend des couleurs chaudes
  Ctx.prototype.lampe = function (x, y, rx, ry, force) {
    if (!this.cache.mg) {
      this.cache.mg = this.rad([[0, '#fff', 1], [0.45, '#fff', 0.7], [1, '#fff', 0]]);
    }
    this.masque.push(E(x, y, rx, ry || rx, this.cache.mg, force ? op(force) : ''));
  };
  Ctx.prototype.cone = function (x, y, w1, y2, w2, force) {   // faisceau de lumière dans le masque
    var g = this.lin([[0, '#fff', force || 0.9], [1, '#fff', 0.15]]);
    this.masque.push(PG([x - w1 / 2, y, x + w1 / 2, y, x + w2 / 2, y2, x - w2 / 2, y2], g));
  };
  Ctx.prototype.pluie = function (nb, o, zone) {
    var r = this.rnd, d = '', z = zone || [0, 0, this.W, this.H];
    for (var i = 0; i < nb; i++) {
      var x = z[0] + r() * (z[2] + 30), y = z[1] + r() * z[3], len = 6 + r() * 9;
      d += 'M' + n(x) + ',' + n(y) + 'l' + n(-len * 0.28) + ',' + n(len);
    }
    this.l.push(P(d, 'none', ST('#b9c8ff', 0.6) + ' ' + op(o || 0.35)));
  };
  Ctx.prototype.reflet = function (x, y, w, nb, coul, o) {  // reflets sur pavé mouillé
    var d = '', r = this.rnd;
    for (var i = 0; i < nb; i++) {
      var ww = w * (1 - i / nb * 0.7) * (0.6 + r() * 0.5);
      d += 'M' + n(x - ww / 2 + (r() - 0.5) * 3) + ',' + n(y + i * 2.3) + 'h' + n(ww);
    }
    this.l.push(P(d, 'none', ST(coul, 1.1) + ' ' + op(o || 0.5)));
  };

  var MAT_NUIT = '0.16 0.04 0.02 0 0.005  0.045 0.17 0.06 0 0.012  0.07 0.12 0.34 0 0.035  0 0 0 1 0';
  var MAT_CAVE = '0.36 0.06 0.02 0 0.01  0.05 0.3 0.04 0 0.008  0.03 0.06 0.24 0 0.012  0 0 0 1 0';
  var MAT_CHAUD = '1.02 0.1 0 0 0.03  0.03 0.88 0.02 0 0.015  0 0.04 0.62 0 0  0 0 0 1 0';

  Ctx.prototype.rendu = function (classe, label) {
    var u = this.u, W = this.W, H = this.H;
    var defs = this.defs.slice();
    var base = this.b.join('');
    var corps;
    if (this.nuit || this.sombre) {
      var fz = 'filterUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '" color-interpolation-filters="sRGB"';
      defs.push('<filter id="' + u + 'fn" ' + fz + '><feColorMatrix type="matrix" values="' +
        (this.nuit ? MAT_NUIT : MAT_CAVE) + '"/></filter>');
      defs.push('<g id="' + u + 'b">' + base + '</g>');
      corps = '<use xlink:href="#' + u + 'b" filter="url(#' + u + 'fn)"/>';
      if (this.masque.length) {
        defs.push('<filter id="' + u + 'fc" ' + fz + '><feColorMatrix type="matrix" values="' + MAT_CHAUD + '"/></filter>');
        defs.push('<mask id="' + u + 'm" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '">' +
          this.masque.join('') + '</mask>');
        corps += '<g mask="url(#' + u + 'm)"><use xlink:href="#' + u + 'b" filter="url(#' + u + 'fc)"/></g>';
      }
    } else {
      corps = base;
    }
    // ambiance générale + vignettage
    var amb;
    if (this.nuit) {
      amb = R(0, 0, W, H, this.rad([[0.55, '#000010', 0], [1, '#000010', 0.55]], 0.5, 0.5, 0.75));
    } else {
      amb = R(0, 0, W, H, this.lin([[0, '#ffcf73', 0.14], [0.6, '#ffcf73', 0], [1, '#5a2a0a', 0.12]])) +
        R(0, 0, W, H, this.rad([[0.6, '#3a1a06', 0], [1, '#3a1a06', 0.38]], 0.5, 0.5, 0.75));
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + W + ' ' + H +
      '" width="100%" preserveAspectRatio="xMidYMid meet" class="oeb-art ' + classe + '" role="img" aria-label="' + esc(label || '') + '">' +
      '<defs>' + defs.join('') + '</defs>' + this.ciel.join('') + corps + this.l.join('') + this.fin.join('') + amb + '</svg>';
  };

  /* ------------------------------------------------------------------
     Éléments communs
     ------------------------------------------------------------------ */
  function nuage(x, y, s, coul, ombre) {
    var g = E(30, 2, 34, 6, ombre) +
      C(12, -2, 9, coul) + C(26, -8, 13, coul) + C(42, -5, 10, coul) + C(54, 0, 7, coul) + R(4, -2, 56, 6, coul);
    return G(g, tr(x, y, s));
  }

  function ciel(c, h, o) {
    o = o || {};
    var W = c.W, r = c.rnd, g = [];
    if (c.nuit) {
      g.push(R(0, 0, W, h, c.lin([[0, '#050819'], [0.55, '#111a40'], [0.85, '#2a2554'], [1, '#4a2c5c']])));
      for (var i = 0; i < 55; i++) {
        var sx = r() * W, sy = r() * h * 0.75, sr = 0.3 + r() * 0.7;
        g.push(C(sx, sy, sr, '#fff8e0', op(n(0.35 + r() * 0.6))));
      }
      for (i = 0; i < 4; i++) {
        var tx = r() * W, ty = r() * h * 0.5;
        g.push(P('M' + n(tx - 2.5) + ',' + n(ty) + 'h5M' + n(tx) + ',' + n(ty - 2.5) + 'v5', 'none', ST('#fff8e0', 0.5) + ' ' + op(0.8)));
      }
      if (o.lune !== false) {
        var lx = o.lune ? o.lune[0] : W * 0.8, ly = o.lune ? o.lune[1] : h * 0.28, lr = o.lune ? o.lune[2] : 15;
        g.push(C(lx, ly, lr * 4.5, c.halo('#f6e7b8', 0.28)));
        g.push(C(lx, ly, lr, '#f5edd3'));
        g.push(C(lx - lr * 0.32, ly - lr * 0.2, lr * 0.24, '#e2d6b2'));
        g.push(C(lx + lr * 0.36, ly + lr * 0.3, lr * 0.16, '#e2d6b2'));
        g.push(C(lx + lr * 0.1, ly - lr * 0.5, lr * 0.1, '#e2d6b2'));
        g.push(P('M' + n(lx - lr * 3) + ',' + n(ly + lr * 0.5) + 'q' + n(lr * 2) + ',-4 ' + n(lr * 4) + ',-1 t' + n(lr * 3) + ',1 v3 h' + n(-lr * 7) + 'z',
          '#1a1d3e', op(0.85)));
      }
    } else {
      g.push(R(0, 0, W, h, c.lin([[0, '#e8a95e'], [0.5, '#f3cf8c'], [1, '#fbe8bd']])));
      if (o.soleil !== false) {
        var sx2 = o.soleil ? o.soleil[0] : W * 0.78, sy2 = o.soleil ? o.soleil[1] : h * 0.32, sr2 = o.soleil ? o.soleil[2] : 18;
        g.push(C(sx2, sy2, sr2 * 5, c.halo('#fff3cf', 0.6)));
        g.push(C(sx2, sy2, sr2, '#fff6dc'));
      }
      if (o.nuages !== false) {
        g.push(nuage(W * 0.08, h * 0.25, 1, '#fcebc6', '#efc98e'));
        g.push(nuage(W * 0.5, h * 0.14, 0.7, '#fcebc6', '#efc98e'));
        g.push(nuage(W * 0.86, h * 0.48, 0.55, '#fcebc6', '#efc98e'));
      }
    }
    c.ciel.push(g.join(''));
  }

  // Silhouette lointaine de toits parisiens (cheminées, mansardes)
  function lointain(c, y, coul, graine, opts) {
    opts = opts || {};
    var r = alea(graine), W = c.W, x = -10, d = 'M-10,' + n(y + 40), fen = [];
    while (x < W + 10) {
      var w = 22 + r() * 40, h = 18 + r() * (opts.haut || 26);
      d += 'L' + n(x) + ',' + n(y - h + 6) + 'L' + n(x + 4) + ',' + n(y - h) + 'L' + n(x + w - 4) + ',' + n(y - h) + 'L' + n(x + w) + ',' + n(y - h + 6);
      var cx = x + 6 + r() * (w - 14);
      d += 'L' + n(x + w) + ',' + n(y - h + 6);
      fen.push(R(cx, y - h - 6, 5, 7, coul));
      for (var k = 0; k < 3; k++) {
        if (r() < 0.55) fen.push({ x: x + 5 + k * (w - 10) / 3, y: y - h + 10 + r() * 14 });
      }
      x += w;
    }
    d += 'L' + n(W + 10) + ',' + n(y + 40) + 'Z';
    c.b.push(P(d, coul));
    fen.forEach(function (f) {
      if (typeof f === 'string') { c.b.push(f); return; }
      if (c.nuit) { if (r() < 0.45) c.l.push(R(f.x, f.y, 2.6, 3.4, '#f7c25e', op(0.85))); }
      else c.b.push(R(f.x, f.y, 2.6, 3.4, opts.fenetre || '#b88f6a', op(0.6)));
    });
  }

  function fenetre(c, x, y, w, h, b, proba) {
    b.push(R(x, y, w, h, CO.vitre, K2));
    if (!c.nuit) b.push(PG([x + w * 0.1, y + h, x + w * 0.55, y, x + w * 0.85, y, x + w * 0.4, y + h], CO.vitreReflet, op(0.3)));
    b.push(L(x + w / 2, y, x + w / 2, y + h, CO.creme, 0.6));
    b.push(L(x, y + h * 0.38, x + w, y + h * 0.38, CO.creme, 0.5));
    if (c.nuit && c.rnd() < (proba == null ? 0.33 : proba)) fenetreLum(c, x, y, w, h);
  }
  function fenetreLum(c, x, y, w, h) {
    var r = c.rnd(), l = c.l;
    l.push(R(x - 2, y - 2, w + 4, h + 4, '#ffc36a', op(0.18)));
    l.push(R(x, y, w, h, c.vitreLum()));
    if (r < 0.25) l.push(P('M' + n(x + w * 0.3) + ',' + n(y + h) + 'v' + n(-h * 0.42) + 'q0,' + n(-h * 0.2) + ' ' + n(w * 0.2) + ',' + n(-h * 0.2) +
      'q' + n(w * 0.2) + ',0 ' + n(w * 0.2) + ',' + n(h * 0.2) + 'v' + n(h * 0.42) + 'z', '#5a3418', op(0.85)));
    else if (r < 0.55) l.push(R(x, y, w * 0.45, h, '#d9822e', op(0.75)));
    l.push(L(x + w / 2, y, x + w / 2, y + h, '#7a4a1e', 0.6));
    l.push(L(x, y + h * 0.38, x + w, y + h * 0.38, '#7a4a1e', 0.5));
  }

  function balcon(b, x, y, w) {
    b.push(R(x, y, w, 1.3, INK));
    b.push(L(x + 1, y + 3.2, x + w - 1, y + 3.2, INK, 4, 'stroke-dasharray="0.7 1.7"'));
    b.push(R(x - 1, y + 5.2, w + 2, 1.8, CO.pierreOmbre, K2));
  }

  function store(b, x, y, w, h, c1, c2) {           // store banne rayé
    var pts = [x, y, x + w, y, x + w + 5, y + h, x - 5, y + h];
    b.push(PG(pts, c1, K));
    var nb = Math.max(4, Math.round(w / 7)), i;
    for (i = 0; i < nb; i += 2) {
      var a = i / nb, a2 = (i + 1) / nb;
      b.push(PG([x + w * a, y, x + w * a2, y, x - 5 + (w + 10) * a2, y + h, x - 5 + (w + 10) * a, y + h], c2));
    }
    var d = 'M' + n(x - 5) + ',' + n(y + h), pas = (w + 10) / nb;
    for (i = 0; i < nb; i++) d += 'q' + n(pas / 2) + ',5 ' + n(pas) + ',0';
    b.push(P(d + 'z', c1, K2));
    b.push(PG(pts, 'none', K));
  }

  // Façade haussmannienne
  function immeuble(c, x, sol, w, h, o) {
    o = o || {};
    var b = c.b;
    var top = sol - h, rdcH = o.rdc || (o.boutique ? Math.max(40, h * 0.26) : Math.max(24, h * 0.2)), et = o.etages || 5;
    var fh = (h - rdcH) / et, coul = o.couleur || CO.pierre, omb = o.ombre || CO.pierreOmbre, i, k;
    if (o.toit !== false) {
      var rh = o.toitH || 16;
      var nc = o.cheminees == null ? 2 : o.cheminees;
      for (i = 0; i < nc; i++) {
        var cx = x + 12 + (w - 40) * (nc === 1 ? 0.7 : i / (nc - 1)), cy = top - rh + 2;
        b.push(R(cx, cy - 13, 15, 13, CO.brique, K));
        b.push(R(cx - 1, cy - 14.5, 17, 2.5, '#94492e', K2));
        for (k = 0; k < 3; k++) b.push(R(cx + 1.5 + k * 4.4, cy - 19, 3.2, 5, CO.pot, K2));
      }
      b.push(PG([x + 1, top, x + w - 1, top, x + w - 8, top - rh, x + 8, top - rh], CO.zinc, K));
      for (var s = x + 12; s < x + w - 10; s += 6) b.push(L(s, top - rh + 1, s + (s - (x + w / 2)) * 0.07, top - 1, CO.zinc2, 0.6));
      var nl = Math.max(1, Math.floor((w - 16) / 24));
      for (i = 0; i < nl; i++) {
        var lx = x + (w / nl) * (i + 0.5) - 6;
        b.push(P('M' + n(lx) + ',' + n(top) + 'v-9q6,-7 12,0v9z', coul, K));
        fenetre(c, lx + 3, top - 8, 6, 7, b, 0.3);
      }
    }
    b.push(R(x, top, w, h, coul, K));
    b.push(R(x, top, w, 3.5, omb, K2));
    if (o.ombreDiag) b.push(PG([x, top, x + w * 0.5, top, x, top + w * 0.75], '#5a3a26', op(0.22)));
    b.push(R(x + w - 3, top, 3, h, omb, op(0.6)));
    var cols = o.cols || Math.max(2, Math.round(w / 22));
    var sp = w / cols, ww = Math.min(11, sp * 0.48), wh = fh * 0.62;
    for (var f = 0; f < et; f++) {
      var fy = top + 3 + f * fh;
      b.push(R(x, fy + fh - 2, w, 1.6, omb, op(0.75)));
      var wy = fy + fh * 0.2;
      for (k = 0; k < cols; k++) {
        var wx = x + sp * (k + 0.5) - ww / 2;
        b.push(R(wx - 1.5, wy - 2.5, ww + 3, 2.2, omb));
        fenetre(c, wx, wy, ww, wh, b, o.lum);
        if (!(f === 0 || f === et - 2)) b.push(L(wx, wy + wh - 2, wx + ww, wy + wh - 2, INK, 3.4, 'stroke-dasharray="0.6 1.5"'));
      }
      if (f === 0 || f === et - 2) balcon(b, x + 2, wy + wh - 5, w - 4);
    }
    var ry = sol - rdcH;
    b.push(R(x, ry, w, rdcH, o.rdcCoul || CO.pierre2, K));
    for (var yy = ry + 5; yy < sol - 1; yy += 5) b.push(L(x + 0.5, yy, x + w - 0.5, yy, omb, 0.5, op(0.55)));
    if (o.boutique) boutique(c, x + 3, ry + 2, w - 6, rdcH - 2, o.boutique, sol);
    else {
      var dw = Math.min(26, w * 0.3), dx = x + w / 2 - dw / 2, dh = rdcH - 4;
      b.push(P('M' + n(dx) + ',' + n(sol) + 'v' + n(-(dh - dw / 2)) + 'a' + n(dw / 2) + ',' + n(dw / 2) + ' 0 0 1 ' + n(dw) + ',0v' + n(dh - dw / 2) + 'z',
        o.porte || '#3e4b3a', K));
      b.push(L(dx + dw / 2, sol, dx + dw / 2, sol - dh + dw / 2, INK, 0.7));
      b.push(R(dx + 3, sol - dh * 0.55, dw / 2 - 5, dh * 0.4, 'none', K2));
      b.push(R(dx + dw / 2 + 2, sol - dh * 0.55, dw / 2 - 5, dh * 0.4, 'none', K2));
      b.push(C(dx + dw / 2 - 2.5, sol - dh * 0.35, 1, CO.or));
    }
  }

  function boutique(c, x, y, w, h, o, sol) {
    var b = c.b, l = c.l;
    var fond = o.fond || CO.vertFonce;
    b.push(R(x, y, w, h, fond, K));
    b.push(R(x + 2, y + 1.5, w - 4, 8, '#1f1712'));
    b.push(T(x + w / 2, y + 7.8, o.nom || '', o.taille || 6, CO.or, 'text-anchor="middle" letter-spacing="0.8" font-weight="bold"', FTT));
    var vx = x + 4, vy = y + 11, vw = w * 0.6, vh = sol - vy - 1;
    b.push(R(vx, vy, vw, vh, '#4a3a34', K2));
    b.push(R(vx, vy + vh - 6, vw, 6, fond, K2));
    if (o.vitrine) b.push(o.vitrine(vx, vy, vw, vh - 6));
    var dx = x + w * 0.72, dw = w * 0.22;
    b.push(R(dx, vy - 3, dw, sol - vy + 3, '#3a2a22', K2));
    b.push(R(dx + 2, vy, dw - 4, (sol - vy) * 0.55, '#4a3a34', K2));
    b.push(C(dx + 2.5, vy + (sol - vy) * 0.65, 0.9, CO.or));
    store(b, x - 1, y + 10, w + 2, 9, o.store ? o.store[0] : CO.rouge, o.store ? o.store[1] : CO.creme);
    if (c.nuit) {
      l.push(R(vx, vy + 4, vw, vh - 10, c.vitreLum(), op(0.85)));
      if (o.vitrine) l.push(G(o.vitrine(vx, vy, vw, vh - 6), op(0.55)));
      l.push(R(vx, vy + 4, vw, vh - 10, '#fff2c4', op(0.15)));
      c.lampe(vx + vw / 2, sol + 4, vw * 0.9, 18);
      c.reflet(vx + vw / 2, sol + 9, vw * 0.8, 6, '#ffc66e', 0.45);
    }
  }

  function reverbere(c, x, sol, h, o) {
    o = o || {};
    var b = c.b, col = '#1f2622', y0 = sol - h;
    var g = [];
    g.push(P('M' + n(x - 5) + ',' + n(sol) + 'h10l-2,-9h-6z', col, K2));
    g.push(R(x - 1.2, y0 + 2, 2.4, h - 10, col));
    g.push(R(x - 2.2, y0 + h * 0.45, 4.4, 2.2, col));
    g.push(R(x - 2.2, y0 + 4, 4.4, 2, col));
    g.push(P('M' + n(x) + ',' + n(y0 + 9) + 'q-6,-1 -6,-5M' + n(x) + ',' + n(y0 + 9) + 'q6,-1 6,-5', 'none', ST(col, 0.9)));
    g.push(PG([x - 4, y0, x + 4, y0, x + 6, y0 - 12, x - 6, y0 - 12], o.verre || '#e9dfc0', K2));
    g.push(L(x, y0, x, y0 - 12, col, 0.6));
    g.push(PG([x - 7.5, y0 - 12, x + 7.5, y0 - 12, x, y0 - 19], col));
    g.push(C(x, y0 - 20, 1.3, col));
    b.push(g.join(''));
    if (c.nuit) {
      c.l.push(C(x, y0 - 6, 34, c.halo('#ffc96a', 0.5)));
      c.l.push(PG([x - 4, y0, x + 4, y0, x + 6, y0 - 12, x - 6, y0 - 12], '#ffe9a6'));
      c.l.push(L(x, y0, x, y0 - 12, '#8a6a30', 0.6));
      c.l.push(PG([x - 3.5, y0 + 1, x + 3.5, y0 + 1, x + h * 0.28, sol, x - h * 0.28, sol], c.lin([[0, '#ffd98a', 0.22], [1, '#ffd98a', 0.02]])));
      c.lampe(x, y0 + h * 0.55, h * 0.62, h * 0.75);
      if (o.reflet !== false) c.reflet(x, sol + 5, 10, 8, '#ffcf72', 0.5);
    }
  }

  // Victor Bastille en pied (imper beige, chapeau mou, moustache, cure-dent)
  function victor(c, x, sol, haut, o) {
    o = o || {};
    var sil = !!o.silhouette, z = o.couleur || '#120e18';
    function f(col) { return sil ? z : col; }
    var k = sil ? '' : K, g = [];
    if (!sil) g.push(E(0, 0, 20, 2.6, INK, op(0.3)));
    g.push(R(-9, -24, 6.5, 22, f('#4a3c34'), k));
    g.push(R(2.5, -24, 6.5, 22, f('#3e322c'), k));
    g.push(P('M-12,-0.5q0,-4 5,-4h2.5v4z', f(CO.noir), k));
    g.push(P('M12,-0.5q0,-4 -5,-4h-2.5v4z', f(CO.noir), k));
    g.push(P('M-7,-73L-17,-67Q-20,-52 -19,-40L-22,-17Q0,-13 22,-17L19,-40Q20,-52 17,-67L7,-73Z', f(CO.beige), k));
    if (!sil) {
      g.push(P('M3,-72L7,-73L17,-67Q20,-52 19,-40L22,-17Q14,-15 4,-15Z', CO.beige2, op(0.55)));
      g.push(L(0, -58, 0, -15.5, INK, 0.8));
      g.push(R(-19.3, -45, 38.6, 3.5, CO.beige2, K2));
      g.push(R(-2.5, -45.6, 5, 4.6, 'none', K2));
      g.push(P('M-12.5,-65Q-16.5,-50 -13,-37', 'none', ST(INK, 0.7)));
      g.push(P('M12.5,-65Q16.5,-50 13,-37', 'none', ST(INK, 0.7)));
      g.push(C(-3, -52, 0.9, INK)); g.push(C(-3, -35, 0.9, INK));
    }
    g.push(P('M-6.5,-74L-1,-58L-11.5,-66L-10.5,-78Z', f('#c19a5a'), k));
    g.push(P('M6.5,-74L1,-58L11.5,-66L10.5,-78Z', f('#ad8650'), k));
    g.push(E(0, -80, 5.6, 7, f(CO.peau), k));
    if (!sil) {
      g.push(P('M-5.6,-82Q0,-79.5 5.6,-82L5.6,-86L-5.6,-86Z', INK, op(0.35)));
      g.push(L(-3.6, -81, -1.4, -81.3, INK, 0.9)); g.push(L(1.4, -81.3, 3.6, -81, INK, 0.9));
      g.push(P('M-4.6,-76Q-2,-78.4 0,-76.9Q2,-78.4 4.6,-76Q2,-75 0,-75.9Q-2,-75 -4.6,-76Z', '#3a2418'));
      g.push(L(2.4, -74.8, 8, -73.2, '#ecd7a2', 0.8));
    }
    g.push(P('M-7.5,-85L-6.6,-93.6Q-3.5,-97.2 0,-95.2Q3.5,-97.2 6.6,-93.6L7.5,-85Z', f('#6b4a35'), k));
    if (!sil) g.push(R(-7.3, -88.6, 14.6, 3, '#24160e'));
    g.push(P('M-14.5,-84.6Q0,-89.8 14.5,-84.6Q0,-81.4 -14.5,-84.6Z', f('#5a3d2b'), k));
    var s = haut / 100;
    (o.calque || c.b).push(G(g.join(''), tr(x, sol, o.miroir ? -s : s, s)));
  }

  // Silhouettes génériques (passants, clients, agent)
  function passant(type, x, sol, haut, coul) {
    var g;
    if (type === 'femme') {
      g = C(0, -88, 6, coul) + C(2, -95, 4.5, coul) + P('M-5,-80Q-12,-74 -11,-60L-16,-6H16L11,-60Q12,-74 5,-80Z', coul) +
        R(-6, -8, 3, 8, coul) + R(3, -8, 3, 8, coul);
    } else if (type === 'agent') {
      g = R(-6, -101, 12, 8, coul) + R(-8, -94, 16, 2, coul) + E(0, -86, 6, 7, coul) +
        P('M-6,-78L-19,-70L-22,-36H22L19,-70L6,-78Z', coul) + R(-8, -40, 6.5, 40, coul) + R(1.5, -40, 6.5, 40, coul);
    } else {
      g = P('M-13,-87Q0,-91 13,-87Q0,-84 -13,-87Z', coul) + P('M-7,-87L-6,-95Q0,-98 6,-95L7,-87Z', coul) + E(0, -80, 6, 7, coul) +
        P('M-7,-73L-17,-67Q-20,-50 -19,-38L-21,-18H21L19,-38Q20,-50 17,-67L7,-73Z', coul) + R(-9, -22, 6.5, 22, coul) + R(2.5, -22, 6.5, 22, coul);
    }
    return G(g, tr(x, sol, haut / 100));
  }

  // Citroën DS (le nez à gauche ; miroir pour l'autre sens)
  function voitureDS(c, x, sol, larg, coul, o) {
    o = o || {};
    var g = [];
    g.push(E(50, 0, 50, 3, INK, op(0.35)));
    g.push(P('M2,-10Q0,-16 7,-17.5L27,-20Q35,-31 51,-32L70,-32Q83,-31 91,-21Q99,-19 100,-12L100,-8Q100,-5 96,-5L6,-5Q2,-5 2,-10Z', coul, K));
    g.push(P('M31,-20.5Q37,-29 50,-30L57,-30L57,-20.5Z', '#2b3240', K2));
    g.push(P('M60,-30L70,-30Q79,-29 87,-20.5L60,-20.5Z', '#2b3240', K2));
    if (!c.nuit) {
      g.push(PG([40, -21, 46, -29, 50, -29, 44, -21], CO.vitreReflet, op(0.5)));
      g.push(PG([66, -21, 70, -29, 73, -29, 69, -21], CO.vitreReflet, op(0.5)));
    }
    g.push(P('M8,-15Q30,-19 60,-19Q85,-19 97,-14', 'none', ST('#ffffff', 0.6) + ' ' + op(0.35)));
    g.push(C(19, -5, 6.5, '#151515', K2)); g.push(C(19, -5, 2.6, '#9aa0a6'));
    g.push(C(80, -5, 6.5, '#151515', K2)); g.push(C(80, -5, 2.6, '#9aa0a6'));
    g.push(P('M72,-5Q72,-14 80,-14Q88,-14 88,-5Z', coul, K2));
    g.push(R(-0.5, -9, 9, 2.2, '#c9ccd0', K2));
    g.push(R(92, -9, 8.5, 2.2, '#c9ccd0', K2));
    g.push(C(4.5, -13, 2.1, '#f1e8c8', K2));
    g.push(R(96, -14, 3, 2.5, '#b8352a'));
    var s = larg / 100;
    c.b.push(G(g.join(''), tr(x, sol, o.miroir ? -s : s, s)));
    if (c.nuit && o.phares) {
      var px = o.miroir ? x - 4.5 * s : x + 4.5 * s, dir = o.miroir ? 1 : -1;
      c.l.push(C(px, sol - 13 * s, 5, c.halo('#fff2c0', 0.9)));
      c.l.push(PG([px, sol - 14 * s, px + dir * 90, sol - 30 * s, px + dir * 90, sol + 6], c.lin([[0, '#fff2c0', 0.35], [1, '#fff2c0', 0]], o.miroir ? 0 : 1, 0, o.miroir ? 1 : 0, 0)));
    }
  }

  // Arbre (platane) : contour encré obtenu en dessinant deux fois les touffes
  function arbre(c, x, sol, h, r, o) {
    o = o || {};
    var rr = alea(o.graine || Math.round(x * 7 + h));
    var b = o.calque || c.b;
    b.push(P('M' + n(x - 5) + ',' + n(sol) + 'Q' + n(x - 2) + ',' + n(sol - h * 0.4) + ' ' + n(x - 3) + ',' + n(sol - h * 0.75) +
      'L' + n(x + 3) + ',' + n(sol - h * 0.75) + 'Q' + n(x + 2) + ',' + n(sol - h * 0.4) + ' ' + n(x + 6) + ',' + n(sol) + 'Z', '#9c8a62', K));
    for (var i = 0; i < 5; i++) b.push(E(x - 2 + rr() * 5, sol - h * (0.15 + rr() * 0.5), 1.2 + rr() * 1.5, 2 + rr() * 2, '#d7cba0', op(0.8)));
    b.push(P('M' + n(x) + ',' + n(sol - h * 0.6) + 'l-' + n(r * 0.4) + ',-' + n(r * 0.35) + 'M' + n(x) + ',' + n(sol - h * 0.66) + 'l' + n(r * 0.35) + ',-' + n(r * 0.4),
      'none', ST('#7d6c4a', 2.2)));
    var cy = sol - h + r * 0.55, touffes = [];
    for (i = 0; i < 9; i++) {
      var a = (i / 9) * Math.PI * 2, d = r * (0.45 + rr() * 0.25);
      touffes.push([x + Math.cos(a) * d * 1.15, cy + Math.sin(a) * d * 0.75, r * (0.38 + rr() * 0.18)]);
    }
    touffes.push([x, cy, r * 0.6]);
    var v1 = o.v1 || CO.vert, v2 = o.v2 || CO.vert2, v3 = o.v3 || CO.vert3;
    var tf = touffes.map(function (t) { return C(t[0], t[1], t[2], v2, 'stroke="' + INK + '" stroke-width="2.2"'); }).join('');
    b.push(tf);
    b.push(touffes.map(function (t) { return C(t[0], t[1], t[2], v2); }).join(''));
    b.push(touffes.map(function (t) { return C(t[0] - t[2] * 0.18, t[1] - t[2] * 0.2, t[2] * 0.86, v1); }).join(''));
    b.push(touffes.filter(function (t) { return t[1] < cy + 2 && t[0] < x + r * 0.3; })
      .map(function (t) { return C(t[0] - t[2] * 0.35, t[1] - t[2] * 0.35, t[2] * 0.42, v3); }).join(''));
  }

  function banc(x, sol, w) {
    var v = '#3f6a46', g = '';
    g += P('M' + n(x + 3) + ',' + n(sol) + 'q-2,-6 2,-9l1,-8M' + n(x + w - 3) + ',' + n(sol) + 'q2,-6 -2,-9l-1,-8', 'none', ST('#1d2420', 2));
    g += R(x, sol - 22, w, 2.6, v, K2) + R(x, sol - 18, w, 2.6, v, K2) + R(x - 1, sol - 10, w + 2, 2.8, v, K2) + R(x, sol - 7.5, w, 1.8, '#2f5236', K2);
    return g;
  }

  function landau(x, sol, s) {
    var g = '';
    g += C(10, -7, 7, 'none', ST(INK, 1.4)) + C(10, -7, 1.5, INK) + C(32, -7, 7, 'none', ST(INK, 1.4)) + C(32, -7, 1.5, INK);
    g += P('M10,-7l0,-6M10,-7l5,-3M10,-7l-5,-3M32,-7l0,-6M32,-7l5,-3M32,-7l-5,-3', 'none', ST(INK, 0.5));
    g += P('M2,-24Q4,-13 14,-12H30Q40,-13 41,-24Z', '#2c3e5c', K);
    g += P('M2,-24Q2,-42 22,-42L22,-24Z', '#24344e', K);
    g += P('M7,-24Q7,-37 22,-38M12,-24Q13,-34 22,-34', 'none', ST('#5a6f93', 0.8));
    g += P('M2,-24H41', 'none', ST('#f4ecd8', 1.6));
    g += P('M2,-23q2,2 4,0q2,2 4,0q2,2 4,0q2,2 4,0q2,2 4,0q2,2 4,0q2,2 4,0q2,2 4,0q2,2 4,0q2,2 4,0', 'none', ST('#f4ecd8', 0.8));
    g += P('M41,-22L50,-36l4,1', 'none', ST(INK, 1.4));
    return G(g, tr(x, sol, s));
  }

  function grille(x1, x2, sol, h, col) {
    var d = '', g = '';
    for (var x = x1; x <= x2; x += 5) d += 'M' + n(x) + ',' + n(sol) + 'v' + n(-h) + 'M' + n(x - 1.3) + ',' + n(sol - h + 1.6) + 'l1.3,-3l1.3,3';
    g += P(d, 'none', ST(col, 0.9));
    g += R(x1, sol - h + 3, x2 - x1, 1.2, col) + R(x1, sol - 3, x2 - x1, 1.2, col);
    return g;
  }

  function pigeonSol(x, sol, s, miroir) {
    var g = E(0, -5, 6, 4, '#8d8f9a', K2) + C(5, -10, 2.8, '#7a7d8a', K2) + P('M7.5,-10.5l2.5,1l-2.5,0.8z', '#d88a3a') +
      C(5.6, -10.8, 0.6, INK) + P('M-5,-6l-4,-1l3,3z', '#6a6c78', K2) + P('M3,-7q2,-2 4,-1', 'none', ST('#5c8c6e', 1.2)) +
      L(-1, -1.5, -1.5, 0, '#d88a3a', 0.6) + L(1, -1.5, 1.5, 0, '#d88a3a', 0.6);
    return G(g, tr(x, sol, miroir ? -s : s, s));
  }

  function pavés(c) {
    return c.motif(12, 7,
      R(0, 0, 12, 7, '#6e5038') + R(0.5, 0.5, 5.2, 2.6, '#9a7856', 'rx="1"') + R(6.5, 0.5, 5, 2.6, '#8f6e4e', 'rx="1"') +
      R(-2.5, 4, 5.5, 2.5, '#94734f', 'rx="1"') + R(3.5, 4, 5.3, 2.5, '#9e7c58', 'rx="1"') + R(9.5, 4, 5.5, 2.5, '#94734f', 'rx="1"'));
  }

  function trottoirEtRue(c, ySol, H) {
    var b = c.b;
    b.push(R(0, ySol, c.W, 7, '#b99c78'));
    b.push(R(0, ySol, c.W, 1.2, INK, op(0.5)));
    b.push(R(0, ySol + 7, c.W, 2.5, '#d8c2a0', K2));
    b.push(R(0, ySol + 9.5, c.W, H - ySol - 9.5, pavés(c)));
    b.push(R(0, ySol + 9.5, c.W, 3, INK, op(0.2)));
    if (c.nuit) c.l.push(R(0, ySol + 9.5, c.W, H - ySol - 9.5, c.lin([[0, '#9ab0ff', 0.05], [1, '#9ab0ff', 0.12]])));
  }

  function enseigneVerticale(c, x, y, mots, coulNeon, h) {
    var lettres = mots.split(''), pas = (h || 70) / lettres.length;
    c.b.push(L(x - 8, y + 6, x + 1, y + 6, INK, 1.2));
    c.b.push(L(x - 8, y + pas * lettres.length - 4, x + 1, y + pas * lettres.length - 4, INK, 1.2));
    c.b.push(R(x, y, 14, pas * lettres.length + 4, '#2a2030', K));
    var txt = '';
    lettres.forEach(function (ch, i) {
      txt += T(x + 7, y + 4 + pas * (i + 0.78), ch, Math.min(10, pas * 0.9), '@', 'text-anchor="middle" font-weight="bold"', FTT);
    });
    if (c.nuit) {
      c.l.push(R(x - 10, y - 8, 34, pas * lettres.length + 20, c.halo(coulNeon, 0.5)));
      c.l.push(G(txt.replace(/@/g, 'none'), 'stroke="' + coulNeon + '" stroke-width="2.4" ' + op(0.45)));
      c.l.push(txt.replace(/@/g, '#fff0f4'));
      c.lampe(x + 7, y + pas * lettres.length / 2, 40, 60, 0.6);
    } else {
      c.b.push(txt.replace(/@/g, '#e6a2a6'));
    }
  }

  function fumee(c, x, y, h, o) {
    c.l.push(P('M' + n(x) + ',' + n(y) + 'q-4,' + n(-h * 0.2) + ' 0,' + n(-h * 0.4) + 't0,' + n(-h * 0.35) + 't-2,' + n(-h * 0.25), 'none',
      ST('#efe6d6', 1.2) + ' ' + op(o || 0.45)));
  }

  /* ------------------------------------------------------------------
     SCÈNES (400 × 220)
     ------------------------------------------------------------------ */
  var S = {};

  /* ---------- Bureau de Victor, rue des Martyrs ---------- */
  S.bureau = function (c) {
    var b = c.b, l = c.l, nuit = c.nuit, i;
    b.push(R(0, 0, 400, 182, '#cfa97b'));
    for (i = 0; i < 400; i += 16) b.push(R(i + 5, 0, 6, 150, '#c49d6f', op(0.7)));
    b.push(R(0, 0, 400, 9, '#a98056', K2));
    b.push(R(0, 148, 400, 34, '#7d5434', K));
    b.push(R(0, 146, 400, 3.5, '#5e3b20', K2));
    for (i = 8; i < 400; i += 48) b.push(R(i, 154, 38, 22, 'none', K2 + ' ' + op(0.6)));
    b.push(R(0, 182, 400, 38, '#6b4226'));
    b.push(R(0, 182, 400, 2, INK, op(0.6)));
    for (i = 0; i < 4; i++) b.push(L(0, 191 + i * 8.5, 400, 191 + i * 8.5, '#4e2f19', 0.8));
    for (i = 0; i < 18; i++) b.push(L(i * 26 + (i % 2) * 13, 183 + (i % 4) * 8.5, i * 26 + (i % 2) * 13, 191 + (i % 4) * 8.5, '#4e2f19', 0.8));

    // fenêtre et vue sur la rue d'en face
    var wx = 22, wy = 24, ww = 118, wh = 110;
    b.push(R(wx - 6, wy - 6, ww + 12, wh + 12, '#5a3a22', K));
    b.push(R(wx, wy, ww, wh, nuit ? '#9aa6d8' : '#f3d495'));
    b.push(R(wx, wy + 26, ww, wh - 26, '#c99d6e'));
    b.push(R(wx, wy + 24, ww, 4, '#a98056'));
    for (i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var fx = wx + 8 + i * 26, fy = wy + 36 + j * 26;
      b.push(R(fx, fy, 12, 17, '#5a4438', K2));
      if (nuit && (i + j) % 2 === 0) fenetreLum(c, fx, fy, 12, 17);
    }
    enseigneVerticale(c, wx + ww - 22, wy + 14, 'HÔTEL', '#ff3d5a', 78);
    var bas = wy + wh * 0.7;
    for (var y = wy + 1; y < bas; y += 5.4) b.push(R(wx, y, ww, 3.4, '#f0e2c0', 'stroke="#b39466" stroke-width="0.4"'));
    b.push(L(wx + 28, wy, wx + 28, bas + 12, '#8a6a4a', 0.5));
    b.push(L(wx + ww - 28, wy, wx + ww - 28, bas + 2, '#8a6a4a', 0.5));
    b.push(E(wx + 28, bas + 13, 1.4, 2.4, '#8a6a4a'));
    b.push(R(wx, bas, ww, 3, '#d8c49c', K2));
    b.push(R(wx + ww / 2 - 1.5, bas + 3, 3, wh - wh * 0.7 - 3, '#5a3a22'));
    b.push(R(wx - 10, wy + wh + 5, ww + 20, 6, '#6b4226', K));
    // cactus sur l'appui
    b.push(P('M34,135h12l-2,-6h-8z', '#b0603f', K2));
    b.push(P('M38,129v-12q2,-3 4,0v12zM42,122h3v-4q1.5,-2 3,0v6h-6z', '#5e7b47', K2));

    // patère, parapluie, écharpe
    b.push(L(156, 52, 156, 182, '#3a2418', 3));
    b.push(E(156, 182, 9, 2, '#3a2418'));
    b.push(P('M150,58q6,-6 12,0', 'none', ST('#3a2418', 2)));
    b.push(P('M151,60q5,22 1,48l6,2q4,-24 0,-50z', '#a33a2c', K2));
    b.push(P('M152,108l3,7l3,-6zM154,108l1,7', '#a33a2c', K2));
    b.push(P('M164,182l3,-46q4,-2 8,2l-6,44z', '#26303a', K2));
    b.push(P('M167,136q0,-6 4,-6', 'none', ST('#3a2418', 1.4)));

    // calendrier, horloge, coupure de journal
    b.push(R(180, 26, 26, 34, '#f1e6cc', K2));
    b.push(R(180, 26, 26, 8, '#b8352a', K2));
    b.push(T(193, 32.5, 'AVRIL', 5, '#f1e6cc', 'text-anchor="middle" font-weight="bold"'));
    b.push(T(193, 49, '12', 13, INK, 'text-anchor="middle" font-weight="bold"', FTT));
    b.push(T(193, 57, '1974', 5, INK, 'text-anchor="middle"'));
    b.push(C(250, 36, 14, '#f4e8c8', K));
    b.push(C(250, 36, 14, 'none', 'stroke="#6b4226" stroke-width="2.4"'));
    for (i = 0; i < 12; i++) {
      var a = i * Math.PI / 6;
      b.push(L(250 + Math.cos(a) * 10, 36 + Math.sin(a) * 10, 250 + Math.cos(a) * 12, 36 + Math.sin(a) * 12, INK, 0.8));
    }
    b.push(L(250, 36, 250, 27, INK, 1.2)); b.push(L(250, 36, 256, 39, INK, 1.2));
    b.push(R(286, 24, 36, 44, '#3a2418', K));
    b.push(R(289, 27, 30, 38, '#efe6d0'));
    b.push(T(304, 34, "L'ÉCHO", 5, INK, 'text-anchor="middle" font-weight="bold"', FTT));
    b.push(R(292, 37, 24, 12, '#8a8070'));
    b.push(P('M300,49v-6q4,-4 8,0v6z', '#3a3028'));
    for (i = 0; i < 4; i++) b.push(L(292, 52 + i * 3.2, 316, 52 + i * 3.2, '#8a8070', 0.8));

    // porte vitrée (texte vu de l'intérieur, donc à l'envers)
    b.push(R(334, 28, 64, 155, '#6b4226', K));
    b.push(R(341, 36, 50, 64, '#d6cfb6', K));
    b.push(R(341, 36, 50, 64, '#ffffff', op(0.15)));
    b.push(G(T(366, 60, 'V. BASTILLE', 7, '#2a1a12', 'text-anchor="middle" font-weight="bold"', FTT) +
      T(366, 70, 'DÉTECTIVE PRIVÉ', 4.6, '#2a1a12', 'text-anchor="middle" letter-spacing="0.6"') +
      T(366, 80, 'ENQUÊTES · FILATURES', 3.6, '#2a1a12', 'text-anchor="middle"'), 'transform="matrix(-1 0 0 1 732 0)" ' + op(0.75)));
    b.push(R(341, 110, 50, 62, 'none', K2));
    b.push(R(346, 116, 40, 50, 'none', K2 + ' ' + op(0.5)));
    b.push(C(344, 107, 2.6, CO.cuivre, K2));

    // fauteuil et Victor derrière le bureau
    b.push(P('M224,150L226,96Q250,86 274,96L276,150Z', '#5a2f22', K));
    for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) b.push(C(236 + i * 14, 104 + j * 14, 1.1, '#3a1d14'));
    victor(c, 250, 172, 100);
    // bureau
    b.push(R(170, 138, 160, 8, '#7a4a2a', K));
    b.push(R(170, 138, 160, 2, '#9a6a40'));
    b.push(R(176, 146, 148, 37, '#62391f', K));
    [[182, 151], [182, 166], [272, 151], [272, 166]].forEach(function (p) {
      b.push(R(p[0], p[1], 46, 12.5, '#70452a', K2));
      b.push(R(p[0] + 18, p[1] + 5, 10, 2, CO.cuivre));
    });
    b.push(R(230, 150, 40, 30, '#55301b', op(0.6)));
    // machine à écrire
    b.push(P('M184,138L189,123L231,123L236,138Z', '#4f5d4c', K));
    b.push(R(196, 100, 28, 22, CO.papier, K2));
    for (i = 0; i < 4; i++) b.push(L(199, 105 + i * 3.4, 220 - (i % 2) * 6, 105 + i * 3.4, '#6b625a', 0.7));
    b.push(R(186, 118, 48, 6.5, '#3b473a', K));
    b.push(C(184, 121, 3, '#2b2b2b', K2)); b.push(C(236, 121, 3, '#2b2b2b', K2));
    for (i = 0; i < 3; i++) for (j = 0; j < 8 - i; j++) b.push(C(193 + i * 2 + j * 4.6, 127 + i * 3.6, 1.3, '#f1e6cc', 'stroke="#111" stroke-width="0.5"'));
    // tasse de café
    b.push(E(246, 138, 7, 1.6, '#e9dfc8', K2));
    b.push(P('M241,137v-7h10v7q-5,2 -10,0z', '#f4ecd8', K2));
    b.push(P('M251,131q4,0 3,3t-3,2', 'none', ST(INK, 0.7)));
    // téléphone à cadran
    b.push(P('M266,138Q268,124 282,123Q296,124 298,138Z', '#1c1410', K));
    b.push(C(282, 131, 5.2, '#e9e0c8', K2));
    b.push(C(282, 131, 1.6, '#1c1410'));
    b.push(P('M263,121q2,-6 7,-5h24q5,-1 7,5l-3,2q-2,-3 -5,-3h-22q-3,0 -5,3z', '#1c1410', K2));
    b.push(P('M298,134q6,2 4,8t4,8t2,10', 'none', ST('#1c1410', 0.9)));
    // lampe de banquier
    b.push(E(315, 137.5, 9, 2.4, CO.cuivre, K2));
    b.push(L(315, 137, 315, 119, CO.cuivre, 2));
    b.push(P('M299,120Q315,106 331,120Z', '#2f6b4a', K));
    // cendrier
    b.push(E(212, 138.6, 6, 1.4, '#9aa6b0', K2));
    fumee(c, 214, 137, 30, nuit ? 0.35 : 0.5);
    fumee(c, 247, 129, 14, 0.4);

    // lumière
    var stries = [];
    for (i = 0; i < 9; i++) {
      var y0 = 34 + i * 9.5;
      stries.push(PG([142, y0, 330, y0 + 70, 330, y0 + 74, 142, y0 + 4]));
    }
    if (nuit) {
      l.push(G(stries.join(''), 'fill="#ff4f79" ' + op(0.13)));
      l.push(P('M299,120Q315,106 331,120Z', '#3f9a6c', op(0.9)));
      l.push(E(315, 120.5, 15, 1.6, '#fff0b8'));
      c.cone(315, 121, 30, 140, 90, 0.95);
      c.lampe(300, 128, 135, 75);
      c.lampe(250, 95, 40, 30, 0.6);
      l.push(PG([300, 121, 330, 121, 360, 140, 270, 140], c.lin([[0, '#ffe2a0', 0.35], [1, '#ffe2a0', 0.05]])));
    } else {
      l.push(G(stries.join(''), 'fill="#fff3c8" ' + op(0.22)));
      l.push(PG([wx, wy, wx + ww, wy, 330, 220, 150, 220], '#fff0c4', op(0.1)));
    }
  };

  /* ---------- Rue des Martyrs ---------- */
  function sacreCoeur(b, x, y, s, coul) {
    var g = E(0, 18, 70, 14, coul) +
      R(-22, -6, 44, 22, coul) + E(0, -6, 13, 15, coul) + R(-3, -28, 6, 9, coul) + E(0, -29, 3.5, 4, coul) + L(0, -34, 0, -40, coul, 1) +
      E(-17, -6, 6, 8, coul) + E(17, -6, 6, 8, coul) + R(26, -26, 9, 40, coul) + E(30.5, -27, 5, 6, coul) + R(-34, 2, 14, 14, coul) + E(-27, 2, 6, 6, coul);
    b.push(G(g, tr(x, y, s)));
  }

  S.rue_martyrs = function (c) {
    var b = c.b, nuit = c.nuit;
    ciel(c, 190, { lune: [300, 32, 12], soleil: [330, 40, 16] });
    immeuble(c, -6, 186, 98, 150, { boutique: { nom: 'BOULANGERIE', fond: '#2c4565', store: ['#e9dcc0', '#3f5f86'], taille: 5.2,
      vitrine: function (x, y, w, h) {
        var s = ''; for (var i = 0; i < 5; i++) s += E(x + 6 + i * (w - 10) / 4, y + h - 4, 4, 2.2, '#d9a35a', K2);
        s += P('M' + n(x + 4) + ',' + n(y + h - 10) + 'l' + n(w - 8) + ',-4', 'none', ST('#e0b26a', 2.4));
        return s;
      } }, cheminees: 2 });
    immeuble(c, 92, 186, 82, 138, { couleur: '#ecd2a8', boutique: { nom: 'TABAC', fond: '#8c271f', store: ['#b8352a', '#f1e6cc'] }, cheminees: 1, ombreDiag: true });
    // carotte du tabac
    b.push(L(136, 140, 146, 140, INK, 1.2));
    b.push(PG([146, 140, 150, 132, 154, 140, 150, 148], '#c0392b', K));
    b.push(T(150, 141.8, 'TABAC', 2.4, '#f1e6cc', 'text-anchor="middle"'));
    immeuble(c, 174, 186, 112, 160, { couleur: '#e2c296', boutique: { nom: 'CAFÉ DES MARTYRS', fond: '#2f4630', store: ['#b8352a', '#efe0bb'], taille: 5.4 } });
    immeuble(c, 286, 186, 122, 144, { couleur: '#e9cfa2', cheminees: 2 });
    enseigneVerticale(c, 300, 92, 'HÔTEL', '#ff3d6e', 64);
    trottoirEtRue(c, 186, 220);
    // terrasse du café
    [[196, 1], [222, -1]].forEach(function (t) {
      b.push(E(t[0], 176, 6, 1.6, '#c9ccd0', K2));
      b.push(L(t[0], 177, t[0], 186, INK, 0.9));
      b.push(P('M' + n(t[0] - 9) + ',186v-9q0,-4 3,-4M' + n(t[0] + 9) + ',186v-9q0,-4 -3,-4', 'none', ST('#7a4a2a', 1)));
    });
    reverbere(c, 156, 188, 58);
    reverbere(c, 360, 188, 58);
    voitureDS(c, 214, 212, 92, nuit ? '#3d5a80' : '#4f6f97', { phares: true });
    victor(c, 64, 191, 46);
    if (!nuit) {
      b.push(pigeonSol(110, 190, 0.7));
      b.push(pigeonSol(124, 191, 0.65, true));
    }
    if (nuit) {
      c.pluie(120, 0.3);
      c.reflet(306, 196, 14, 7, '#ff5a7a', 0.5);
    }
  };

  /* ---------- Square (parc) ---------- */
  function manege(c, x, sol, s) {
    var g = [], lum = [];
    g.push(E(0, -4, 48, 7, '#7a4a2a', K));
    g.push(R(-48, -6, 96, 5, '#a33a2c', K2));
    for (var i = 0; i < 8; i++) {
      var px = -42 + i * 12;
      g.push(L(px, -6, px, -50, CO.or, 1.4));
    }
    var chev = function (cx, cy, coul, m) {
      return G(P('M-7,0q2,-5 8,-5h4l3,-4q3,-1 3,2l-2,4q2,4 -1,7h-12q-4,0 -3,-4z', coul, K2) + L(-6, 1, -8, 6, INK, 1) + L(4, 2, 6, 7, INK, 1) +
        P('M-7,-2q-3,0 -4,4', 'none', ST(INK, 1.2)), tr(cx, cy, m ? -1 : 1, 1));
    };
    g.push(chev(-30, -24, '#f1e6cc')); g.push(chev(-6, -30, '#e8b04a', true)); g.push(chev(18, -22, '#f1e6cc')); g.push(chev(38, -28, '#c9d4dc', true));
    g.push(R(-50, -56, 100, 7, '#f1e6cc', K));
    var d = 'M-50,-49';
    for (i = 0; i < 10; i++) d += 'q5,5 10,0';
    g.push(P(d + 'z', '#b8352a', K2));
    g.push(PG([-54, -56, 54, -56, 0, -92], '#b8352a', K));
    for (i = 0; i < 6; i++) g.push(PG([-54 + i * 18, -56, -45 + i * 18, -56, 0, -92], '#f1e6cc'));
    g.push(PG([-54, -56, 54, -56, 0, -92], 'none', K));
    g.push(L(0, -92, 0, -102, INK, 1));
    g.push(P('M0,-102l9,2.5l-9,2.5z', '#b8352a'));
    g.push(T(0, -50.8, 'MANÈGE', 5, '#8c271f', 'text-anchor="middle" font-weight="bold" letter-spacing="1"', FTT));
    for (i = 0; i < 11; i++) lum.push([-50 + i * 10, -56]);
    for (i = 0; i < 7; i++) lum.push([-45 + i * 15, -8]);
    var s0 = s || 1;
    c.b.push(G(g.join(''), tr(x, sol, s0)));
    lum.forEach(function (p) {
      var lx = x + p[0] * s0, ly = sol + p[1] * s0;
      if (c.nuit) { c.l.push(C(lx, ly, 4, c.halo('#ffd37a', 0.7))); c.l.push(C(lx, ly, 1.1, '#fff4c8')); }
      else c.b.push(C(lx, ly, 1, '#fff4c8', K2));
    });
    if (c.nuit) c.lampe(x, sol - 40 * s0, 70 * s0, 55 * s0);
  }

  function sceneParc(c, H, decor) {
    var b = c.b, nuit = c.nuit, sol = H - 40, i;
    ciel(c, sol, { lune: [200, 30, 13], soleil: [200, 36, 16] });
    lointain(c, sol - 58, '#d6ab80', 23, { haut: 24 });
    lointain(c, sol - 40, '#c99a70', 5, { haut: 14 });
    b.push(R(0, sol - 30, 400, H - sol + 30, '#7f9b58'));
    b.push(R(0, sol - 30, 400, 3, '#5e7b47'));
    b.push(grille(0, 400, sol - 28, 12, '#1d2420'));
    // massifs
    [[20, sol - 30], [380, sol - 28]].forEach(function (m) {
      for (var k = 0; k < 6; k++) b.push(C(m[0] - 20 + k * 8, m[1] - 4 - (k % 2) * 3, 7, '#3f5f37', K2));
    });
    arbre(c, 38, sol - 8, 150, 46, { graine: 3 });
    arbre(c, 360, sol - 6, 158, 50, { graine: 9 });
    // allée
    b.push(P('M0,' + n(sol + 6) + 'Q200,' + n(sol - 14) + ' 400,' + n(sol + 6) + 'L400,' + H + 'L0,' + H + 'Z', '#dcc08f'));
    b.push(P('M0,' + n(sol + 6) + 'Q200,' + n(sol - 14) + ' 400,' + n(sol + 6), 'none', ST('#b89a6c', 1.4)));
    for (i = 0; i < 40; i++) b.push(C(c.rnd() * 400, sol + 4 + c.rnd() * (H - sol - 6), 0.6 + c.rnd(), '#bfa070', op(0.8)));
    manege(c, 214, sol - 2, decor ? 1.05 : 0.95);
    b.push(banc(70, sol + 6, 52));
    b.push(landau(126, sol + 9, 0.9));
    reverbere(c, 300, sol + 2, 74, { reflet: false });
    if (decor) {
      // bassin, corbeille, bac à sable, buissons supplémentaires
      b.push(E(318, H - 26, 46, 11, '#a89a84', K));
      b.push(E(318, H - 27, 40, 8, nuit ? '#3a4f70' : '#7fa3a8', K2));
      b.push(P('M300,' + n(H - 28) + 'q10,-3 20,0t20,0', 'none', ST('#d5e6e6', 0.8)));
      b.push(R(314, H - 46, 8, 18, '#a89a84', K2));
      b.push(E(318, H - 47, 9, 2.5, '#a89a84', K2));
      b.push(P('M318,' + n(H - 50) + 'q-6,-8 -10,2M318,' + n(H - 50) + 'q6,-8 10,2', 'none', ST('#cfe3e6', 1)));
      b.push(P('M24,' + n(H - 10) + 'l2,-18h14l2,18z', '#3f6a46', K));
      for (i = 0; i < 4; i++) b.push(L(28 + i * 3.5, H - 27, 27 + i * 3.6, H - 11, '#2f5236', 0.8));
      b.push(R(22, H - 30, 22, 3, '#2f5236', K2));
      b.push(R(120, H - 34, 90, 22, '#e8d2a0', K));
      b.push(R(120, H - 34, 90, 22, 'none', 'stroke="#8b5a2b" stroke-width="3"'));
      for (i = 0; i < 18; i++) b.push(C(126 + c.rnd() * 78, H - 30 + c.rnd() * 16, 0.6, '#c4a670'));
      [[70, H - 20], [250, H - 16], [394, H - 30]].forEach(function (m) {
        for (var k = 0; k < 4; k++) b.push(C(m[0] - 12 + k * 8, m[1] - (k % 2) * 4, 8, '#4f7040', K2));
        for (k = 0; k < 4; k++) b.push(C(m[0] - 13 + k * 8, m[1] - 2 - (k % 2) * 4, 6, '#5e7b47'));
      });
      b.push(pigeonSol(270, H - 40, 0.8));
      for (i = 0; i < 14; i++) {
        var fx = c.rnd() * 400, fy = sol + 10 + c.rnd() * (H - sol - 14);
        b.push(P('M' + n(fx) + ',' + n(fy) + 'q2,-2 4,0q-2,2 -4,0z', ['#c87a3a', '#d6a040', '#a8562a'][i % 3], K2));
      }
    } else if (!nuit) {
      b.push(pigeonSol(180, sol + 10, 0.7));
      b.push(pigeonSol(196, sol + 12, 0.7, true));
      b.push(pigeonSol(268, sol + 8, 0.6));
    }
  }
  S.parc = function (c) { sceneParc(c, 220, false); };

  /* @@SCENES@@ */

  /* ------------------------------------------------------------------
     DÉCORS DE FOUILLE (400 × 300)
     ------------------------------------------------------------------ */
  var D = {
    parc: function (c) { sceneParc(c, 300, true); }
  };

  /* @@PORTRAITS@@ */
  var NOMS = {}; var PORTRAITS = {}; function icone() { return ''; }


  /* ---------- Scène générique : silhouette sous un réverbère ---------- */
  function sceneGenerique(c) {
    var b = c.b, W = c.W, H = c.H, sol = H - 30;
    ciel(c, sol, { lune: [W * 0.78, H * 0.2, 13], nuages: false, soleil: [W * 0.78, H * 0.22, 16] });
    lointain(c, sol - 40, '#cf9f74', 31, { haut: 30 });
    lointain(c, sol - 10, '#b98a62', 32, { haut: 22 });
    trottoirEtRue(c, sol, H);
    reverbere(c, W * 0.42, sol + 2, 110);
    victor(c, W * 0.52, sol + 4, 64, { silhouette: true, couleur: c.nuit ? '#0b0d1a' : '#2a1a12' });
    b.push(E(W * 0.52 + 30, sol + 6, 34, 2.5, INK, op(0.35)));
    if (c.nuit) c.pluie(110, 0.3);
    else c.l.push(PG([W * 0.42, 0, W * 0.6, 0, W, H, W * 0.7, H], '#fff3cf', op(0.08)));
  }

  /* ------------------------------------------------------------------
     API publique
     ------------------------------------------------------------------ */
  var LIBELLES = {
    bureau: 'Le bureau de Victor', rue_martyrs: 'La rue des Martyrs', parc: 'Le square', appartement_duroc: "L'appartement des Duroc",
    bar_jazz: 'Le club de jazz', commissariat: 'Le commissariat', quai_seine: 'Les quais de Seine', imprimerie: "L'imprimerie",
    cave_imprimerie: "La cave de l'imprimerie", toits: 'Les toits de Paris', voiture: 'En planque dans la voiture', cabine_telephone: 'La cabine téléphonique'
  };
  function graineDe(id) { var h = 7; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; }
  function momentDe(m) { return m === 'nuit' ? 'nuit' : 'jour'; }

  function scene(id, moment) {
    var m = momentDe(moment), cle = String(id || '');
    try {
      var c = new Ctx(m, 400, 220, graineDe(cle) + (m === 'nuit' ? 1 : 0), { sombre: cle === 'cave_imprimerie' && m === 'jour' });
      if (S.hasOwnProperty(cle)) S[cle](c); else sceneGenerique(c);
      return c.rendu('oeb-scene oeb-' + m, (LIBELLES[cle] || 'Paris, 1974') + (m === 'nuit' ? ', la nuit' : ', le jour'));
    } catch (e) {
      var c2 = new Ctx(m, 400, 220, 5);
      sceneGenerique(c2);
      return c2.rendu('oeb-scene oeb-' + m, 'Paris, 1974');
    }
  }

  function decor(id, moment) {
    var m = momentDe(moment), cle = String(id || '');
    try {
      var c = new Ctx(m, 400, 300, graineDe('d' + cle), { sombre: cle === 'cave_imprimerie' && m === 'jour' });
      if (D.hasOwnProperty(cle)) D[cle](c); else sceneGenerique(c);
      return c.rendu('oeb-decor oeb-' + m, 'Décor à fouiller : ' + (LIBELLES[cle] || 'Paris'));
    } catch (e) {
      var c2 = new Ctx(m, 400, 300, 5);
      sceneGenerique(c2);
      return c2.rendu('oeb-decor oeb-' + m, 'Paris, 1974');
    }
  }

  function portrait(id) {
    var cle = String(id || '');
    if (!PORTRAITS.hasOwnProperty(cle)) return '';
    try {
      var u = uid();
      var contenu = PORTRAITS[cle](u);
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" class="oeb-art oeb-portrait" role="img" aria-label="' +
        esc(NOMS[cle] || cle) + '"><defs>' + contenu[0] + '</defs>' + contenu[1] + '</svg>';
    } catch (e) { return ''; }
  }

  NOIR.art = {
    scene: scene,
    portrait: portrait,
    icone: icone,
    decor: decor,
    // utilitaires exposés (facultatifs)
    scenes: Object.keys(LIBELLES),
    decors: ['parc', 'appartement_duroc', 'imprimerie', 'cave_imprimerie'],
    portraits: Object.keys(NOMS)
  };
})();
