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
      l.push(R(vx, vy + 4, vw, vh - 10, c.vitreLum(), op(0.72)));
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
    if (nuit) victor(c, 64, 191, 46, { silhouette: true, couleur: '#0b0d1a', calque: c.l });
    else victor(c, 64, 191, 46);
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
    arbre(c, 38, sol - 8, decor ? 190 : 150, decor ? 56 : 46, { graine: 3 });
    arbre(c, 360, sol - 6, decor ? 200 : 158, decor ? 60 : 50, { graine: 9 });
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

  /* ---------- Appartement des Duroc (bourgeois, 16e… ou presque) ---------- */
  function sceneAppart(c, H, decor) {
    var b = c.b, l = c.l, nuit = c.nuit, i, mb = decor ? 200 : 176;
    var pp = c.motif(16, 20, R(0, 0, 16, 20, '#9db3a2') + R(0, 0, 2, 20, '#90a695') +
      P('M8,3.5l2.6,4.2l-2.6,4.2l-2.6,-4.2z', '#cbd6c1') + C(8, 16, 1.1, '#cbd6c1'));
    b.push(R(0, 0, 400, mb, pp));
    b.push(R(0, 0, 400, 10, '#efe6d2', K));
    b.push(R(0, 10, 400, 3, '#d8cdb4', K2));
    b.push(R(0, mb - 40, 400, 40, '#efe6d2', K));
    b.push(R(0, mb - 42, 400, 3, '#d8cdb4', K2));
    for (i = 0; i < 8; i++) b.push(R(8 + i * 50, mb - 34, 40, 28, 'none', 'stroke="#c4b796" stroke-width="1.2"'));
    var pq = c.motif(10, 10, PG([0, 0, 5, 5, 5, 10, 0, 5], '#a8743d') + PG([5, 5, 10, 0, 10, 5, 5, 10], '#9a6836') +
      P('M0,0L5,5L10,0M0,5L5,10L10,5', 'none', ST('#7a4e28', 0.4)));
    b.push(R(0, mb, 400, H - mb, pq));
    b.push(R(0, mb, 400, 2.5, '#6b4226'));
    // tapis persan
    var ty = mb + 6, tb = H - 4;
    b.push(PG([70, ty, 330, ty, 362, tb, 38, tb], '#8c271f', K));
    b.push(PG([82, ty + 3, 318, ty + 3, 346, tb - 4, 54, tb - 4], 'none', 'stroke="' + CO.or + '" stroke-width="1.5"'));
    b.push(PG([200, ty + 8, 250, (ty + tb) / 2, 200, tb - 8, 150, (ty + tb) / 2], '#2c4565', K2));
    b.push(C(200, (ty + tb) / 2, 4, CO.or));

    // fenêtre, rideaux de velours, lambrequin
    var fx = 300, fy = 26, fw = 66, fh = mb - 66;
    b.push(R(fx - 4, fy - 4, fw + 8, fh + 8, '#efe6d2', K));
    b.push(R(fx, fy, fw, fh, nuit ? '#a0aad8' : '#f4dca4'));
    b.push(R(fx, fy + fh * 0.35, fw, fh * 0.65, '#d6b688'));
    for (i = 0; i < 3; i++) b.push(R(fx + 6 + i * 21, fy + fh * 0.45, 9, 14, '#6a5444', K2));
    balcon(b, fx, fy + fh - 22, fw);
    b.push(L(fx + fw / 2, fy, fx + fw / 2, fy + fh, '#efe6d2', 2.4));
    for (i = 1; i < 4; i++) b.push(L(fx, fy + fh * i / 4, fx + fw, fy + fh * i / 4, '#efe6d2', 1.6));
    if (nuit) {
      l.push(C(fx + 48, fy + 14, 6, '#f5edd3'));
      l.push(C(fx + 48, fy + 14, 18, c.halo('#f6e7b8', 0.3)));
      fenetreLum(c, fx + 27, fy + fh * 0.45, 9, 14);
    }
    function rideau(x0, sens) {
      var d = 'M' + n(x0) + ',' + (fy - 8) + 'h' + n(sens * 22) + 'q' + n(-sens * 4) + ',' + n(fh * 0.45) + ' ' + n(-sens * 12) + ',' + n(fh * 0.55) +
        'q' + n(sens * 10) + ',' + n(fh * 0.1) + ' ' + n(sens * 8) + ',' + n(fh * 0.5) + 'h' + n(-sens * 18) + 'z';
      b.push(P(d, '#9c2a2a', K));
      for (var k = 1; k < 4; k++) b.push(L(x0 + sens * k * 5, fy - 6, x0 + sens * (k * 3), fy + fh + 4, '#741c1c', 1.2));
      b.push(E(x0 + sens * 9, fy + fh * 0.55, 6, 2.2, CO.or, K2));
    }
    rideau(fx - 16, 1);
    rideau(fx + fw + 16, -1);
    b.push(R(fx - 22, fy - 14, fw + 44, 10, '#9c2a2a', K));
    var dl = 'M' + (fx - 22) + ',' + (fy - 4);
    for (i = 0; i < 11; i++) dl += 'q5,7 10,0';
    b.push(P(dl + 'z', '#9c2a2a', K2));
    b.push(L(fx - 22, fy - 3, fx + fw + 22, fy - 3, CO.or, 1.4, 'stroke-dasharray="1 1.6"'));

    // portrait de l'ancêtre (moustachu et pompeux)
    var ax = 24, ay = decor ? 22 : 30;
    b.push(R(ax, ay, 56, 70, '#c9a040', K));
    b.push(R(ax + 5, ay + 5, 46, 60, '#2f4630'));
    b.push(P('M' + (ax + 10) + ',' + (ay + 65) + 'q2,-18 18,-20q16,2 18,20z', '#1c1410'));
    b.push(L(ax + 28, ay + 46, ax + 28, ay + 64, '#f1e6cc', 2));
    b.push(E(ax + 28, ay + 32, 9, 11, '#e0b48c', K2));
    b.push(P('M' + (ax + 19) + ',' + (ay + 30) + 'q-4,8 2,14M' + (ax + 37) + ',' + (ay + 30) + 'q4,8 -2,14', 'none', ST('#cfcfcf', 2.4)));
    b.push(P('M' + (ax + 20) + ',' + (ay + 37) + 'q8,-4 8,0q0,-4 8,0q-8,4 -8,1q0,3 -8,-1z', '#d8d8d8', K2));
    b.push(L(ax + 24, ay + 30, ax + 26, ay + 30, INK, 0.8)); b.push(L(ax + 30, ay + 30, ax + 32, ay + 30, INK, 0.8));
    b.push(R(ax + 20, ay + 72, 16, 4, CO.or, K2));

    // cheminée de marbre + miroir doré
    var cx = 110;
    b.push(R(cx + 8, mb - 140, 84, 76, '#c9a040', K));
    b.push(R(cx + 14, mb - 134, 72, 64, c.lin([[0, '#d9e2e2'], [1, '#93a8a8']]), K2));
    b.push(PG([cx + 24, mb - 134, cx + 40, mb - 134, cx + 22, mb - 70, cx + 14, mb - 70, cx + 14, mb - 100], '#ffffff', op(0.35)));
    b.push(P('M' + (cx + 34) + ',' + (mb - 140) + 'q16,-14 32,0z', '#c9a040', K));
    b.push(R(cx - 6, mb - 64, 112, 6, '#ece5d8', K));
    b.push(R(cx, mb - 58, 18, 58, '#e4dccd', K));
    b.push(R(cx + 82, mb - 58, 18, 58, '#e4dccd', K));
    b.push(R(cx + 18, mb - 58, 64, 12, '#e4dccd', K));
    b.push(R(cx + 18, mb - 46, 64, 46, '#1c1410', K));
    b.push(P('M' + (cx + 3) + ',' + (mb - 40) + 'q6,4 2,10t8,14M' + (cx + 90) + ',' + (mb - 50) + 'q-4,8 4,16', 'none', ST('#b8b0a2', 0.6)));
    b.push(R(cx + 26, mb - 8, 48, 4, '#3a3a3a'));
    b.push(P('M' + (cx + 28) + ',' + (mb - 9) + 'l20,-5l20,3', 'none', ST('#6b4226', 4)));
    // pendule et bougeoirs
    b.push(P('M' + (cx + 40) + ',' + (mb - 64) + 'v-14q10,-12 20,0v14z', '#c9a040', K));
    b.push(C(cx + 50, mb - 74, 5, '#f4ecd8', K2));
    b.push(L(cx + 50, mb - 74, cx + 50, mb - 77.5, INK, 0.6)); b.push(L(cx + 50, mb - 74, cx + 52.5, mb - 74, INK, 0.6));
    [cx + 8, cx + 92].forEach(function (bx) {
      b.push(P('M' + (bx - 4) + ',' + (mb - 64) + 'h8l-2,-3h-1.5v-12h-1v12h-1.5z', '#c9a040', K2));
      b.push(R(bx - 1.3, mb - 86, 2.6, 8, '#f4ecd8', K2));
      if (nuit) { l.push(C(bx, mb - 88, 6, c.halo('#ffd37a', 0.8))); l.push(E(bx, mb - 88.5, 1.1, 2.2, '#fff2b0')); c.lampe(bx, mb - 85, 30, 26, 0.8); }
    });
    if (nuit) {
      l.push(P('M' + (cx + 32) + ',' + (mb - 6) + 'q3,-14 8,-18q-1,8 4,10q2,-12 9,-18q-1,10 5,14q3,-8 6,-8q-2,10 2,20z', '#ff9a3a', op(0.95)));
      l.push(P('M' + (cx + 40) + ',' + (mb - 6) + 'q2,-8 6,-10q0,6 4,6q2,-6 5,-8q0,8 3,12z', '#ffe27a'));
      l.push(C(cx + 50, mb - 20, 50, c.halo('#ff9a3a', 0.35)));
      c.lampe(cx + 50, mb - 10, 120, 60);
    }

    // lustre en cristal
    var lx = 256;
    b.push(L(lx, 13, lx, 30, '#c9a040', 1.2));
    b.push(E(lx, 34, 7, 4, '#c9a040', K2));
    b.push(P('M' + (lx - 22) + ',36q22,14 44,0M' + (lx - 14) + ',33q14,10 28,0', 'none', ST('#c9a040', 1.4)));
    [-22, -12, 0, 12, 22].forEach(function (dx) {
      b.push(R(lx + dx - 1, 30 + Math.abs(dx) * 0.2, 2, 5, '#f4ecd8'));
      b.push(L(lx + dx, 40 + Math.abs(dx) * 0.1, lx + dx, 46, '#cfe3e6', 0.6));
      b.push(C(lx + dx, 47, 1.2, '#e6f2f2', K2));
      if (nuit) { l.push(C(lx + dx, 29 + Math.abs(dx) * 0.2, 5, c.halo('#ffe39a', 0.8))); }
    });
    if (nuit) c.lampe(lx, 40, 90, 60, 0.8);

    // fauteuil bergère + guéridon (téléphone blanc, lampe à franges)
    var fa = decor ? { x: 20, y: H - 18 } : { x: 18, y: mb + 12 };
    b.push(G(
      P('M4,-26Q0,-64 30,-66Q60,-64 56,-26Z', '#c9a040', K) +
      P('M9,-28Q6,-58 30,-60Q54,-58 51,-28Z', '#d6909a', K2) +
      P('M30,-60v31', 'none', ST('#b9707c', 0.8)) +
      R(2, -30, 56, 12, '#d6909a', K) +
      P('M0,-30q-4,-14 6,-16v18zM60,-30q4,-14 -6,-16v18z', '#c9a040', K2) +
      R(2, -18, 56, 5, '#c9a040', K2) +
      P('M6,-13q-2,8 -5,13M54,-13q2,8 5,13', 'none', ST('#a07c2a', 2.4)), tr(fa.x, fa.y)));
    var gx = decor ? 302 : 90, gy = decor ? mb + 8 : mb + 6;
    b.push(E(gx, gy - 30, 13, 3, '#6b4226', K));
    b.push(P('M' + gx + ',' + (gy - 28) + 'v20M' + gx + ',' + (gy - 8) + 'l-7,8M' + gx + ',' + (gy - 8) + 'l7,8', 'none', ST('#4a2d1c', 2)));
    b.push(P('M' + (gx - 10) + ',' + (gy - 33) + 'q0,-7 5,-8h8q5,1 5,8z', '#f4efe4', K2));
    b.push(P('M' + (gx - 11) + ',' + (gy - 41) + 'q1,-4 5,-4h9q4,0 5,4l-2,1h-15z', '#f4efe4', K2));
    b.push(L(gx - 1, gy - 52, gx - 1, gy - 42, CO.or, 1.2));
    b.push(PG([gx - 9, gy - 52, gx + 7, gy - 52, gx + 4, gy - 64, gx - 6, gy - 64], '#e8a0a8', K2));
    b.push(L(gx - 9, gy - 50.5, gx + 7, gy - 50.5, '#c9a040', 2, 'stroke-dasharray="0.6 0.8"'));
    if (nuit) {
      l.push(PG([gx - 9, gy - 52, gx + 7, gy - 52, gx + 4, gy - 64, gx - 6, gy - 64], '#ffc9a0', op(0.9)));
      l.push(C(gx - 1, gy - 56, 26, c.halo('#ffc98a', 0.45)));
      c.lampe(gx - 1, gy - 40, 70, 60);
    }

    // berceau à voilage
    var bx0 = decor ? 214 : 222, by = mb + 10;
    b.push(P('M' + (bx0 + 36) + ',' + (by - 104) + 'q-8,0 -8,6h16q0,-6 -8,-6z', '#c9a040', K2));
    b.push(P('M' + (bx0 + 30) + ',' + (by - 98) + 'Q' + (bx0 - 2) + ',' + (by - 70) + ' ' + (bx0 + 2) + ',' + (by - 30) + 'L' + (bx0 + 14) + ',' + (by - 34) +
      'Q' + (bx0 + 18) + ',' + (by - 70) + ' ' + (bx0 + 34) + ',' + (by - 98) + 'Z', '#f6f0e4', op(0.85) + ' ' + K2));
    b.push(P('M' + (bx0 + 42) + ',' + (by - 98) + 'Q' + (bx0 + 74) + ',' + (by - 70) + ' ' + (bx0 + 70) + ',' + (by - 30) + 'L' + (bx0 + 58) + ',' + (by - 34) +
      'Q' + (bx0 + 54) + ',' + (by - 70) + ' ' + (bx0 + 38) + ',' + (by - 98) + 'Z', '#f6f0e4', op(0.85) + ' ' + K2));
    b.push(P('M' + bx0 + ',' + (by - 36) + 'q36,-8 72,0q-2,20 -16,24h-40q-14,-4 -16,-24z', '#e8d2a0', K));
    for (i = 0; i < 9; i++) b.push(L(bx0 + 6 + i * 7.5, by - 34, bx0 + 10 + i * 6.5, by - 14, '#c4a670', 0.8));
    b.push(P('M' + bx0 + ',' + (by - 36) + 'q36,-8 72,0', 'none', ST('#f6f0e4', 3)));
    b.push(P('M' + (bx0 + 14) + ',' + (by - 40) + 'q22,-6 44,0v4h-44z', '#9ec1dc', K2));
    b.push(P('M' + (bx0 + 30) + ',' + (by - 40) + 'q-6,-6 0,-6q6,0 0,6zM' + (bx0 + 42) + ',' + (by - 40) + 'q6,-6 0,-6q-6,0 0,6z', '#6f9ec4', K2));
    b.push(P('M' + (bx0 + 12) + ',' + (by - 12) + 'l-4,12M' + (bx0 + 60) + ',' + (by - 12) + 'l4,12', 'none', ST('#8b5a2b', 2.4)));

    if (decor) {
      // commode, plante, cheval à bascule, pouf, porte-parapluies
      b.push(R(14, mb - 58, 82, 52, '#8b5a2b', K));
      b.push(R(10, mb - 62, 90, 5, '#a8743d', K));
      for (i = 0; i < 3; i++) {
        b.push(R(18, mb - 54 + i * 16, 74, 13, '#9a6633', K2));
        b.push(C(40, mb - 47.5 + i * 16, 1.6, CO.or)); b.push(C(70, mb - 47.5 + i * 16, 1.6, CO.or));
      }
      b.push(P('M20,' + (mb - 6) + 'l-2,8M90,' + (mb - 6) + 'l2,8', 'none', ST('#6b4226', 2.4)));
      b.push(G(P('M-6,0q-4,-12 6,-18q10,6 6,18z', '#2c4565', K2) +
        P('M0,-18q-10,-10 -8,-20M0,-18q4,-12 12,-16M0,-18q-2,-14 2,-22', 'none', ST(CO.vert2, 1.2)) +
        C(-8, -38, 3, '#e8a0a8', K2) + C(12, -34, 3, '#e8a0a8', K2) + C(2, -40, 3, '#e8a0a8', K2), tr(78, mb - 62)));
      b.push(R(22, mb - 74, 16, 12, '#c9a040', K2));
      b.push(R(24, mb - 72, 12, 8, '#e8dcc0'));
      // plante verte
      b.push(P('M384,' + (mb + 30) + 'l-4,-22h24l-4,22z', '#b0603f', K));
      for (i = 0; i < 7; i++) {
        var a = -Math.PI / 2 + (i - 3) * 0.35;
        b.push(P('M392,' + (mb + 8) + 'q' + n(Math.cos(a) * 20) + ',' + n(Math.sin(a) * 40) + ' ' + n(Math.cos(a) * 36) + ',' + n(Math.sin(a) * 50 + 10),
          'none', ST(i % 2 ? CO.vert : CO.vert2, 4)));
      }
      // cheval à bascule
      b.push(G(P('M-30,0q30,10 60,0', 'none', ST('#8b5a2b', 3)) +
        P('M-20,-4l4,-14M20,-4l-4,-14M-14,-4l2,-14M14,-4l-2,-14', 'none', ST('#6b4226', 2.2)) +
        P('M-20,-18q0,-8 8,-8h20l6,-10q6,-4 10,0l2,8q-2,4 -8,3l-4,7q2,6 -4,8h-30q-4,0 -4,-8z', '#f1e6cc', K) +
        P('M14,-36q-6,6 -10,16', 'none', ST('#8c271f', 3)) + C(17, -32, 1, INK) + R(-10, -26, 16, 4, '#b8352a', K2), tr(318, H - 22)));
      // pouf
      b.push(E(196, H - 28, 22, 6, '#8c6a9c', K));
      b.push(R(174, H - 28, 44, 14, '#7a5a8a', K));
      b.push(E(196, H - 14, 22, 5, '#6a4a7a', K2));
      b.push(L(196, H - 34, 196, H - 22, '#5a3a6a', 0.8));
      // porte-parapluies
      b.push(R(374, mb - 20, 16, 30, '#3f5f86', K));
      b.push(P('M378,' + (mb - 20) + 'l-4,-26q4,-4 8,0zM386,' + (mb - 20) + 'l2,-30', 'none', ST(INK, 1.4)));
    }
    if (!nuit) {
      l.push(PG([fx, fy, fx + fw, fy, fx - 60, H, fx - 170, H], '#fff3cf', op(0.12)));
    }
  }
  S.appartement_duroc = function (c) { sceneAppart(c, 220, false); };

  /* ---------- Club de jazz ---------- */
  function mimiPied(calque, x, sol, s) {
    var g = P('M-7,-62q-6,30 -10,56q8,6 34,0q-6,-26 -10,-56z', '#1f6b5a', K) +
      P('M-7,-62h14l2,-6h-18z', '#1f6b5a', K2) +
      R(-9, -76, 18, 10, '#ecbc93', K2) +
      E(0, -84, 6, 7, '#ecbc93', K2) +
      P('M-7,-84q-1,-12 8,-11q9,1 6,14q-3,-8 -8,-8q-2,6 -6,5z', '#f3e1a6', K2) +
      P('M-9,-74q-6,10 -2,16M9,-74q8,8 6,18', 'none', ST('#ecbc93', 2.6)) +
      P('M-12,-70q12,6 24,0', 'none', ST('#ff8fc0', 3.2)) +
      E(2, -80, 1.4, 1, '#b8352a');
    var paillettes = '';
    for (var i = 0; i < 18; i++) paillettes += C(-9 + (i * 7.3) % 18, -58 + (i * 11.7) % 52, 0.6, '#d8fff0');
    calque.push(G(g + paillettes, tr(x, sol, s)));
  }

  S.bar_jazz = function (c) {
    var b = c.b, l = c.l, nuit = c.nuit, i, j;
    b.push(R(0, 0, 400, 170, '#7a2834'));
    for (i = 0; i < 400; i += 40) {
      b.push(R(i + 17, 14, 6, 150, '#5e1c26'));
      b.push(L(i + 20, 14, i + 20, 164, '#c9a040', 0.6));
    }
    b.push(R(0, 0, 400, 14, '#2a1418'));
    b.push(P('M0,14h400', 'none', ST('#c9a040', 1)));
    // sol en damier
    b.push(R(0, 164, 400, 56, c.motif(14, 14, R(0, 0, 14, 14, '#d8c8a8') + R(0, 0, 7, 7, '#5a3a30') + R(7, 7, 7, 7, '#5a3a30'))));
    b.push(R(0, 164, 400, 2, INK, op(0.6)));
    // scène + rideau
    var rid = '#8c1f2c';
    b.push(R(0, 14, 176, 136, rid));
    for (i = 0; i < 12; i++) b.push(R(4 + i * 14.6, 14, 6, 136, '#6a1520', op(0.8)));
    var sw = 'M0,14';
    for (i = 0; i < 4; i++) sw += 'q22,22 44,0';
    b.push(P(sw + 'z', '#a32a38', K));
    b.push(R(0, 150, 178, 14, '#7a4a2a', K));
    b.push(R(0, 150, 178, 3, '#9a6a40'));
    // piano à queue
    b.push(G(P('M0,-38h52q14,0 18,-6q4,-6 -4,-10q-12,-4 -30,-4h-36z', '#141014', K) +
      P('M0,-58l60,-34l3,4l-50,34z', '#1e181e', K) +
      R(-4, -40, 10, 4, '#f4ecd8', K2) + R(-4, -38, 10, 2, '#141014') +
      P('M6,-38v38M44,-38v38M60,-40v38', 'none', ST('#141014', 3)) +
      R(-26, -18, 18, 4, '#141014') + P('M-24,-14v14M-10,-14v14', 'none', ST('#141014', 2)), tr(24, 150)));
    // contrebasse
    b.push(G(P('M0,0q-12,-2 -11,-14q1,-8 6,-11q-4,-6 0,-12q4,-6 5,-10h0q1,4 5,10q4,6 0,12q5,3 6,11q1,12 -11,14z', '#9a5a26', K) +
      R(-1.2, -80, 2.4, 44, '#1c1410') + P('M-1,-80q-3,-2 -1,-5q3,-1 3,2', 'none', ST('#1c1410', 1.6)) +
      P('M-4,-20q-1,-3 0,-6M4,-20q1,-3 0,-6', 'none', ST(INK, 0.6)) + L(0, -2, 0, -6, INK, 1), tr(116, 148)));
    // micro
    b.push(L(150, 150, 150, 96, '#c9ccd0', 1.4));
    b.push(P('M144,150h12l-6,-3z', '#c9ccd0', K2));
    b.push(E(150, 94, 3, 4.5, '#c9ccd0', K2));
    b.push(L(147.5, 93, 152.5, 93, INK, 0.5)); b.push(L(147.5, 95.5, 152.5, 95.5, INK, 0.5));
    // bar : étagères, miroir, bouteilles, comptoir
    b.push(R(272, 30, 128, 96, '#4a1c20', K));
    b.push(R(280, 38, 112, 82, '#b7c3c8', op(0.35)));
    var cols = ['#3f6a46', '#b8352a', '#e8b04a', '#6a3a8a', '#f1e6cc', '#2c4565', '#a8562a'];
    for (j = 0; j < 2; j++) {
      b.push(R(276, 70 + j * 32, 120, 3, '#2a1418'));
      for (i = 0; i < 10; i++) {
        var bx = 282 + i * 11, bh = 14 + ((i * 7 + j * 3) % 6), col = cols[(i + j * 3) % cols.length];
        b.push(R(bx, 70 + j * 32 - bh, 7, bh, col, K2));
        b.push(R(bx + 2.3, 70 + j * 32 - bh - 5, 2.4, 5, col, K2));
        b.push(R(bx + 1, 70 + j * 32 - bh + 4, 5, 4, '#f1e6cc', op(0.8)));
      }
    }
    // barman
    b.push(G(P('M-18,0q0,-22 18,-22q18,0 18,22z', '#f1e6cc', K) + P('M-5,-20l5,4l5,-4l-1,5h-8z', '#1c1410') +
      E(0, -30, 7, 8.5, CO.peau, K2) + P('M-7,-32q0,-9 7,-9q7,0 7,9q-3,-5 -7,-5q-4,0 -7,5z', '#1c1410') +
      P('M-4,-26q4,2 8,0', 'none', ST('#3a2418', 1.4)) + L(-3, -31, -1, -31, INK, 0.8) + L(1, -31, 3, -31, INK, 0.8), tr(340, 130)));
    if (!nuit) b.push(G(E(0, 0, 4, 6, '#d8e8ee', K2) + P('M-6,2q2,6 8,6', 'none', ST('#f1e6cc', 3)), tr(354, 116)));
    b.push(R(270, 126, 130, 6, '#c0c6cc', K));
    b.push(R(276, 132, 124, 34, '#5a3020', K));
    for (i = 0; i < 5; i++) b.push(R(282 + i * 24, 136, 18, 26, 'none', K2));
    b.push(L(272, 160, 400, 160, CO.or, 1.6));
    [292, 330, 368].forEach(function (sx) {
      b.push(L(sx, 146, sx, 176, '#c0c6cc', 1.6));
      b.push(E(sx, 176, 7, 1.8, '#c0c6cc', K2));
      b.push(E(sx, 145, 9, 3, '#b8352a', K));
    });
    // enseigne néon
    var jazz = T(336, 24, 'Jazz', 18, '@', 'text-anchor="middle" font-style="italic" font-weight="bold"', FTT);
    b.push(R(298, 6, 76, 0.8, INK));
    if (nuit) {
      l.push(C(336, 18, 46, c.halo('#ff3d8a', 0.45)));
      l.push(jazz.replace('@', 'none').replace('<text', '<text stroke="#ff4f9a" stroke-width="3.2" opacity="0.55"'));
      l.push(jazz.replace('@', '#fff0f6'));
      c.lampe(336, 30, 80, 40, 0.7);
    } else {
      b.push(jazz.replace('@', 'none').replace('<text', '<text stroke="#d99aa8" stroke-width="1.4"'));
    }
    // tables
    function table(tx, ty, retournees) {
      b.push(E(tx, ty - 20, 16, 3.5, '#3a2420', K));
      b.push(L(tx, ty - 18, tx, ty, '#2a1a1a', 2.4));
      b.push(E(tx, ty, 8, 1.8, '#2a1a1a'));
      if (retournees) {
        b.push(G(R(-9, -3, 18, 3, '#8b5a2b', K2) + P('M-8,-3v-14M8,-3v-14M-8,-10h16', 'none', ST('#6b4226', 1.6)), tr(tx - 5, ty - 24)));
        b.push(G(R(-9, -3, 18, 3, '#8b5a2b', K2) + P('M-8,-3v-14M8,-3v-14', 'none', ST('#6b4226', 1.6)), tr(tx + 7, ty - 23)));
      } else {
        b.push(R(tx - 2, ty - 30, 4, 8, '#3f6a46', K2));
        b.push(R(tx - 1, ty - 34, 2, 4, '#f4ecd8'));
        if (nuit) { l.push(C(tx, ty - 35, 9, c.halo('#ffc96a', 0.85))); l.push(E(tx, ty - 35.5, 0.9, 1.8, '#fff2b0')); c.lampe(tx, ty - 25, 28, 18, 0.9); }
      }
    }
    table(202, 182, !nuit);
    table(244, 192, !nuit);
    table(214, 214, !nuit);
    if (nuit) {
      mimiPied(b, 150, 150, 0.95);
      c.cone(150, 0, 16, 152, 70, 0.95);
      c.lampe(150, 120, 46, 60);
      l.push(PG([142, 0, 158, 0, 185, 152, 115, 152], c.lin([[0, '#fff2d0', 0.35], [1, '#fff2d0', 0.08]])));
      l.push(E(150, 152, 36, 4, '#fff2d0', op(0.25)));
      // public en ombres chinoises
      var pub = '#08060c';
      [[30, 'h'], [62, 'f'], [96, 'h'], [262, 'f'], [372, 'h']].forEach(function (p, k) {
        var x = p[0], y = 214 + (k % 2) * 4;
        var g = P('M-18,10q0,-20 18,-22q18,2 18,22z', pub) + E(0, -18, 8, 9.5, pub);
        if (p[1] === 'h') g += P('M-13,-24q13,-4 26,0q-13,3 -26,0z', pub) + P('M-7,-25l1,-8q6,-3 12,0l1,8z', pub);
        else g += C(4, -28, 5.5, pub);
        l.push(G(g, tr(x, y)));
      });
      for (i = 0; i < 4; i++) {
        var sy = 40 + i * 26;
        l.push(P('M-10,' + sy + 'q60,-14 120,0t120,0t120,0t120,0', 'none', ST('#d8c8e8', 9) + ' ' + op(0.05)));
      }
      fumee(c, 96 + 6, 196, 40, 0.35);
    } else {
      b.push(R(140, 106, 20, 8, '#1c1410', op(0.85)));
      b.push(T(150, 112, 'RELÂCHE', 4, '#f1e6cc', 'text-anchor="middle" font-weight="bold"'));
      b.push(P('M262,172l-26,-70', 'none', ST('#8b5a2b', 1.6)));
      b.push(P('M258,172l-4,-12h12z', '#c9a040', K2));
      l.push(PG([340, 0, 372, 0, 270, 220, 200, 220], '#fff0c4', op(0.12)));
    }
  };

  /* ---------- Commissariat ---------- */
  function agent(calque, x, sol, s, sil) {
    var bl = '#1f2a44';
    var g = E(0, 0, 14, 2, INK, op(0.3)) + R(-7, -26, 6, 25, '#1a2236', K2) + R(1, -26, 6, 25, '#1a2236', K2) +
      P('M-9,-1h7v-3h-6zM9,-1h-7v-3h6z', CO.noir) +
      P('M-6,-72L-20,-64L-23,-28Q0,-24 23,-28L20,-64L6,-72Z', bl, K) +
      P('M-20,-64Q0,-56 20,-64', 'none', ST('#2c3a5c', 1)) +
      E(0, -78, 5.5, 6.5, CO.peau, K2) + P('M-4,-74q4,-2 8,0q-4,2 -8,0z', '#3a2418') +
      R(-6, -92, 12, 9, bl, K2) + R(-6, -86, 12, 2.5, '#b8352a') + P('M-8,-83h16l-2,-2h-12z', '#111', K2) +
      C(0, -89, 1, CO.or) + C(-14, -46, 2.2, '#f4ecd8', K2);
    calque.push(G(g, tr(x, sol, s)));
  }

  S.commissariat = function (c) {
    var b = c.b, l = c.l, nuit = c.nuit, i;
    ciel(c, 190, { lune: [60, 30, 12], soleil: [60, 36, 16] });
    immeuble(c, -46, 186, 76, 140, { couleur: '#e9cfa2', cheminees: 1 });
    immeuble(c, 346, 186, 80, 150, { couleur: '#e2c296', cheminees: 1 });
    immeuble(c, 30, 186, 316, 166, { couleur: '#ead7b4', etages: 4, cols: 9, rdc: 58, cheminees: 3, lum: 0.45, porte: '#2c4565' });
    var ry = 186 - 58;
    b.push(R(96, ry + 4, 184, 11, '#2c4565', K));
    b.push(T(188, ry + 12.2, 'COMMISSARIAT DE POLICE', 7, '#f4ecd8', 'text-anchor="middle" font-weight="bold" letter-spacing="1"', FTT));
    // fenêtres à barreaux du rez-de-chaussée
    [52, 82, 264, 294].forEach(function (wx) {
      b.push(R(wx, ry + 20, 18, 26, CO.vitre, K2));
      b.push(P('M' + (wx + 4.5) + ',' + (ry + 20) + 'v26M' + (wx + 9) + ',' + (ry + 20) + 'v26M' + (wx + 13.5) + ',' + (ry + 20) + 'v26', 'none', ST(INK, 1)));
      if (nuit && wx > 200) fenetreLum(c, wx, ry + 20, 18, 26);
    });
    // marches
    b.push(R(166, 182, 44, 4, '#cdb894', K2));
    b.push(R(162, 186, 52, 3, '#bfa983', K2));
    // affiches
    b.push(R(118, ry + 22, 22, 28, '#f1e6cc', K2));
    b.push(T(129, ry + 29, 'AVIS', 5, INK, 'text-anchor="middle" font-weight="bold"'));
    for (i = 0; i < 5; i++) b.push(L(121, ry + 33 + i * 3.2, 137, ry + 33 + i * 3.2, '#8a8070', 0.8));
    b.push(R(236, ry + 22, 20, 28, '#f1e6cc', K2));
    b.push(T(246, ry + 28, 'RECHERCHÉ', 2.8, '#b8352a', 'text-anchor="middle" font-weight="bold"'));
    b.push(C(246, ry + 37, 5, '#3a3028'));
    b.push(P('M239,' + (ry + 50) + 'q7,-10 14,0z', '#3a3028'));
    b.push(T(246, ry + 39, '?', 7, '#f1e6cc', 'text-anchor="middle" font-weight="bold"'));
    // drapeaux tricolores croisés
    [[170, -1], [206, 1]].forEach(function (f) {
      var bandes = ['#2c4fa0', '#f4ecd8', '#c8312a'], g = L(0, 0, 0, -40, '#3a3028', 1.4) + C(0, -41, 1.3, CO.or);
      bandes.forEach(function (coul, k) {
        var x = 0.7 + k * 6;
        g += P('M' + x + ',-38q3,-1.5 6,0v14q-3,-1.5 -6,0z', coul, K2);
      });
      b.push(G(g, 'transform="translate(' + f[0] + ' ' + (ry + 2) + ') rotate(' + (f[1] * 40) + ') scale(' + f[1] + ' 1)"'));
    });
    // lanterne bleue POLICE
    b.push(L(188, ry, 188, ry - 6, INK, 1.2));
    b.push(R(178, ry - 18, 20, 12, '#3a6ab0', K));
    b.push(T(188, ry - 10, 'POLICE', 4.2, '#f4ecd8', 'text-anchor="middle" font-weight="bold"'));
    b.push(PG([176, ry - 18, 200, ry - 18, 188, ry - 24], '#1c2436', K2));
    if (nuit) {
      l.push(C(188, ry - 12, 40, c.halo('#5aa0ff', 0.55)));
      l.push(R(178, ry - 18, 20, 12, '#8ec4ff'));
      l.push(T(188, ry - 10, 'POLICE', 4.2, '#123', 'text-anchor="middle" font-weight="bold"'));
      c.lampe(188, ry + 10, 70, 50, 0.7);
    }
    trottoirEtRue(c, 186, 220);
    agent(b, 146, 190, 0.5);
    reverbere(c, 36, 188, 60);
    // Estafette « panier à salade »
    var g = E(50, 0, 50, 3, INK, op(0.35)) +
      P('M2,-6v-22q0,-10 12,-12h76q8,0 8,8v26z', '#1f3555', K) +
      P('M4,-26q1,-10 10,-11h10v13h-20z', '#2b3240', K2) +
      R(28, -36, 14, 10, '#2b3240', K2) + R(46, -36, 14, 10, '#2b3240', K2) + R(64, -36, 14, 10, '#2b3240', K2) +
      R(2, -16, 96, 3, '#f4ecd8') + T(60, -7.5, 'POLICE', 7, '#f4ecd8', 'text-anchor="middle" font-weight="bold" letter-spacing="1"') +
      C(18, -5, 6, '#151515', K2) + C(18, -5, 2.4, '#9aa0a6') + C(82, -5, 6, '#151515', K2) + C(82, -5, 2.4, '#9aa0a6') +
      R(36, -46, 8, 6, '#3a6ab0', K2) + R(1, -10, 6, 3, '#c9ccd0', K2);
    b.push(G(g, tr(256, 212, 1)));
    if (nuit) {
      l.push(C(296, 163, 30, c.halo('#4a8cff', 0.7)));
      l.push(R(292, 166, 8, 6, '#bfe0ff'));
      c.pluie(120, 0.3);
      c.reflet(188, 196, 18, 7, '#6aa8ff', 0.45);
    } else {
      b.push(pigeonSol(124, 190, 0.6, true));
    }
  };

  /* ---------- Quais de Seine ---------- */
  function notreDame(b, x, y, s, coul) {
    var g = R(-30, -46, 16, 46, coul) + R(14, -46, 16, 46, coul) + R(-14, -34, 28, 34, coul) +
      PG([-14, -34, 0, -40, 14, -34], coul) + R(30, -26, 60, 26, coul) + PG([30, -26, 90, -26, 84, -34, 36, -34], coul) +
      L(60, -34, 60, -62, coul, 1.6) + PG([58, -40, 62, -40, 60, -60], coul) +
      P('M90,0l12,-16l4,0l-10,16z', coul) + P('M42,-26l-6,-10M54,-26l-6,-10M70,-26l-6,-10', 'none', ST(coul, 1.4)) +
      C(0, -24, 5, 'none', ST('#000000', 0.6) + ' ' + op(0.25)) +
      R(-28, -54, 2, 8, coul) + R(-17, -54, 2, 8, coul) + R(16, -54, 2, 8, coul) + R(27, -54, 2, 8, coul);
    b.push(G(g, tr(x, y, s)));
  }

  S.quai_seine = function (c) {
    var b = c.b, l = c.l, nuit = c.nuit, i;
    ciel(c, 112, { lune: [330, 28, 13], soleil: [120, 30, 18] });
    lointain(c, 104, '#cfa47c', 41, { haut: 16 });
    notreDame(b, 300, 104, 0.95, '#c49a72');
    b.push(R(0, 100, 400, 8, '#b48f66'));
    // eau
    b.push(R(0, 106, 400, 74, c.lin([[0, '#88a9ac'], [1, '#56787f']])));
    for (i = 0; i < 26; i++) {
      var wx = c.rnd() * 400, wy = 112 + c.rnd() * 60;
      b.push(L(wx, wy, wx + 8 + c.rnd() * 14, wy, '#c6dada', 0.8, op(0.6)));
    }
    // pont de pierre
    var pont = 'M-10,92H210V112';
    var arches = [[30, 26], [96, 28], [162, 26]];
    var dP = 'M-10,90H214V108';
    arches.forEach(function (a, k) {
      dP += 'H' + (a[0] + a[1]) + 'V114A' + a[1] + ',' + (a[1] * 0.8) + ' 0 0 0 ' + (a[0] - a[1]) + ',114V108';
    });
    dP += 'H-10Z';
    b.push(P(dP, '#d4b68c', K));
    b.push(R(-10, 84, 224, 6, '#c4a47a', K));
    for (i = 0; i < 22; i++) b.push(R(-8 + i * 10, 80, 5, 4, '#c4a47a', K2));
    arches.forEach(function (a) {
      b.push(P('M' + (a[0] - a[1]) + ',114A' + a[1] + ',' + (a[1] * 0.8) + ' 0 0 1 ' + (a[0] + a[1]) + ',114', 'none', ST('#a8865e', 2.4)));
      b.push(P('M' + (a[0] - a[1] + 2) + ',150A' + (a[1] - 2) + ',' + (a[1] * 0.6) + ' 0 0 0 ' + (a[0] + a[1] - 2) + ',150', 'none', ST('#3a5458', 2) + ' ' + op(0.3)));
    });
    [62, 128].forEach(function (px) { b.push(PG([px - 6, 108, px + 6, 108, px + 8, 116, px - 8, 116], '#c4a47a', K2)); });
    [20, 80, 140, 200].forEach(function (px) {
      b.push(L(px, 80, px, 66, '#1f2622', 1));
      b.push(R(px - 2, 62, 4, 5, nuit ? '#ffe39a' : '#e9dfc0', K2));
      if (nuit) { l.push(C(px, 64, 10, c.halo('#ffcf72', 0.8))); l.push(L(px, 120, px, 168, '#ffcf72', 1.2, op(0.25) + ' stroke-dasharray="3 2"')); }
    });
    // péniche
    b.push(G(P('M0,0h120l-8,10h-104z', '#1c1410', K) + R(4, -2, 112, 3, '#b8352a') +
      R(70, -14, 34, 12, '#f1e6cc', K2) + R(80, -24, 18, 10, '#3f6a46', K2) +
      R(84, -21, 4, 4, '#3a3846') + R(91, -21, 4, 4, '#3a3846') +
      R(74, -10, 5, 4, '#3a3846') + R(84, -10, 5, 4, '#3a3846') + R(94, -10, 5, 4, '#3a3846') +
      L(10, -16, 60, -12, INK, 0.5) + L(10, -16, 10, -2, INK, 0.8) + L(60, -12, 60, -2, INK, 0.8) +
      R(18, -15, 6, 8, '#f4ecd8') + R(30, -14, 7, 6, '#b8352a') + R(44, -13, 5, 9, '#3f5f86') +
      R(106, -6, 6, 4, '#b0603f') + C(109, -8, 2.4, '#5e7b47'), tr(232, 150)));
    if (nuit) {
      [306, 316, 326].forEach(function (px) { l.push(R(px, 140, 5, 4, '#ffd37a')); l.push(C(px + 2.5, 142, 6, c.halo('#ffd37a', 0.5))); });
      l.push(R(316, 129, 4, 4, '#ffd37a')); l.push(R(323, 129, 4, 4, '#ffd37a'));
      var d = '';
      for (i = 0; i < 12; i++) d += 'M' + n(330 - 10 + c.rnd() * 6 - i * 0.3) + ',' + n(110 + i * 5) + 'h' + n(18 - i);
      l.push(P(d, 'none', ST('#f5edd3', 1.4) + ' ' + op(0.55)));
    } else {
      var d2 = '';
      for (i = 0; i < 10; i++) d2 += 'M' + n(110 + c.rnd() * 6) + ',' + n(110 + i * 6) + 'h' + n(22 - i * 1.5);
      l.push(P(d2, 'none', ST('#fff6dc', 1.4) + ' ' + op(0.5)));
    }
    // parapet + bouquinistes
    b.push(R(0, 172, 400, 48, '#d0b086', K));
    for (i = 0; i < 4; i++) b.push(L(0, 182 + i * 10, 400, 182 + i * 10, '#b08e64', 0.7));
    for (i = 0; i < 30; i++) b.push(L((i * 27 + ((i % 2) * 13)) % 400, 172 + (i % 4) * 10 + 10, (i * 27 + ((i % 2) * 13)) % 400, 182 + (i % 4) * 10, '#b08e64', 0.7));
    b.push(R(0, 168, 400, 6, '#e0c49c', K));
    [[12, 'LIVRES'], [82, 'ESTAMPES']].forEach(function (bq) {
      var x = bq[0];
      b.push(PG([x, 150, x + 60, 150, x + 64, 128, x + 4, 128], '#3f6a46', K));
      b.push(PG([x + 8, 132, x + 56, 132, x + 54, 148, x + 10, 148], '#f1e6cc', op(0.9)));
      b.push(T(x + 32, 141, bq[1], 5, '#8c271f', 'text-anchor="middle" font-weight="bold"', FTT));
      b.push(R(x, 150, 62, 18, '#3f6a46', K));
      var cols = ['#b8352a', '#2c4565', '#e8b04a', '#6b4226', '#f1e6cc', '#5e7b47'];
      for (var k = 0; k < 12; k++) b.push(R(x + 3 + k * 4.8, 144 + (k % 3), 4, 8 - (k % 3), cols[k % cols.length], K2));
      b.push(R(x - 1, 166, 64, 2.4, '#2f5236'));
    });
    reverbere(c, 186, 170, 64, { reflet: false });
    arbre(c, 384, 172, 150, 40, { graine: 77 });
    victor(c, 272, 174, 52);
    b.push(L(255, 172, 290, 172, INK, 0.6));
    if (!nuit) {
      b.push(P('M150,40q4,-3 8,0q4,-3 8,0', 'none', ST('#5a3a2a', 1)));
      b.push(P('M176,52q3,-2 6,0q3,-2 6,0', 'none', ST('#5a3a2a', 0.9)));
    }
  };

  /* ---------- Imprimerie (la façade légale) ---------- */
  function presse(c, x, sol, s) {
    var g = [];
    g.push(E(70, 0, 76, 4, INK, op(0.3)));
    g.push(R(0, -54, 110, 54, '#3d5a48', K));
    g.push(R(4, -50, 102, 8, '#4f705a', K2));
    g.push(R(6, -36, 40, 30, '#34503f', K2));
    g.push(R(60, -36, 40, 30, '#34503f', K2));
    g.push(T(53, -40, 'MARINONI 1928', 4.4, CO.or, 'text-anchor="middle" font-weight="bold" letter-spacing="0.5"'));
    g.push(R(10, -80, 90, 26, '#2f4638', K));
    for (var i = 0; i < 4; i++) {
      g.push(C(22 + i * 22, -68, 8.5, '#1c1410', K2));
      g.push(C(22 + i * 22, -68, 3, '#8a8f94'));
    }
    g.push(PG([-24, -84, 18, -84, 18, -78, -20, -76], '#8b5a2b', K));
    g.push(R(-18, -90, 34, 6, '#f1e6cc', K2));
    g.push(R(-16, -94, 30, 4, '#f4ecd8', K2));
    g.push(PG([96, -60, 136, -66, 138, -60, 96, -54], '#8b5a2b', K));
    g.push(R(104, -68, 30, 4, '#f1e6cc', K2));
    g.push(C(140, -46, 32, 'none', 'stroke="#1c1410" stroke-width="5"'));
    g.push(C(140, -46, 32, 'none', 'stroke="#4f705a" stroke-width="2.2"'));
    for (i = 0; i < 6; i++) {
      var a = i * Math.PI / 3;
      g.push(L(140, -46, 140 + Math.cos(a) * 30, -46 + Math.sin(a) * 30, '#1c1410', 2.4));
    }
    g.push(C(140, -46, 6, '#b8352a', K));
    g.push(L(110, -46, 140, -46, '#1c1410', 4));
    g.push(C(140, -46, 2, CO.or));
    g.push(R(-4, -4, 118, 4, '#1c1410'));
    c.b.push(G(g.join(''), tr(x, sol, s)));
  }

  function sceneImprimerie(c, H, decor) {
    var b = c.b, l = c.l, nuit = c.nuit, i, j, mb = decor ? 212 : 172;
    b.push(R(0, 0, 400, mb, '#dccba8'));
    var br = c.motif(24, 12, R(0, 0, 24, 12, '#d6c39e') + P('M0,6h24M12,0v6M0,6v6M24,6v6', 'none', ST('#c2ad86', 0.8)));
    b.push(R(0, mb - 70, 400, 70, br));
    b.push(R(0, 0, 400, 12, '#3a4440', K));
    for (i = 0; i < 8; i++) b.push(L(i * 54, 0, i * 54 + 20, 12, '#2a3430', 1.4));
    // verrière d'atelier
    var vx = 18, vy = 20, vw = 132, vh = 78;
    b.push(R(vx - 4, vy - 4, vw + 8, vh + 8, '#3a4440', K));
    b.push(R(vx, vy, vw, vh, nuit ? '#9aa6d8' : '#f6e2b0'));
    b.push(R(vx, vy + vh * 0.55, vw, vh * 0.45, '#cfae84'));
    for (i = 0; i < 5; i++) b.push(R(vx + 6 + i * 26, vy + vh * 0.62, 10, 12, '#6a5444'));
    for (i = 1; i < 6; i++) b.push(L(vx + i * vw / 6, vy, vx + i * vw / 6, vy + vh, '#3a4440', 1.6));
    for (i = 1; i < 4; i++) b.push(L(vx, vy + i * vh / 4, vx + vw, vy + i * vh / 4, '#3a4440', 1.6));
    b.push(R(vx + vw / 6 * 2, vy + vh / 4, vw / 6, vh / 4, '#9aa6b0', op(0.6)));
    // affiches au mur
    b.push(R(164, 24, 36, 50, '#f1e6cc', K2));
    b.push(R(166, 26, 32, 12, '#b8352a'));
    b.push(T(182, 34.5, 'GRAND BAL', 4.4, '#f1e6cc', 'text-anchor="middle" font-weight="bold"', FTT));
    b.push(P('M176,70l3,-14q3,-6 6,0l3,14z', '#2c4565'));
    b.push(C(182, 50, 3.4, '#2c4565'));
    b.push(T(182, 46, '14 JUILLET', 3.4, INK, 'text-anchor="middle"'));
    b.push(R(208, 30, 50, 20, '#2c4565', K2));
    b.push(T(233, 38, 'IMPRIMERIE', 5, '#f1e6cc', 'text-anchor="middle" font-weight="bold"', FTT));
    b.push(T(233, 45.5, 'TYPO · AFFICHES', 3.6, CO.or, 'text-anchor="middle"'));
    // fil à sécher avec feuilles
    b.push(P('M150,18Q270,34 400,16', 'none', ST('#5a4a3a', 0.7)));
    for (i = 0; i < 7; i++) {
      var sx = 270 + i * 18, sy = 18 + Math.sin((i + 1) / 8 * Math.PI) * 13;
      b.push(R(sx, sy, 14, 18, '#f4ecd8', K2));
      b.push(R(sx + 2, sy + 3, 10, 4, i % 2 ? '#b8352a' : INK));
      b.push(L(sx + 2, sy + 10, sx + 12, sy + 10, '#8a8070', 0.8));
      b.push(L(sx + 2, sy + 13, sx + 10, sy + 13, '#8a8070', 0.8));
      b.push(R(sx + 6, sy - 2, 2, 4, '#c9a040'));
    }
    // casses (meuble à caractères)
    var kx = 12, ky = mb;
    b.push(R(kx, ky - 64, 70, 64, '#8b5a2b', K));
    b.push(PG([kx - 2, ky - 64, kx + 72, ky - 64, kx + 68, ky - 84, kx + 2, ky - 84], '#a8743d', K));
    for (i = 0; i < 9; i++) for (j = 0; j < 3; j++) b.push(R(kx + 5 + i * 7, ky - 82 + j * 6, 5.5, 4.5, '#5a3a1c', op(0.9)));
    for (i = 0; i < 6; i++) {
      b.push(R(kx + 4, ky - 60 + i * 9.5, 62, 8, '#9a6633', K2));
      b.push(R(kx + 30, ky - 57 + i * 9.5, 10, 2, CO.cuivre));
    }
    // marbre (table de composition)
    b.push(R(88, mb - 34, 60, 6, '#cfd2cc', K));
    b.push(R(92, mb - 28, 52, 28, '#6b4226', K));
    b.push(R(100, mb - 40, 30, 6, '#7a7f84', K2));
    for (i = 0; i < 8; i++) b.push(L(102 + i * 3.4, mb - 39, 102 + i * 3.4, mb - 35, '#3a3f44', 1));
    presse(c, decor ? 186 : 176, mb + 2, decor ? 1.1 : 1);
    // rames de papier + bobine
    for (i = 0; i < 6; i++) b.push(R(352 + (i % 2) * 2, mb - 8 - i * 8, 40, 8, i % 2 ? '#f1e6cc' : '#e9dcc0', K2));
    b.push(R(350, mb - 50, 10, 3, '#b8352a'));
    // lampes émaillées
    var lampes = [[210, 46], [330, 52]];
    lampes.forEach(function (lp) {
      b.push(L(lp[0], 12, lp[0], lp[1] - 8, '#1c1410', 0.8));
      b.push(P('M' + (lp[0] - 12) + ',' + lp[1] + 'q12,-14 24,0z', '#3f6a46', K));
      b.push(E(lp[0], lp[1], 12, 1.6, '#f1e6cc', K2));
      if (nuit) {
        l.push(E(lp[0], lp[1] + 1, 5, 2.4, '#fff6cc'));
        l.push(C(lp[0], lp[1] + 2, 26, c.halo('#ffe2a0', 0.55)));
        c.cone(lp[0], lp[1], 22, mb + 4, 130, 0.95);
        l.push(PG([lp[0] - 11, lp[1] + 1, lp[0] + 11, lp[1] + 1, lp[0] + 65, mb + 2, lp[0] - 65, mb + 2], c.lin([[0, '#ffe8b0', 0.22], [1, '#ffe8b0', 0.03]])));
      }
    });
    // sol en béton taché d'encre
    b.push(R(0, mb, 400, H - mb, '#8a8172'));
    b.push(R(0, mb, 400, 2, INK, op(0.6)));
    [[60, mb + 20, 12], [250, mb + 30, 18], [320, mb + 14, 8], [140, mb + 38, 10]].forEach(function (t) {
      if (t[1] < H - 4) b.push(E(t[0], t[1], t[2], t[2] * 0.3, '#2a2420', op(0.55)));
    });
    if (decor) {
      // tabouret, corbeille de papiers froissés, établi, pots d'encre, balai, caisse
      b.push(E(110, H - 40, 12, 3, '#8b5a2b', K));
      b.push(P('M102,' + (H - 38) + 'l-4,24M118,' + (H - 38) + 'l4,24M106,' + (H - 38) + 'l-1,24M114,' + (H - 38) + 'l1,24', 'none', ST('#6b4226', 2)));
      b.push(PG([20, H - 46, 50, H - 46, 46, H - 14, 24, H - 14], '#b9a27a', K));
      for (i = 0; i < 5; i++) b.push(L(24 + i * 6, H - 46, 26 + i * 5, H - 14, '#8a7656', 0.8));
      [[28, H - 50], [38, H - 52], [44, H - 48]].forEach(function (p) { b.push(C(p[0], p[1], 5, '#f4ecd8', K2)); });
      b.push(R(250, H - 62, 120, 6, '#8b5a2b', K));
      b.push(R(256, H - 56, 6, 46, '#6b4226', K2));
      b.push(R(358, H - 56, 6, 46, '#6b4226', K2));
      b.push(R(262, H - 30, 96, 4, '#6b4226', K2));
      [[268, '#1c1410'], [284, '#b8352a'], [300, '#2c4565']].forEach(function (p) {
        b.push(R(p[0], H - 74, 12, 12, '#9aa0a6', K2));
        b.push(R(p[0], H - 70, 12, 5, p[1]));
      });
      b.push(G(C(0, 0, 4, '#1c1410', K2) + R(-8, -4, 16, 8, '#1c1410') + P('M0,0l10,-10l12,0', 'none', ST('#8b5a2b', 2)), tr(334, H - 68)));
      b.push(G(R(-14, -12, 28, 12, '#a8743d', K) + T(0, -3.5, 'PAPIER', 4.5, INK, 'text-anchor="middle" font-weight="bold"', FM), tr(300, H - 26)));
      b.push(P('M388,' + (H - 10) + 'l-14,-90', 'none', ST('#8b5a2b', 1.8)));
      b.push(P('M384,' + (H - 10) + 'h10l-4,-14h-4z', '#c9a040', K2));
      b.push(G(P('M-6,0h12v-36h-12z', '#f1e6cc', K2) + P('M-6,-36q6,-6 12,0', 'none', ST('#b8352a', 1.6)), tr(240, H - 14)));
      b.push(E(170, H - 20, 24, 10, '#c9c4b4', K));
      b.push(E(170, H - 20, 7, 3, '#8a8172', K2));
    }
    if (!nuit) {
      l.push(PG([vx, vy + vh, vx + vw, vy + vh, 290, H, 80, H], '#fff3cf', op(0.13)));
    }
  }
  S.imprimerie = function (c) { sceneImprimerie(c, 220, false); };

  /* ---------- Cave de l'imprimerie (la fabrique de faux billets) ---------- */
  function billet(x, y, rot, coul) {
    return G(R(-8, 0, 16, 9, coul || '#d9c89a', K2) + E(-3.5, 4.5, 2.6, 3, '#9a8a6a', op(0.8)) +
      T(4, 6.5, '100', 4, '#6a3a5a', 'text-anchor="middle" font-weight="bold"') + R(-1, -2, 2, 3.5, '#c9a040'),
      'transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + n(rot) + ')"');
  }

  function sceneCave(c, H, decor) {
    var b = c.b, l = c.l, i, j, mb = decor ? 222 : 176, r = c.rnd;
    b.push(R(0, 0, 400, mb, '#9a8a70'));
    for (i = 0; i < 70; i++) {
      var px = r() * 400, py = r() * mb;
      b.push(E(px, py, 6 + r() * 8, 3.5 + r() * 4, ['#a8987c', '#8e7e64', '#b0a084'][i % 3], K2 + ' ' + op(0.8)));
    }
    // voûtes
    [[110, 86], [300, 86]].forEach(function (v) {
      var x = v[0], w = v[1];
      b.push(P('M' + (x - w) + ',' + mb + 'V' + (mb - 90) + 'A' + w + ',' + (w * 0.8) + ' 0 0 1 ' + (x + w) + ',' + (mb - 90) + 'V' + mb + 'Z', '#4a3c2e', K));
      for (var k = 0; k <= 12; k++) {
        var a = Math.PI + (k / 12) * Math.PI;
        b.push(L(x + Math.cos(a) * w, mb - 90 + Math.sin(a) * w * 0.8, x + Math.cos(a) * (w + 9), mb - 90 + Math.sin(a) * (w + 9) * 0.8, '#6b4a34', 2));
      }
      b.push(P('M' + (x - w - 9) + ',' + (mb - 90) + 'A' + (w + 9) + ',' + ((w + 9) * 0.8) + ' 0 0 1 ' + (x + w + 9) + ',' + (mb - 90), 'none', K));
      b.push(P('M' + (x - w + 6) + ',' + (mb - 96) + 'l10,8l-4,-10M' + (x - w + 6) + ',' + (mb - 96) + 'l14,2', 'none', ST('#d8d0c0', 0.4) + ' ' + op(0.7)));
    });
    // soupirail
    b.push(R(176, 6, 48, 20, c.nuit ? '#2a3050' : '#f6e2b0', K));
    for (i = 1; i < 5; i++) b.push(L(176 + i * 9.6, 6, 176 + i * 9.6, 26, '#1c1410', 1.6));
    // escalier
    b.push(PG([0, 30, 18, 30, 92, mb, 0, mb], '#5a4634'));
    for (i = 0; i < 10; i++) {
      var ex = 10 + i * 8.2, ey = 38 + i * (mb - 40) / 10;
      b.push(R(0, ey, ex + 10, 3.6, '#8b5a2b', K2));
    }
    b.push(L(18, 30, 92, mb, '#4a2d1c', 3));
    // sol
    b.push(R(0, mb, 400, H - mb, '#5a4a3a'));
    b.push(R(0, mb, 400, 2, INK, op(0.6)));
    for (i = 0; i < 6; i++) b.push(L(0, mb + 8 + i * 9, 400, mb + 8 + i * 9, '#4a3a2c', 0.8));
    // presse à bras clandestine
    b.push(G(R(-34, -72, 8, 72, '#5a3a22', K) + R(26, -72, 8, 72, '#5a3a22', K) + R(-38, -80, 76, 10, '#6b4226', K) +
      R(-3, -96, 6, 26, '#3a3f44', K2) + P('M-3,-92h-30', 'none', ST('#3a3f44', 3)) + C(-34, -92, 3.5, '#1c1410') +
      R(-24, -60, 48, 8, '#3a3f44', K2) + R(-30, -34, 60, 6, '#6b4226', K) + R(-24, -38, 48, 4, '#f1e6cc', K2) +
      R(-30, -6, 60, 6, '#4a2d1c', K), tr(200, mb)));
    // pile de billets sur la presse
    b.push(G(R(-12, -6, 24, 6, '#d9c89a', K2) + R(-11, -9, 22, 3, '#d9c89a', K2), tr(240, mb - 28)));
    // ampoule
    b.push(L(200, 0, 200, 40, '#1c1410', 0.8));
    b.push(R(198, 38, 4, 4, '#6a6a6a'));
    b.push(C(200, 46, 4.5, '#f4ecd8', K2));
    l.push(C(200, 46, 4.5, '#fff6cc'));
    l.push(C(200, 46, 42, c.halo('#ffd98a', 0.5)));
    c.lampe(200, 90, 210, 140);
    // fils à billets
    [[58, 40, 360, 34, 18], [70, 64, 340, 62, 14]].forEach(function (f, k) {
      var x1 = f[0], y1 = f[1], x2 = f[2], y2 = f[3], sag = f[4];
      b.push(P('M' + x1 + ',' + y1 + 'Q' + ((x1 + x2) / 2) + ',' + (y1 + sag * 2) + ' ' + x2 + ',' + y2, 'none', ST('#3a3028', 0.7)));
      for (var q = 0; q < 12; q++) {
        var t = (q + 0.7) / 13, xx = x1 + (x2 - x1) * t;
        var yy = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (y1 + sag * 2) + t * t * y2;
        if (Math.abs(xx - 200) < 10) continue;
        b.push(billet(xx, yy, (q % 3 - 1) * 4, k ? '#cfe0c0' : '#e2cf9c'));
      }
    });
    // tonneaux
    [[340, mb, 1], [376, mb, 1], [358, mb - 30, 1]].forEach(function (t) {
      b.push(G(E(0, -15, 17, 15, '#7a4a2a', K) + E(0, -15, 11, 15, 'none', ST('#3a3028', 1.6)) +
        E(-4, -15, 5, 10, '#9a6633', op(0.6)) + C(-11, -15, 1.4, '#1c1410'), tr(t[0], t[1])));
    });
    // caisses
    [[110, mb, 'VIN'], [136, mb, 'ENCRE'], [122, mb - 22, 'FRAGILE']].forEach(function (cs) {
      b.push(G(R(-13, -22, 26, 22, '#a8743d', K) + L(-13, -11, 13, -11, '#7a5228', 0.8) + L(-13, -22, 13, 0, '#7a5228', 0.8) +
        T(0, -13, cs[2], 4, '#3a2418', 'text-anchor="middle" font-weight="bold"', FM), tr(cs[0], cs[1])));
    });
    // rat
    b.push(G(E(0, -4, 7, 4, '#3a3230') + C(7, -6, 3.2, '#3a3230') + C(6, -9, 1.6, '#5a4a48') + C(9, -6.5, 0.7, '#ff4f4f') +
      P('M-7,-3q-10,2 -12,-4', 'none', ST('#3a3230', 0.9)), tr(66, mb + 10)));
    if (decor) {
      // étagère à bouteilles et pots d'encre, malle, tas de charbon, chaise
      b.push(R(232, mb - 120, 80, 4, '#6b4226', K2));
      b.push(R(232, mb - 90, 80, 4, '#6b4226', K2));
      for (i = 0; i < 9; i++) {
        b.push(R(236 + i * 8.5, mb - 134, 5, 14, ['#2f4630', '#4a2d1c', '#3f5f86'][i % 3], K2));
        b.push(R(237.5 + i * 8.5, mb - 138, 2, 4, '#2f4630'));
      }
      for (i = 0; i < 6; i++) b.push(R(238 + i * 12, mb - 100, 9, 10, i % 2 ? '#1c1410' : '#2c4565', K2));
      b.push(G(R(-28, -26, 56, 26, '#6b4226', K) + P('M-28,-26q28,-14 56,0', '#7a4a2a', K) + R(-30, -18, 60, 3, '#3a3028') +
        R(-3, -22, 6, 7, CO.or, K2), tr(70, H - 18)));
      b.push(P('M150,' + (H - 10) + 'q20,-34 44,-30q20,6 30,30z', '#1c1a1e', K));
      for (i = 0; i < 12; i++) b.push(C(160 + r() * 56, H - 16 - r() * 18, 2 + r() * 2, '#2e2c34'));
      b.push(G(R(-14, -32, 28, 4, '#8b5a2b', K) + P('M-12,-28v28M12,-28v28', 'none', ST('#6b4226', 2.4)) + R(-12, -66, 4, 34, '#6b4226', K2) +
        R(8, -66, 4, 34, '#6b4226', K2) + R(-12, -66, 24, 5, '#8b5a2b', K2) +
        P('M-14,-62q14,-6 28,0l2,28h-32z', '#4a4a5a', K), tr(330, H - 16)));
      b.push(P('M272,' + (H - 8) + 'l-8,-80', 'none', ST('#8b5a2b', 1.8)));
      b.push(P('M266,' + (H - 8) + 'h12l-6,-14h-2z', '#c9a040', K2));
    }
    if (c.nuit) {
      c.lampe(200, 16, 30, 14, 0.4);
    } else {
      c.cone(200, 26, 44, mb, 120, 0.7);
      l.push(PG([178, 26, 222, 26, 300, mb, 160, mb], c.lin([[0, '#fff3cf', 0.3], [1, '#fff3cf', 0.03]])));
      c.lampe(200, 16, 40, 14, 1);
      c.lampe(20, 30, 40, 30, 0.8);
    }
  }
  S.cave_imprimerie = function (c) { sceneCave(c, 220, false); };

  /* ---------- Les toits de Paris ---------- */
  function tourEiffel(b, x, y, s, coul) {
    var g = P('M-18,0L-3,-60L-1.5,-100L0,-112L1.5,-100L3,-60L18,0L11,0Q0,-18 -11,0Z', coul) + R(-10, -34, 20, 2.6, coul) + R(-5, -62, 10, 2.4, coul);
    b.push(G(g, tr(x, y, s)));
  }

  S.toits = function (c) {
    var b = c.b, l = c.l, nuit = c.nuit, i;
    ciel(c, 170, { lune: [96, 70, 24], soleil: [96, 70, 22] });
    if (nuit) c.ciel.push(R(0, 100, 400, 70, c.lin([[0, '#ff3d6e', 0], [1, '#ff3d6e', 0.22]])));
    tourEiffel(b, 318, 134, 0.62, '#c9a07a');
    sacreCoeur(b, 196, 118, 0.45, '#cfa47c');
    lointain(c, 140, '#c49a70', 61, { haut: 18 });
    lointain(c, 158, '#b48a62', 62, { haut: 14 });
    // souches de cheminée avec le chat
    function souche(x, y, w, h, pots) {
      b.push(R(x, y, w, h, CO.brique, K));
      for (var k = 0; k < h / 6; k++) b.push(L(x, y + k * 6, x + w, y + k * 6, '#94492e', 0.6));
      b.push(R(x - 2, y - 3, w + 4, 4, '#94492e', K2));
      for (k = 0; k < pots; k++) b.push(R(x + 2 + k * (w - 4) / pots, y - 10, (w - 4) / pots - 2, 7, CO.pot, K2));
    }
    b.push(R(0, 168, 400, 52, '#5a4a44'));
    b.push(R(150, 150, 70, 70, '#6e5a50'));
    // toit gauche
    b.push(PG([-4, 176, 150, 150, 190, 220, -4, 220], CO.zinc, K));
    for (i = 0; i < 16; i++) b.push(L(4 + i * 11, 175 - i * 1.6, 8 + i * 13.5, 220, CO.zinc2, 0.8));
    souche(70, 118, 36, 46, 4);
    b.push(L(84, 108, 84, 70, '#1c1410', 0.9));
    b.push(P('M74,76h20M76,82h16M78,88h12', 'none', ST('#1c1410', 0.9)));
    // le chat sur la cheminée
    b.push(G(P('M0,0q-8,-2 -7,-12q1,-6 5,-8l-1,-5l3,2l3,0l2,-2l0,5q4,4 3,10q0,8 -8,10zM6,-2q8,0 10,-6q1,-3 -1,-4', '#0e0c12'), tr(92, 108)));
    // vasistas éclairé
    b.push(PG([36, 182, 58, 178, 62, 196, 40, 200], '#3a3846', K));
    // toit droit, plus proche
    b.push(PG([196, 220, 214, 168, 404, 140, 404, 220], '#8a96a2', K));
    for (i = 0; i < 18; i++) b.push(L(218 + i * 11, 168 - i * 1.5, 206 + i * 12, 220, '#6c7884', 0.8));
    b.push(L(214, 168, 404, 140, '#4f5a66', 2.2));
    souche(330, 98, 40, 48, 5);
    b.push(L(352, 88, 352, 40, '#1c1410', 0.9));
    b.push(P('M340,48h24M342,56h20M344,64h16', 'none', ST('#1c1410', 0.9)));
    b.push(PG([262, 186, 290, 180, 294, 202, 266, 208], '#3a3846', K));
    // gouttière
    b.push(L(-4, 176, 150, 150, '#5f6a77', 2.4));
    victor(c, 252, 162, 50);
    if (nuit) {
      [[36, 182, 58, 178, 62, 196, 40, 200], [262, 186, 290, 180, 294, 202, 266, 208]].forEach(function (p) {
        l.push(PG(p, c.vitreLum()));
        l.push(C((p[0] + p[4]) / 2, (p[1] + p[5]) / 2, 30, c.halo('#ffc36a', 0.35)));
      });
      c.lampe(252, 130, 40, 40, 0.5);
      fumee(c, 80, 106, 40, 0.3);
      fumee(c, 362, 86, 40, 0.3);
    } else {
      fumee(c, 80, 106, 40, 0.55);
      fumee(c, 362, 86, 40, 0.55);
      b.push(pigeonSol(300, 150, 0.7));
      b.push(pigeonSol(316, 148, 0.7, true));
    }
  };

  /* ---------- En planque dans la voiture ---------- */
  S.voiture = function (c) {
    var b = c.b, l = c.l, nuit = c.nuit, i;
    ciel(c, 140, { lune: [300, 44, 10], soleil: [300, 44, 14], nuages: false });
    lointain(c, 110, '#cfa47c', 90, { haut: 18 });
    immeuble(c, 10, 128, 120, 96, { couleur: '#e6caa0', etages: 3, boutique: { nom: 'HÔTEL DU NORD', fond: '#2c4565', store: ['#2c4565', '#e9dcc0'], taille: 5 }, cheminees: 1 });
    immeuble(c, 130, 128, 110, 104, { couleur: '#ecd2a8', etages: 3, cheminees: 1, lum: 0.5 });
    immeuble(c, 240, 128, 150, 92, { couleur: '#e2c296', etages: 3, boutique: { nom: 'BAR LE TOTO', fond: '#8c271f', store: ['#b8352a', '#f1e6cc'], taille: 5 }, cheminees: 2 });
    b.push(R(0, 128, 400, 40, pavés(c)));
    reverbere(c, 220, 132, 50);
    // la silhouette suspecte devant une porte
    b.push(passant('homme', 190, 130, 30, '#2a1a12'));
    // habitacle
    var pare = 'M44,26Q200,18 356,26Q380,80 392,132Q200,124 8,132Q20,80 44,26Z';
    var dehors = c.l.splice(0, c.l.length);
    if (dehors.length) c.l.push(G(dehors.join(''), c.clip(P(pare, '#000'))));
    b.push(P('M0,0H400V220H0Z' + pare, '#3a2e2a', 'fill-rule="evenodd"'));
    b.push(P(pare, 'none', 'stroke="#1c1410" stroke-width="5"'));
    b.push(P('M0,0H400V16Q200,8 0,16Z', '#4a3c34'));
    // rétroviseur avec le regard de Victor
    b.push(L(200, 14, 200, 24, '#1c1410', 2));
    b.push(R(164, 22, 72, 16, '#1c1410', 'rx="6"'));
    b.push(R(168, 25, 64, 10, '#cfa97b', 'rx="4"'));
    b.push(R(168, 25, 64, 4, '#5a3d2b', 'rx="2"'));
    b.push(P('M182,32q4,-3 8,0M208,32q4,-3 8,0', 'none', ST(INK, 1.4)));
    b.push(C(186, 32, 1.1, INK)); b.push(C(212, 32, 1.1, INK));
    b.push(P('M180,29l10,1M206,30l10,-1', 'none', ST('#3a2418', 1.2)));
    // désodorisant sapin
    b.push(L(212, 38, 212, 46, '#c9a040', 0.6));
    b.push(PG([212, 46, 205, 62, 219, 62], '#3f8a4a', K2));
    // tableau de bord
    b.push(P('M0,140Q200,122 400,140V220H0Z', '#4a3a34', K));
    b.push(P('M0,140Q200,122 400,140V146Q200,130 0,146Z', '#5e4a42'));
    b.push(P('M0,140Q200,122 400,140', 'none', ST('#1c1410', 2)));
    // essuie-glaces
    b.push(P('M60,128l90,-8M250,124l90,4', 'none', ST('#1c1410', 2)));
    // compteurs
    [[94, 162], [130, 160]].forEach(function (g) {
      b.push(C(g[0], g[1], 13, '#1c1410', K));
      b.push(C(g[0], g[1], 10, nuit ? '#24382c' : '#efe6d0'));
      for (var k = 0; k < 7; k++) {
        var a = Math.PI * 0.8 + k * Math.PI * 1.4 / 6;
        b.push(L(g[0] + Math.cos(a) * 7, g[1] + Math.sin(a) * 7, g[0] + Math.cos(a) * 9, g[1] + Math.sin(a) * 9, INK, 0.7));
      }
      b.push(L(g[0], g[1], g[0] - 5, g[1] - 5, '#b8352a', 1));
      if (nuit) l.push(C(g[0], g[1], 12, c.halo('#7affb0', 0.25)));
    });
    // volant monobranche de la DS
    b.push(E(112, 222, 82, 50, 'none', 'stroke="#1c1410" stroke-width="9"'));
    b.push(E(112, 222, 82, 50, 'none', 'stroke="#5a4a42" stroke-width="2"'));
    b.push(P('M112,214L64,184', 'none', 'stroke="#1c1410" stroke-width="8" stroke-linecap="round"'));
    b.push(E(112, 216, 14, 8, '#2a2220', K));
    // autoradio
    b.push(R(178, 150, 46, 16, '#1c1410', K));
    b.push(R(184, 154, 30, 6, nuit ? '#ff9a3a' : '#c9a040'));
    b.push(C(181, 158, 2, '#9aa0a6')); b.push(C(219, 158, 2, '#9aa0a6'));
    // thermos, sac de croissants, jumelles, carnet
    b.push(R(250, 112, 12, 26, '#b8352a', K));
    b.push(R(249, 108, 14, 6, '#e9dcc0', K2));
    b.push(P('M274,138l2,-22l26,-4l4,24z', '#e2c290', K));
    b.push(P('M278,118l24,-3', 'none', ST('#a8834e', 0.8)));
    b.push(T(290, 130, 'PAIN', 4, '#8c271f', 'text-anchor="middle" font-weight="bold" transform="rotate(-6 290 130)"'));
    b.push(P('M282,116q10,-12 18,-2', '#d39a4a', K2));
    b.push(G(R(-14, -8, 12, 10, '#1c1410', K2) + R(2, -8, 12, 10, '#1c1410', K2) + R(-3, -6, 6, 4, '#3a3f44') +
      C(-8, 2, 4, '#3a5070', K2) + C(8, 2, 4, '#3a5070', K2), tr(336, 132)));
    b.push(G(R(0, 0, 26, 18, '#f1e6cc', K2) + R(0, 0, 3, 18, '#b8352a') + L(6, 6, 22, 6, '#8a8070', 0.6) + L(6, 10, 20, 10, '#8a8070', 0.6),
      'transform="translate(360 150) rotate(-8)"'));
    if (nuit) {
      // gouttes de pluie sur le pare-brise et lumières floues
      var clipP = c.clip(P(pare, '#000'));
      var g = '';
      for (i = 0; i < 9; i++) {
        var bx = 40 + c.rnd() * 320, by = 30 + c.rnd() * 90;
        g += C(bx, by, 4 + c.rnd() * 7, ['#ffc36a', '#ff5a8a', '#ffd98a'][i % 3], op(0.22));
      }
      for (i = 0; i < 70; i++) {
        var gx = 30 + c.rnd() * 340, gy = 28 + c.rnd() * 100, gr = 0.8 + c.rnd() * 1.8;
        g += C(gx, gy, gr, '#c8d4ff', op(0.35)) + C(gx - gr * 0.3, gy - gr * 0.3, gr * 0.35, '#ffffff', op(0.7));
        if (c.rnd() < 0.2) g += L(gx, gy, gx - 0.5, gy + 8 + c.rnd() * 10, '#c8d4ff', 0.8, op(0.3));
      }
      l.push(G(g, clipP));
      c.lampe(200, 220, 140, 50, 0.5);
    } else {
      var clipJ = c.clip(P(pare, '#000'));
      l.push(G(PG([120, 20, 170, 20, 90, 140, 40, 140], '#ffffff', op(0.14)) + PG([180, 20, 196, 20, 116, 140, 100, 140], '#ffffff', op(0.1)), clipJ));
    }
  };

  /* ---------- Cabine téléphonique ---------- */
  function colonneMorris(c, x, sol, h) {
    var b = c.b, g = [], w = 26;
    g.push(R(-w / 2, -h, w, h, '#2f5236', K));
    g.push(R(-w / 2 + 1, -h + 14, w - 2, h - 30, '#f1e6cc', K2));
    var aff = [['#b8352a', 'CINÉMA'], ['#2c4565', 'THÉÂTRE'], ['#e8b04a', 'MUSIC-HALL']];
    aff.forEach(function (a, k) {
      var y = -h + 16 + k * (h - 34) / 3;
      g.push(R(-w / 2 + 2, y, w - 4, (h - 34) / 3 - 2, a[0], K2));
      g.push(T(0, y + 8, a[1], 3.6, '#f4ecd8', 'text-anchor="middle" font-weight="bold"'));
      g.push(L(-w / 2 + 5, y + 12, w / 2 - 5, y + 12, '#f4ecd8', 0.6, op(0.7)));
    });
    g.push(P('M' + (-w / 2 - 3) + ',' + (-h) + 'q' + (w / 2 + 3) + ',-22 ' + (w + 6) + ',0z', '#2f5236', K));
    g.push(R(-w / 2 - 3, -h - 1, w + 6, 3, '#3f6a46', K2));
    g.push(C(0, -h - 13, 2.4, '#2f5236', K2));
    g.push(L(0, -h - 15, 0, -h - 20, '#2f5236', 1.4));
    g.push(R(-w / 2 - 2, -16, w + 4, 16, '#2f5236', K));
    g.push(P('M' + (w / 2 - 6) + ',' + (-h + 14) + 'V-16', 'none', ST('#1c2a20', 2) + ' ' + op(0.5)));
    b.push(G(g.join(''), tr(x, sol)));
  }

  S.cabine_telephone = function (c) {
    var b = c.b, l = c.l, nuit = c.nuit, i;
    ciel(c, 190, { lune: [330, 26, 11], soleil: [330, 30, 15] });
    immeuble(c, -10, 186, 140, 162, { couleur: '#e6caa0', cheminees: 2 });
    immeuble(c, 130, 186, 140, 150, { couleur: '#ead2a6', boutique: { nom: 'PRESSE · JOURNAUX', fond: '#2c4565', store: ['#e8b04a', '#2c4565'], taille: 5.2 }, cheminees: 1 });
    immeuble(c, 270, 186, 140, 158, { couleur: '#e2c296', cheminees: 2 });
    trottoirEtRue(c, 186, 220);
    colonneMorris(c, 322, 190, 84);
    reverbere(c, 62, 190, 70);
    // la cabine
    var x = 140, y = 70, w = 54, h = 120;
    b.push(E(x + w / 2, y + h + 1, w / 2 + 8, 3, INK, op(0.35)));
    b.push(R(x, y, w, h, '#9aa3ab', K));
    b.push(R(x + 4, y + 16, w - 8, h - 22, '#3e4650', K2));
    // intérieur : appareil, combiné, annuaire
    b.push(R(x + 14, y + 34, 22, 30, '#6a7480', K));
    b.push(C(x + 25, y + 52, 6, '#c9ccd0', K2));
    b.push(C(x + 25, y + 52, 2, '#3e4650'));
    b.push(R(x + 30, y + 38, 4, 6, '#1c1410'));
    b.push(P('M' + (x + 12) + ',' + (y + 36) + 'q-3,8 0,16l4,-1q-2,-7 0,-14z', '#1c1410', K2));
    b.push(P('M' + (x + 13) + ',' + (y + 52) + 'q-2,10 6,14t6,10', 'none', ST('#1c1410', 0.9)));
    b.push(R(x + 10, y + 72, 32, 4, '#6a7480', K2));
    b.push(PG([x + 12, y + 72, x + 26, y + 70, x + 40, y + 72, x + 26, y + 74], '#e8d690', K2));
    b.push(T(x + 25, y + 44, 'PTT', 3.2, '#f4ecd8', 'text-anchor="middle" font-weight="bold"'));
    // vitrage et montants
    b.push(R(x + 4, y + 16, w - 8, h - 22, '#cfe0e6', op(nuit ? 0.12 : 0.28)));
    for (i = 1; i < 4; i++) b.push(L(x + 4, y + 16 + i * (h - 22) / 4, x + w - 4, y + 16 + i * (h - 22) / 4, '#9aa3ab', 1.6));
    b.push(L(x + w / 2 + 12, y + 16, x + w / 2 + 12, y + h - 6, '#9aa3ab', 2));
    b.push(R(x + w - 10, y + 70, 3, 14, '#c9ccd0', K2));
    if (!nuit) b.push(PG([x + 8, y + h - 8, x + 24, y + 18, x + 32, y + 18, x + 16, y + h - 8], '#ffffff', op(0.25)));
    // toit + bandeau TÉLÉPHONE
    b.push(R(x - 3, y - 4, w + 6, 6, '#6a7480', K));
    b.push(R(x + 2, y + 2, w - 4, 12, '#2c4565', K2));
    b.push(T(x + w / 2, y + 10.6, 'TÉLÉPHONE', 6.4, '#f4ecd8', 'text-anchor="middle" font-weight="bold" letter-spacing="0.4"', FTT));
    if (nuit) {
      l.push(R(x + 4, y + 16, w - 8, h - 22, '#e8fff0', op(0.22)));
      l.push(C(x + w / 2, y + h / 2, 70, c.halo('#d8fff0', 0.35)));
      l.push(R(x + 2, y + 2, w - 4, 12, '#5a8ae0', op(0.5)));
      l.push(T(x + w / 2, y + 10.6, 'TÉLÉPHONE', 6.4, '#ffffff', 'text-anchor="middle" font-weight="bold" letter-spacing="0.4"', FTT));
      c.lampe(x + w / 2, y + h * 0.55, 60, 90);
      c.reflet(x + w / 2, 197, 40, 9, '#c8ffe8', 0.4);
      c.pluie(130, 0.32);
    } else {
      b.push(pigeonSol(244, 190, 0.7, true));
    }
  };

  /* ------------------------------------------------------------------
     DÉCORS DE FOUILLE (400 × 300)
     ------------------------------------------------------------------ */
  var D = {
    parc: function (c) { sceneParc(c, 300, true); },
    appartement_duroc: function (c) { sceneAppart(c, 300, true); },
    imprimerie: function (c) { sceneImprimerie(c, 300, true); },
    cave_imprimerie: function (c) { sceneCave(c, 300, true); }
  };

  /* ------------------------------------------------------------------
     PORTRAITS (100 × 100) — bustes ligne claire sur fond tramé
     ------------------------------------------------------------------ */
  function fondPortrait(u, c1, c2) {
    var defs = '<radialGradient id="' + u + 'bg" cx="0.5" cy="0.38" r="0.75">' + stopS([0, c1]) + stopS([1, c2]) + '</radialGradient>' +
      '<pattern id="' + u + 'tr" patternUnits="userSpaceOnUse" width="4" height="4">' + C(2, 2, 0.75, '#000', op(0.12)) + '</pattern>';
    var corps = R(0, 0, 100, 100, 'url(#' + u + 'bg)') + R(0, 0, 100, 100, 'url(#' + u + 'tr)');
    return [defs, corps];
  }
  function cadre() { return R(0.5, 0.5, 99, 99, 'none', 'stroke="' + INK + '" stroke-width="1"'); }
  var KP = 'stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"';
  function trait(d, c, w) { return P(d, 'none', ST(c || INK, w || 1.3)); }

  var NOMS = {
    victor: 'Victor Bastille', ginette: 'Ginette', duroc: 'Madame Duroc', firmin: 'Firmin', raymond: 'Raymond la Rotative',
    lulu: 'Lulu', commissaire: 'Le commissaire', mimi: 'Mimi', le_baron: 'Le Baron', pigeon: 'Le pigeon'
  };

  var PORTRAITS = {
    victor: function (u) {
      var f = fondPortrait(u, '#f3c46a', '#b06a1c'), g = f[1];
      g += P('M4,100Q6,80 30,75L50,90L70,75Q94,80 96,100Z', CO.beige, KP);
      g += P('M40,77L50,95L60,77Z', '#f4ecd8', K2);
      g += P('M47.5,80H52.5L54,95L50,99L46,95Z', '#8c271f', K2);
      g += P('M30,75L45,100H35L22,79Z', '#c19a5a', KP) + P('M70,75L55,100H65L78,79Z', '#ad8650', KP);
      g += P('M30,75L24,60L38,68Z', '#c19a5a', KP) + P('M70,75L76,60L62,68Z', '#ad8650', KP);
      g += R(43, 62, 14, 15, CO.peau2, K2);
      g += E(32.5, 50, 3, 5, CO.peau, K2) + E(67.5, 50, 3, 5, CO.peau, K2);
      g += P('M33,40Q32,62 42,70Q50,75 58,70Q68,62 67,40Z', CO.peau, KP);
      for (var i = 0; i < 16; i++) g += C(38 + (i * 37 % 24), 64 + (i * 13 % 9), 0.45, '#8a5a3a', op(0.45));
      g += P('M33,40H67V47Q50,43.5 33,47Z', INK, op(0.28));
      g += E(42, 51.5, 3.8, 2, '#fff', K2) + C(43, 51.7, 1.5, INK) + E(58, 51.5, 3.8, 2, '#fff', K2) + C(59, 51.7, 1.5, INK);
      g += trait('M37.6,50.6Q42,48 46.4,50.4', INK, 1.5) + trait('M53.6,50.4Q58,48.2 62.4,50.6', INK, 1.5);
      g += trait('M36.5,45Q41.5,41.5 47,44.5', '#4a2c1a', 2) + trait('M53,46.2Q58,45.2 63.5,46', '#4a2c1a', 2);
      g += trait('M50.5,50Q48.5,58 46.5,60.5Q50,62.4 53,60.5', INK, 1.1);
      g += P('M39.5,64.5Q45,59.5 50,62Q55,59.5 60.5,64.5Q56,66.5 50,64.8Q44,66.5 39.5,64.5Z', '#4a2c1a', K2);
      g += trait('M45,68.4Q50,69.6 55.5,67.4', INK, 1.1);
      g += L(55, 67.6, 67, 63, '#ecd7a2', 1.6) + L(66, 63.3, 68, 62.6, '#c9a46a', 1.6);
      g += G(P('M30,38L32,17Q41,9 50,14Q59,9 68,17L70,38Z', '#6b4a35', KP) + trait('M41,13.5Q50,20 59,13.5', '#4a2d1c', 1.2) +
        R(30.6, 29.5, 38.8, 6.5, '#24160e') + P('M12,40Q50,25 88,40Q90,45 81,44.5Q50,35 19,44.5Q10,45 12,40Z', '#5a3d2b', KP),
        'transform="rotate(-7 50 32)"');
      return [f[0], g + cadre()];
    },

    ginette: function (u) {
      var f = fondPortrait(u, '#f6b6c6', '#c0566f'), g = f[1];
      g += P('M10,100Q12,80 32,76L50,84L68,76Q88,80 90,100Z', '#8cc9b0', KP);
      g += E(43, 79, 8, 4, '#fdf8ee', K2) + E(57, 79, 8, 4, '#fdf8ee', K2);
      for (var i = 0; i < 9; i++) g += C(40 + i * 2.5, 82.5 + Math.sin(i / 8 * Math.PI) * 3, 1.1, '#fffaf0', K2);
      g += R(44, 64, 12, 14, CO.peau2, K2);
      g += C(50, 15, 12, '#c85a2a', KP) + trait('M44,12Q50,6 56,13Q52,20 47,16', '#9a3e1a', 1);
      g += L(33, 6, 68, 22, '#e8b04a', 2.6) + L(66, 21, 70, 23, '#ff8fb0', 2.6) + P('M33,6l-3,-1.4l1.4,2.8z', '#3a2418');
      g += P('M30,52Q26,26 50,24Q74,26 70,52Q67,36 50,35Q35,36 30,52Z', '#c85a2a', KP);
      g += P('M34,42Q33,64 43,71Q50,75 57,71Q67,64 66,42Q50,31 34,42Z', CO.peau, KP);
      g += P('M34,44Q40,30 52,33Q44,34 40,42Z', '#c85a2a', K2) + P('M66,44Q62,32 50,33Q58,36 60,42Z', '#c85a2a', K2);
      g += C(33, 57, 2.6, 'none', ST(CO.or, 1.2)) + C(67, 57, 2.6, 'none', ST(CO.or, 1.2));
      g += E(39, 60, 3.6, 2, '#f08a9a', op(0.5)) + E(61, 60, 3.6, 2, '#f08a9a', op(0.5));
      g += E(42, 50, 3.4, 2.2, '#fff') + C(44, 50.2, 1.4, INK) + E(58, 50, 3.4, 2.2, '#fff') + C(60, 50.2, 1.4, INK);
      g += trait('M38.5,48.6Q42,46.6 45.5,48.6M54.5,48.6Q58,46.6 61.5,48.6', INK, 1.2);
      var verre = 'M34.5,49Q35.5,44 43.5,45Q48,46 47,50.5Q46,55 40,54.4Q34.5,53.5 34.5,49Z';
      g += P(verre, '#e6fbff', op(0.35)) + P(verre, 'none', ST('#1f9a98', 1.8));
      g += G(P(verre, '#e6fbff', op(0.35)) + P(verre, 'none', ST('#1f9a98', 1.8)), 'transform="matrix(-1 0 0 1 100 0)"');
      g += P('M34.8,48.5L29,42.5L37.5,45.3Z', '#1f9a98', K2) + P('M65.2,48.5L71,42.5L62.5,45.3Z', '#1f9a98', K2);
      g += C(30.5, 43.6, 0.8, '#fff') + C(69.5, 43.6, 0.8, '#fff') + trait('M47,48.5Q50,47 53,48.5', '#1f9a98', 1.4);
      g += trait('M37,42.4Q42,40.4 46,42M54,42Q58,40.4 63,42.4', '#9a3e1a', 1.3);
      g += trait('M50,51Q49,57 48,58.5Q50,59.5 51.5,58.6', INK, 0.9);
      g += P('M44.5,64Q50,61.6 55.5,64Q50,67.4 44.5,64Z', '#d0283a', K2) + C(59, 60.5, 0.8, INK);
      g += C(56, 68, 6.8, '#ff9fc6', K2) + C(53.6, 65.6, 1.8, '#fff', op(0.75));
      return [f[0], g + cadre()];
    },

    duroc: function (u) {
      var f = fondPortrait(u, '#c4b2dc', '#6a5490'), g = f[1];
      var defs = f[0] + '<pattern id="' + u + 'v" patternUnits="userSpaceOnUse" width="3" height="3">' +
        P('M0,0L3,3M3,0L0,3', 'none', ST('#1a1a2a', 0.35)) + '</pattern>';
      g += P('M8,100Q10,82 30,78L50,86L70,78Q90,82 92,100Z', '#4a2a5a', KP);
      var fourrure = 'M10,92';
      for (var i = 0; i < 10; i++) fourrure += 'q4,-' + (6 + (i % 2) * 3) + ' 8,-' + (i < 5 ? 2 : -2);
      g += P('M8,100Q10,80 30,76Q50,90 70,76Q90,80 92,100L82,100Q70,86 50,96Q30,86 18,100Z', '#8a5a3a', KP);
      for (i = 0; i < 12; i++) g += C(14 + i * 6.4, 88 - Math.sin(i / 11 * Math.PI) * 10, 3.2, '#a8743d');
      g += R(44, 64, 12, 14, '#e8c4a8', K2);
      for (i = 0; i < 11; i++) g += C(41 + i * 1.8, 78 + Math.sin(i / 10 * Math.PI) * 4, 1.2, '#fffaf0', K2);
      for (i = 0; i < 13; i++) g += C(39 + i * 1.83, 81 + Math.sin(i / 12 * Math.PI) * 6, 1.2, '#fffaf0', K2);
      g += P('M31,56Q26,36 36,32Q50,26 64,32Q74,36 69,56Q66,46 62,44Q50,40 38,44Q34,46 31,56Z', '#7a3a22', KP);
      g += P('M35,44Q34,65 43,71Q50,75 57,71Q66,65 65,44Q50,36 35,44Z', '#f2d2b8', KP);
      g += E(41.5, 52, 3.4, 2.4, '#fff') + C(41.8, 51.2, 1.5, '#3a2a4a') + E(58.5, 52, 3.4, 2.4, '#fff') + C(58.2, 51.2, 1.5, '#3a2a4a');
      g += trait('M38,51Q41.5,49 45,50.6M55,50.6Q58.5,49 62,51', INK, 1.1);
      g += trait('M37.5,45.5Q41,45 45.5,42.6M54.5,42.6Q59,45 62.5,45.5', '#5a2a1a', 1.4);
      g += trait('M50,52Q49.5,58 48.6,59.6Q50.4,60.4 51.6,59.4', INK, 0.9);
      g += P('M45.5,65.5Q50,63.6 54.5,65.5Q50,67.8 45.5,65.5Z', '#b8304a', K2) + trait('M47,64.2Q50,65 53,64.2', '#7a1a2a', 0.6);
      g += P('M59.5,55Q61,59 60,61Q58.6,62.4 58,60.6Q57.8,58.4 59.5,55Z', '#8fd0ff', K2);
      g += E(39, 60, 3.4, 1.8, '#f0a0b0', op(0.45)) + E(61, 60, 3.4, 1.8, '#f0a0b0', op(0.45));
      g += C(33, 58, 1.8, '#fffaf0', K2) + C(67, 58, 1.8, '#fffaf0', K2);
      g += P('M27,40Q28,18 50,17Q72,18 73,40Z', '#2c3e5c', KP) + P('M22,41Q50,34 78,41Q78,44 74,44Q50,38 26,44Q22,44 22,41Z', '#24344e', KP);
      g += C(66, 24, 3.4, '#e8a0b8', K2) + C(70, 27, 3, '#f4c0d0', K2) + C(67, 29, 2.6, '#e8a0b8', K2) + C(67.8, 26.6, 1, CO.or);
      g += P('M24,43L76,43L71,57Q50,60 29,57Z', 'url(#' + u + 'v)') + P('M24,43L29,57Q50,60 71,57L76,43', 'none', ST('#1a1a2a', 0.4));
      g += P('M70,100Q68,90 70,82L78,80Q80,90 80,100Z', '#4a2a5a', KP);
      g += P('M61,64Q68,61 75,67Q72,76 65,75Q60,71 61,64Z', '#fffaf0', KP) + trait('M62,66q2,1 4,0q2,1 4,0q2,1 4,0', '#c4b8a0', 0.6);
      g += E(71, 78, 5.4, 4.4, '#f4efe4', KP) + trait('M67,76.5h7M67.5,79h6', '#c4b8a0', 0.6);
      return [defs, g + cadre()];
    },

    firmin: function (u) {
      var f = fondPortrait(u, '#c6e6f2', '#5a9cc0'), g = f[1];
      var rayons = '';
      for (var i = 0; i < 16; i++) {
        var a1 = i * Math.PI / 8, a2 = a1 + Math.PI / 16;
        rayons += PG([50, 48, 50 + Math.cos(a1) * 90, 48 + Math.sin(a1) * 90, 50 + Math.cos(a2) * 90, 48 + Math.sin(a2) * 90], '#fff6c8', op(0.55));
      }
      g += rayons;
      g += P('M16,100Q18,80 50,78Q82,80 84,100Z', '#7fb0e0', KP);
      g += P('M36,80Q50,96 64,80Q60,78 50,79Q40,78 36,80Z', '#fffaf0', KP);
      g += G(E(0, 0, 4.2, 3.2, '#f6d040', K2) + C(3.6, -3, 2.4, '#f6d040', K2) + P('M5.6,-3l2.4,0.8l-2.4,0.8z', '#f08a2a') + C(4, -3.4, 0.5, INK), tr(49, 87));
      g += C(22, 80, 6, '#f5c9a8', KP) + C(78, 80, 6, '#f5c9a8', KP);
      g += trait('M19,78q3,-2 5,1M75,78q3,-2 5,1', INK, 0.8);
      g += C(50, 48, 26, '#f5c9a8', KP);
      g += E(24.5, 50, 3, 5, '#f5c9a8', KP) + E(75.5, 50, 3, 5, '#f5c9a8', KP) + C(50, 48, 25.3, '#f5c9a8');
      g += trait('M50,23q-7,-6 -1,-11q7,1 3,7', '#b07a40', 1.6);
      g += E(33, 56, 5.5, 3.5, '#ff7a8a', op(0.55)) + E(67, 56, 5.5, 3.5, '#ff7a8a', op(0.55));
      g += trait('M35,41L43,45L35,49M65,41L57,45L65,49', INK, 2);
      g += trait('M34,36Q38,33 44,37M66,36Q62,33 56,37', '#b07a40', 1.6);
      g += P('M37,55Q50,51 63,55Q64,74 50,77Q36,74 37,55Z', '#7a1f2a', KP);
      g += E(50, 71, 8, 4.5, '#ee8090') + P('M48.6,55.4q1.4,4 2.8,0z', '#e87a8a');
      g += P('M38,55.6Q50,52.4 62,55.6v2.2Q50,55 38,57.8Z', '#fffaf0');
      g += trait('M34,47q-10,-6 -18,4M66,47q10,-6 18,4', '#5ab0ff', 2.6);
      g += C(14, 54, 2.2, '#5ab0ff') + C(10, 60, 1.6, '#5ab0ff') + C(86, 54, 2.2, '#5ab0ff') + C(90, 60, 1.6, '#5ab0ff');
      g += G(T(0, 0, 'OUIN !', 12, '#fff', 'font-weight="bold" stroke="' + INK + '" stroke-width="1.1" paint-order="stroke"', FTT), 'transform="translate(6 21) rotate(-10)"');
      return [f[0], g + cadre()];
    },

    raymond: function (u) {
      var f = fondPortrait(u, '#a9b6c2', '#4f5d6c'), g = f[1];
      g += P('M0,100Q2,72 30,68L70,68Q98,72 100,100Z', '#e2a888', KP);
      g += P('M26,100Q28,76 36,70L64,70Q72,76 74,100Z', '#f4efe4', KP);
      g += P('M30,100V84Q50,80 70,84V100Z', '#2c3e5c', KP);
      g += trait('M34,84L30,70M66,84L70,70', '#2c3e5c', 3);
      g += E(40, 92, 4, 2.6, '#0e0c12', op(0.85)) + C(58, 89, 2, '#0e0c12', op(0.8)) + C(62, 95, 1.3, '#0e0c12', op(0.8));
      for (var i = 0; i < 10; i++) g += trait('M' + (8 + i * 2) + ',' + (84 - i) + 'l1,-2', '#7a4a30', 0.6);
      g += R(41, 60, 18, 12, '#d89878', K2);
      g += E(29, 50, 3.4, 5.4, '#e2a888', K2) + E(71, 50, 3.4, 5.4, '#e2a888', K2);
      g += P('M29,40Q28,64 40,72Q50,77 60,72Q72,64 71,40Z', '#e8b090', KP);
      for (i = 0; i < 30; i++) g += C(34 + (i * 41 % 32), 60 + (i * 17 % 12), 0.5, '#5a3a2a', op(0.5));
      g += trait('M35,45Q42,41 49,44Q51,43.4 51,44Q58,41 65,45', '#3a2418', 3);
      g += E(42, 50, 3.6, 2.4, '#fff', K2) + C(44.4, 50.3, 1.5, INK) + E(58, 50, 3.6, 2.4, '#fff', K2) + C(60.4, 50.3, 1.5, INK);
      g += E(50, 57, 5.6, 6, '#e48a7a', K2);
      g += P('M62,56q4,-1 6,3q-2,3 -6,1q-2,-2 0,-4z', '#0e0c12', op(0.75));
      g += trait('M43,66Q50,64 57,67', INK, 1.3);
      g += R(55, 64.6, 9, 2.4, '#f4efe4', 'stroke="' + INK + '" stroke-width="0.5" transform="rotate(10 55 65)"') + C(64.3, 67.4, 1.1, '#ff6a3a');
      g += trait('M65,66q3,-5 0,-9t1,-9', '#d8d8d8', 0.9);
      g += P('M70,40q2,5 0,8q-2,-3 0,-8z', '#8fd0ff', K2);
      g += P('M26,42Q24,22 50,20Q76,22 74,42Z', '#7a7468', KP);
      for (i = 0; i < 24; i++) g += C(30 + (i * 37 % 42), 25 + (i * 13 % 15), 0.6, '#5a5448');
      g += C(50, 20.6, 2, '#5a5448', K2);
      g += P('M24,40Q50,34 78,40Q82,46 74,47Q50,42 28,46Q22,45 24,40Z', '#4a453c', KP);
      g += L(27, 40, 33, 30, '#e8b04a', 1.8);
      return [f[0], g + cadre()];
    },

    lulu: function (u) {
      var f = fondPortrait(u, '#f8de94', '#d49a2a'), g = f[1];
      g += P('M12,100Q14,80 34,76L50,82L66,76Q86,80 88,100Z', '#2c3e5c', KP);
      g += P('M36,77L50,90L64,77Q58,74 50,80Q42,74 36,77Z', '#fffaf0', KP);
      g += trait('M38,82L34,100M62,82L66,100', '#fffaf0', 3);
      g += R(44, 64, 12, 14, CO.peau2, K2);
      g += P('M26,52Q14,58 12,74Q18,72 22,64Q20,74 26,78Q28,64 30,56Z', '#f0cc6a', KP);
      g += P('M74,52Q86,58 88,74Q82,72 78,64Q80,74 74,78Q72,64 70,56Z', '#f0cc6a', KP);
      g += P('M24,50l6,-4l1,8zM24,50l-6,-4l1,8z', '#d83a3a', K2) + P('M76,50l-6,-4l-1,8zM76,50l6,-4l-1,8z', '#d83a3a', K2);
      g += P('M30,52Q28,26 50,25Q72,26 70,52Q68,38 50,37Q32,38 30,52Z', '#f0cc6a', KP);
      g += P('M33,45Q33,66 43,72Q50,76 57,72Q67,66 67,45Q50,38 33,45Z', '#f7cfae', KP);
      g += P('M33,46Q34,32 50,31Q66,32 67,46L62,42L58,46L54,41L50,46L46,41L42,46L38,42Z', '#f0cc6a', KP);
      g += E(42, 53, 4.4, 4.8, '#fff', K2) + C(42.6, 54, 2.6, '#3f6a96') + C(42.6, 54, 1.2, INK) + C(43.6, 52.6, 0.9, '#fff');
      g += E(58, 53, 4.4, 4.8, '#fff', K2) + C(57.4, 54, 2.6, '#3f6a96') + C(57.4, 54, 1.2, INK) + C(58.4, 52.6, 0.9, '#fff');
      g += trait('M37.6,49.6l-1.8,-1.4M46.4,49.6l1.4,-1.8M53.6,49.6l-1.4,-1.8M62.4,49.6l1.8,-1.4', INK, 0.9);
      g += trait('M38,46.2Q42,44.4 46,46.6M54,46.6Q58,44.4 62,46.2', '#c8962a', 1.2);
      g += E(37, 61, 4, 2.4, '#ff8a8a', op(0.5)) + E(63, 61, 4, 2.4, '#ff8a8a', op(0.5));
      for (var i = 0; i < 7; i++) g += C(35 + (i % 4) * 2.6, 59 + Math.floor(i / 4) * 2, 0.55, '#b0602a') + C(59 + (i % 4) * 2.6, 59 + Math.floor(i / 4) * 2, 0.55, '#b0602a');
      g += trait('M50,57q-1,3 0.4,3.6', INK, 0.9);
      g += E(50, 66.4, 2.6, 3, '#9a2a3a', K2);
      g += P('M66,40q2,-4 4,0q-2,4 -4,0z', '#8fd0ff', K2);
      return [f[0], g + cadre()];
    },

    commissaire: function (u) {
      var f = fondPortrait(u, '#a9b890', '#4f6040'), g = f[1];
      g += P('M2,100Q4,76 28,72L50,84L72,72Q96,76 98,100Z', '#6b6a60', KP);
      g += P('M38,74L50,92L62,74Z', '#f4efe4', K2);
      g += P('M47,78H53L55,92L50,97L45,92Z', '#7a1f2a', K2) + R(46, 76, 8, 4, '#7a1f2a', K2);
      g += P('M28,72L44,100H34L20,76Z', '#5a5950', KP) + P('M72,72L56,100H66L80,76Z', '#5a5950', KP);
      g += R(40, 62, 20, 14, '#d89878', K2);
      g += E(26.5, 50, 4, 6.5, '#e8b090', KP) + E(73.5, 50, 4, 6.5, '#e8b090', KP);
      g += P('M27,46Q24,18 50,16Q76,18 73,46Q74,64 62,72Q50,78 38,72Q26,64 27,46Z', '#ecb898', KP);
      g += P('M26,46q-2,-10 4,-14q-4,8 2,12zM74,46q2,-10 -4,-14q4,8 -2,12z', '#d8d8d8', K2);
      g += trait('M38,26q12,-3 24,0M40,30q10,-2 20,0', '#b07a5a', 0.9);
      g += P('M62,20l3,-5l1,5l5,-2l-4,4l5,2l-6,0z', '#d8283a');
      g += P('M33,41Q40,37 48,43L47,45Q40,42 34,44Z', '#d8d8d8', KP) + P('M67,41Q60,37 52,43L53,45Q60,42 66,44Z', '#d8d8d8', KP);
      g += E(41.5, 48.5, 2.8, 1.8, '#fff', K2) + C(42.3, 48.6, 1.3, INK) + E(58.5, 48.5, 2.8, 1.8, '#fff', K2) + C(57.7, 48.6, 1.3, INK);
      g += E(50, 55, 6.5, 6, '#e48a7a', KP);
      g += P('M31,62Q38,53 50,58Q62,53 69,62Q67,72 60,69Q55,65 50,66.5Q45,65 40,69Q33,72 31,62Z', '#d8d8d8', KP);
      g += trait('M38,62l-2,5M42,62l-1,5M58,62l1,5M62,62l2,5M46,61.5l-0.5,4M54,61.5l0.5,4', '#9a9a9a', 0.7);
      g += trait('M45,71Q50,69 55,71', INK, 1);
      g += trait('M56,69.5L68,75', '#4a2d1c', 2.2) + P('M66,70h8v8q-4,2 -8,0z', '#6b4226', KP) + E(70, 70, 4, 1.2, '#2a1a12');
      g += trait('M70,68q-3,-5 1,-9t0,-9', '#ececec', 1.2) + trait('M73,66q3,-4 0,-8', '#ececec', 0.9);
      return [f[0], g + cadre()];
    },

    mimi: function (u) {
      var f = fondPortrait(u, '#ff8aa8', '#7a1a3a'), g = f[1];
      g += C(50, 30, 44, 'url(#' + u + 'sp)');
      var defs = f[0] + '<radialGradient id="' + u + 'sp">' + stopS([0, '#fff6dc', 0.6]) + stopS([1, '#fff6dc', 0]) + '</radialGradient>';
      g += P('M12,100Q16,82 36,80L64,80Q84,82 88,100Z', '#f2c4a4', KP);
      g += P('M22,100Q26,88 50,90Q74,88 78,100Z', '#1f6b5a', KP);
      for (var i = 0; i < 22; i++) g += C(26 + (i * 23 % 48), 92 + (i * 7 % 8), 0.7, '#d8fff0');
      g += trait('M38,95l1.4,1.4M60,93l1.2,1.2', '#fff', 0.8);
      for (i = 0; i < 14; i++) g += C(12 + i * 6, 84 + Math.sin(i / 13 * Math.PI) * -6 + (i % 2) * 2, 4.2, i % 2 ? '#ff8fc0' : '#ffa8d0', K2);
      g += R(44, 62, 12, 18, '#f2c4a4', K2);
      g += P('M30,58Q24,28 48,22Q74,22 72,50Q76,64 68,72Q70,56 64,46Q50,40 40,42Q34,50 30,58Z', '#f3e1a6', KP);
      g += P('M35,42Q34,64 43,70Q50,74 57,70Q66,64 65,42Q50,34 35,42Z', '#f2c4a4', KP);
      g += P('M30,58Q22,34 44,24Q62,20 66,34Q58,28 48,32Q38,38 40,50Q38,56 30,58Z', '#f3e1a6', KP);
      g += trait('M36,40Q42,30 52,30', '#d8c080', 1);
      g += P('M53,50Q58,47 63,50Q58,51.6 53,50Z', '#3a2a4a') + trait('M53,50Q58,47.6 63,50', INK, 1.2);
      g += trait('M54,50.5l-1,2M57,51l-0.6,2.2M60,51l0.2,2.2M62.6,50.4l1,1.8', INK, 0.7);
      g += P('M53,48.6Q58,44 63,48', 'none', ST('#5a9ae0', 2) + ' ' + op(0.6));
      g += trait('M53,44.6Q58,42 64,44.4', '#8a6a3a', 1.2);
      g += C(46, 61, 0.9, INK);
      g += E(51, 64.6, 3.4, 3.2, '#c8102e', K2) + E(51, 65, 1.8, 1.8, '#5a0a1a');
      g += trait('M51,54Q50,58 49,59Q50.6,60 52,59', INK, 0.8);
      g += E(60, 58, 3.4, 2, '#ff8aa0', op(0.5));
      g += L(66, 58, 66, 68, CO.or, 0.8) + P('M66,68l-2,4l2,3l2,-3z', '#e8fbff', K2);
      g += G(E(0, 0, 5.4, 7, '#c9ccd0', KP) + trait('M-5,-2h10M-5,1h10M-5,4h10', '#6a6f74', 0.6) + R(-1.5, 7, 3, 14, '#9aa0a6', K2), tr(22, 66) + ' ');
      g += T(78, 26, '♪', 11, '#fff6dc', 'font-weight="bold"') + T(86, 40, '♫', 9, '#fff6dc', op(0.8));
      return [defs, g + cadre()];
    },

    le_baron: function (u) {
      var f = fondPortrait(u, '#7a4a7a', '#241228'), g = f[1];
      g += P('M0,100L6,38Q22,52 34,70L50,82L66,70Q78,52 94,38L100,100Z', '#16121a', KP);
      g += P('M10,100L14,46Q26,58 34,72L40,100Z', '#a3202e', KP) + P('M90,100L86,46Q74,58 66,72L60,100Z', '#a3202e', KP);
      g += P('M34,72L50,100L66,72Q58,70 50,76Q42,70 34,72Z', '#1e1a24', KP);
      g += P('M42,74Q50,72 58,74L56,90Q50,94 44,90Z', '#f4efe4', KP) + trait('M44,80q6,4 12,0', '#c4b8d8', 0.8) + C(50, 84, 1.6, CO.or, K2);
      g += G(R(-6, -4, 12, 7, '#cfe0c0', K2) + T(0, 1.6, '100', 4, '#4a6a3a', 'text-anchor="middle" font-weight="bold"'), 'transform="translate(26 88) rotate(-18)"');
      g += R(44, 62, 12, 14, '#e0c8b0', K2);
      g += E(31, 50, 3, 5.4, '#efd9c0', K2) + E(69, 50, 3, 5.4, '#efd9c0', K2);
      g += P('M33,42Q32,64 42,72Q50,78 58,72Q68,64 67,42Z', '#efd9c0', KP);
      g += P('M31,48Q28,20 50,19Q72,20 69,48Q68,34 60,31L50,40L40,31Q32,34 31,48Z', '#141018', KP);
      g += trait('M42,24Q52,21 60,26', '#4a4a6a', 1);
      g += trait('M36,44Q41,41 46,44', '#141018', 1.6) + trait('M54,42Q58,36 64,41', '#141018', 1.6);
      g += E(42, 49.5, 3.2, 1.7, '#fff', K2) + C(43.4, 49.6, 1.3, INK) + trait('M38.6,48.6Q42,47.2 45.4,48.6', INK, 1.4);
      g += E(58.5, 49.5, 3.4, 2.4, '#fff', K2) + C(59.8, 49.6, 1.4, INK);
      g += C(58.5, 49.5, 6.2, '#cfe8f0', op(0.3)) + C(58.5, 49.5, 6.2, 'none', ST(CO.or, 1.6));
      g += trait('M64,52Q72,62 66,74Q62,82 70,92', CO.or, 0.6) + trait('M55,46q2,-1.6 4,-1.4', '#ffffff', 0.9);
      g += trait('M50,50Q48,57 46.6,59Q50,60.4 52.6,59', INK, 1);
      g += P('M41,63Q46,60 50,61.6Q54,60 59,63Q62,61 62,58Q63,62 59,64.4Q54,62.8 50,63Q46,62.8 41,64.4Q37,62 38,58Q38,61 41,63Z', '#141018');
      g += trait('M44,67Q50,69.6 57,66', INK, 1.1);
      g += P('M47,70L50,79L53,70Q50,71.4 47,70Z', '#141018');
      return [f[0], g + cadre()];
    },

    pigeon: function (u) {
      var f = fondPortrait(u, '#c4ccd0', '#6a7478'), g = f[1];
      var defs = f[0] + '<linearGradient id="' + u + 'ir" x1="0" y1="0" x2="1" y2="1">' + stopS([0, '#5c9c7e']) + stopS([0.5, '#7a8ac0']) + stopS([1, '#8a5c9a']) + '</linearGradient>';
      g += trait('M20,100Q30,86 60,90', '#6a6c78', 0.8);
      g += E(46, 92, 34, 24, '#8d8f9a', KP);
      g += P('M18,86Q30,70 60,80Q50,100 22,100Z', '#7a7d8a', KP);
      g += trait('M28,86Q38,82 50,86M30,92Q40,88 52,92', '#2a2a32', 2.2);
      g += P('M38,74Q34,56 44,48L66,50Q70,64 64,78Q50,82 38,74Z', 'url(#' + u + 'ir)', KP);
      g += C(52, 38, 17, '#80838f', KP);
      g += P('M44,22l-1,-6l3,4l1,-6l2,6l3,-4l-1,6z', '#80838f', K2);
      g += P('M66,36Q76,38 80,42Q74,44 66,43Z', '#2e2a2c', KP) + E(67.5, 36.6, 3, 2, '#e8e6e0', K2);
      g += C(57, 36, 5.2, '#f08a2a', KP) + C(58.6, 36.4, 2, INK) + C(59.2, 35.6, 0.6, '#fff');
      g += P('M51.4,34.6Q57,28 63,33.8L62.6,36Q57,31.6 51.4,36Z', '#6a6d7a', KP);
      g += trait('M50,30Q56,26.6 64,30.6', '#4a4c58', 1.6);
      g += R(73, 41, 12, 2.6, '#f4efe4', 'stroke="' + INK + '" stroke-width="0.5" transform="rotate(14 73 41)"') + C(84.6, 45, 1.3, '#ff6a3a');
      g += trait('M86,43q4,-6 0,-11t2,-10', '#e8e8e8', 0.9);
      g += trait('M42,44l-3,4M44,47l-4,3', '#5a5c68', 0.8);
      return [defs, g + cadre()];
    }
  };

  /* ------------------------------------------------------------------
     ICÔNE : la loupe-œil coiffée du chapeau mou (et la moustache)
     ------------------------------------------------------------------ */
  function motifIcone(u) {
    var g = '';
    // manche de la loupe
    g += P('M62,70L84,92', 'none', 'stroke="#1a0f0a" stroke-width="13" stroke-linecap="round"');
    g += P('M62,70L84,92', 'none', 'stroke="#7a4a2a" stroke-width="9" stroke-linecap="round"');
    g += P('M66,74L82,90', 'none', 'stroke="#a8743d" stroke-width="2.4" stroke-linecap="round"');
    g += P('M59,67L66,74', 'none', 'stroke="#e8b04a" stroke-width="10"');
    // verre
    g += C(46, 54, 25, 'url(#' + u + 'vr)');
    // œil
    g += P('M27,55Q46,38 65,55Q46,70 27,55Z', '#fffaf0', 'stroke="#1a0f0a" stroke-width="2"');
    g += C(46, 55, 8.6, 'url(#' + u + 'ir)', 'stroke="#1a0f0a" stroke-width="1.4"');
    g += C(46, 55, 3.8, '#120a06');
    g += C(48.6, 52.4, 1.9, '#ffffff');
    g += P('M27,55Q46,40 65,55', 'none', 'stroke="#1a0f0a" stroke-width="3" stroke-linecap="round"');
    // moustache
    g += P('M33,67Q40,61 46,64.5Q52,61 59,67Q53,70 46,67.5Q39,70 33,67Z', '#3a2418', 'stroke="#1a0f0a" stroke-width="1"');
    // reflet du verre
    g += P('M30,42Q36,34 46,32', 'none', 'stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.55"');
    // monture
    g += C(46, 54, 25, 'none', 'stroke="#1a0f0a" stroke-width="9"');
    g += C(46, 54, 25, 'none', 'stroke="#e8b04a" stroke-width="5.6"');
    g += C(46, 54, 26.6, 'none', 'stroke="#ffd98a" stroke-width="1" opacity="0.6"');
    // chapeau mou
    g += G(P('M30,30L33,11Q42,3 50,8Q58,3 67,11L70,30Z', '#2b1c14', 'stroke="#1a0f0a" stroke-width="2" stroke-linejoin="round"') +
      P('M42,8.5Q50,14 58,8.5', 'none', 'stroke="#4a3426" stroke-width="1.6"') +
      R(30.8, 21.5, 38.4, 6, '#c8312a') +
      P('M10,32Q50,18 90,32Q93,38 83,37.5Q50,28 17,37.5Q7,38 10,32Z', '#3a2618', 'stroke="#1a0f0a" stroke-width="2" stroke-linejoin="round"'),
      'transform="rotate(-9 50 28)"');
    return g;
  }
  function defsIcone(u) {
    return '<radialGradient id="' + u + 'vr" cx="0.4" cy="0.35" r="0.75">' + stopS([0, '#f6ecd4']) + stopS([1, '#d8c49a']) + '</radialGradient>' +
      '<radialGradient id="' + u + 'ir" cx="0.4" cy="0.35" r="0.7">' + stopS([0, '#ffcf6a']) + stopS([0.6, '#d0841e']) + stopS([1, '#7a3e0a']) + '</radialGradient>' +
      '<radialGradient id="' + u + 'bg" cx="0.5" cy="0.4" r="0.75">' + stopS([0, '#2a3a78']) + stopS([0.7, '#121a40']) + stopS([1, '#080b20']) + '</radialGradient>';
  }
  // options : { fond: true|false (défaut true), arrondi: rayon (défaut 18), echelle: 1 }
  function icone(opts) {
    opts = opts || {};
    var u = uid(), fond = opts.fond !== false, arr = opts.arrondi == null ? 18 : opts.arrondi, s = opts.echelle || 1;
    var corps = '';
    var clipF = '';
    if (fond) {
      corps += R(0, 0, 100, 100, 'url(#' + u + 'bg)', arr ? 'rx="' + arr + '"' : '');
      clipF = '<clipPath id="' + u + 'cf">' + R(0, 0, 100, 100, '#000', arr ? 'rx="' + arr + '"' : '') + '</clipPath>';
      corps += C(50, 104, 46, '#ff3d6e', op(0.22) + ' clip-path="url(#' + u + 'cf)"');
      corps += R(3, 3, 94, 94, 'none', 'stroke="#ff3d6e" stroke-width="1.2" opacity="0.55"' + (arr ? ' rx="' + Math.max(0, arr - 3) + '"' : ''));
    }
    var m = motifIcone(u);
    if (s !== 1) m = G(m, 'transform="translate(' + n(50 - 50 * s) + ' ' + n(50 - 50 * s) + ') scale(' + s + ')"');
    var dim = opts.taille ? ' width="' + opts.taille + '" height="' + opts.taille + '"' : ' width="100%"';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"' + dim + ' class="oeb-art oeb-icone" role="img" aria-label="L’Œil de Bastille">' +
      '<defs>' + defsIcone(u) + clipF + '</defs>' + corps + m + '</svg>';
  }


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
