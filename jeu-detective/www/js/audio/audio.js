/* =====================================================================
   L'Œil de Bastille — audio 100 % synthétisé (WebAudio, aucun fichier)
   API (docs/ARCHITECTURE.md §6) :
     NOIR.audio.musique(id)   'jour' | 'nuit' | 'tension' | 'victoire' | 'menu' | null
     NOIR.audio.son(id)       'clic' | 'page' | 'machine' | 'telephone' | 'porte' | 'pas' |
                              'succes' | 'echec' | 'indice' | 'bebe' | 'presse' | 'sirene'
     NOIR.audio.volumes({ musique: 0..1, sons: 0..1 })
     NOIR.audio.debloquer()   au premier geste de l'utilisateur
   Robustesse : sans AudioContext → silence ; ids inconnus ignorés ;
   rien ne démarre avant debloquer() (la musique demandée est mémorisée) ;
   pause automatique quand la page est cachée.
   ===================================================================== */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};
  var AC = window.AudioContext || window.webkitAudioContext || null;

  var etat = {
    ctx: null, debloque: false, voulue: null, piste: null, timer: null, pauseAuto: false,
    vol: { musique: 0.6, sons: 0.8 }, derniers: {}
  };
  var bus = {};
  var bruitBuf = null;

  function noop() {}
  function borne(v, def) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(1, v)) : def; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ------------------------------------------------------------------
     Graphe audio : maître (compresseur) ← musique / sons ; réverbération
     ------------------------------------------------------------------ */
  function init() {
    if (etat.ctx) return etat.ctx;
    if (!AC) return null;
    var ctx;
    try { ctx = new AC(); } catch (e) { return null; }
    etat.ctx = ctx;
    try {
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 4;
      comp.attack.value = 0.004; comp.release.value = 0.25;
      bus.maitre = ctx.createGain(); bus.maitre.gain.value = 0.85;
      bus.maitre.connect(comp); comp.connect(ctx.destination);

      bus.musique = ctx.createGain(); bus.musique.gain.value = gainMusique();
      bus.sons = ctx.createGain(); bus.sons.gain.value = gainSons();
      bus.musique.connect(bus.maitre); bus.sons.connect(bus.maitre);

      // réverbération de « club » : réponse impulsionnelle générée
      bus.rev = ctx.createConvolver();
      bus.rev.buffer = impulsion(ctx, 1.9, 2.6);
      bus.revRetour = ctx.createGain(); bus.revRetour.gain.value = 0.32;
      bus.rev.connect(bus.revRetour); bus.revRetour.connect(bus.maitre);
      bus.envoiMusique = ctx.createGain(); bus.envoiMusique.gain.value = 1;
      bus.envoiMusique.connect(bus.rev);
      bus.envoiSons = ctx.createGain(); bus.envoiSons.gain.value = 0.5;
      bus.sons.connect(bus.envoiSons); bus.envoiSons.connect(bus.rev);

      bruitBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.5), ctx.sampleRate);
      var d = bruitBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e2) {
      etat.ctx = null;
      return null;
    }
    return ctx;
  }
  function gainMusique() { return etat.vol.musique * 0.5; }
  function gainSons() { return etat.vol.sons * 0.9; }

  function impulsion(ctx, duree, decroissance) {
    var lg = Math.floor(ctx.sampleRate * duree), buf = ctx.createBuffer(2, lg, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < lg; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / lg, decroissance) * (i < 200 ? i / 200 : 1);
    }
    return buf;
  }

  function pret() {
    return etat.ctx && etat.debloque && etat.ctx.state === 'running';
  }

  /* ------------------------------------------------------------------
     Briques de synthèse
     ------------------------------------------------------------------ */
  function enveloppe(g, t, a, pic, d, fin) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pic, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, fin || 0.0001), t + a + d);
  }
  function arreterApres(noeuds, t) {
    noeuds.forEach(function (o) { try { o.stop(t); } catch (e) { /* déjà arrêté */ } });
  }
  function bruit(t, dur, dest, o) {
    o = o || {};
    var ctx = etat.ctx, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = bruitBuf;
    s.loop = true;
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 2000, t);
    if (o.freq2) f.frequency.exponentialRampToValueAtTime(o.freq2, t + dur);
    f.Q.value = o.q == null ? 0.8 : o.q;
    s.connect(f); f.connect(g); g.connect(dest);
    var a = o.a == null ? 0.003 : o.a;
    if (o.plat) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(o.vol || 0.3, t + a);
      g.gain.setValueAtTime(o.vol || 0.3, t + dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else enveloppe(g, t, a, o.vol || 0.3, dur);
    s.start(t, Math.random() * 1.0);
    s.stop(t + dur + 0.05);
    return g;
  }
  function ton(t, f, dur, dest, o) {
    o = o || {};
    var ctx = etat.ctx, osc = ctx.createOscillator(), g = ctx.createGain(), sortie = g;
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glisse || dur));
    if (o.filtre) {
      var fl = ctx.createBiquadFilter();
      fl.type = 'lowpass'; fl.frequency.value = o.filtre; fl.Q.value = o.q || 0.7;
      osc.connect(fl); fl.connect(g);
    } else osc.connect(g);
    sortie.connect(dest);
    enveloppe(g, t, o.a || 0.004, o.vol || 0.2, dur, o.fin);
    osc.start(t); osc.stop(t + (o.a || 0.004) + dur + 0.05);
    return osc;
  }

  // Piano électrique (FM douce, façon Rhodes)
  function rhodes(dest, t, m, dur, v) {
    var ctx = etat.ctx, f = mtof(m);
    var car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    var trem = ctx.createOscillator(), tg = ctx.createGain(), tremG = ctx.createGain();
    car.type = 'sine'; mod.type = 'sine';
    car.frequency.value = f; mod.frequency.value = f;
    mg.gain.setValueAtTime(f * 1.6, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.12, t + 0.5);
    mod.connect(mg); mg.connect(car.frequency);
    trem.frequency.value = 4.5; tg.gain.value = 0.12; trem.connect(tg); tg.connect(tremG.gain);
    tremG.gain.value = 0.88;
    car.connect(g); g.connect(tremG); tremG.connect(dest);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.35);
    g.gain.setValueAtTime(v * 0.35, t + Math.max(0.36, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.36, dur) + 0.5);
    var fin = t + Math.max(0.36, dur) + 0.55;
    car.start(t); mod.start(t); trem.start(t);
    arreterApres([car, mod, trem], fin);
  }
  function accord(dest, t, notes, dur, v) {
    notes.forEach(function (m, i) { rhodes(dest, t + i * 0.008, m, dur, v); });
  }

  // Contrebasse pincée
  function basse(dest, t, m, dur, v) {
    var ctx = etat.ctx, f = mtof(m);
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o1.type = 'triangle'; o2.type = 'sine';
    o1.frequency.setValueAtTime(f * 1.015, t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    o2.frequency.setValueAtTime(f, t);
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(320, t + 0.25); fl.Q.value = 1.2;
    o1.connect(fl); o2.connect(fl); fl.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(v * 0.4, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.25, dur) + 0.15);
    o1.start(t); o2.start(t);
    arreterApres([o1, o2], t + Math.max(0.25, dur) + 0.2);
  }

  // Saxophone synthétique simple (scie filtrée + vibrato + souffle)
  function saxo(dest, t, m, dur, v) {
    var ctx = etat.ctx, f = mtof(m);
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    var lfo = ctx.createOscillator(), lg = ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'square';
    o1.frequency.value = f; o2.frequency.value = f; o2.detune.value = 6;
    lfo.frequency.value = 5.2;
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.5, dur));
    lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    var mix2 = ctx.createGain(); mix2.gain.value = 0.25;
    o1.connect(fl); o2.connect(mix2); mix2.connect(fl);
    fl.type = 'lowpass'; fl.Q.value = 2.5;
    fl.frequency.setValueAtTime(f * 1.5, t);
    fl.frequency.linearRampToValueAtTime(f * 3.6, t + 0.08);
    fl.frequency.linearRampToValueAtTime(f * 2.6, t + dur);
    fl.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.05);
    g.gain.setValueAtTime(v * 0.85, t + Math.max(0.06, dur - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    o1.start(t); o2.start(t); lfo.start(t);
    arreterApres([o1, o2, lfo], t + dur + 0.15);
    bruit(t, Math.min(0.25, dur), dest, { freq: f * 3, q: 3, vol: v * 0.12, a: 0.02 });
  }

  // Cuivres (fanfare)
  function cuivre(dest, t, m, dur, v) {
    var ctx = etat.ctx, f = mtof(m);
    var o = ctx.createOscillator(), o2 = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f; o2.detune.value = -8;
    fl.type = 'lowpass'; fl.Q.value = 1.5;
    fl.frequency.setValueAtTime(f * 1.2, t);
    fl.frequency.exponentialRampToValueAtTime(f * 5, t + 0.06);
    fl.frequency.exponentialRampToValueAtTime(f * 3, t + dur);
    o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.03);
    g.gain.setValueAtTime(v * 0.8, t + Math.max(0.04, dur - 0.05));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);
    o.start(t); o2.start(t);
    arreterApres([o, o2], t + dur + 0.2);
  }

  // Pizzicato aigu
  function pizz(dest, t, m, v) {
    ton(t, mtof(m), 0.35, dest, { type: 'triangle', vol: v, a: 0.003, filtre: 2600 });
  }

  // Batterie feutrée
  function balai(dest, t, dur, v) { bruit(t, dur, dest, { freq: 3500, freq2: 5200, q: 0.6, vol: v, a: dur * 0.45 }); }
  function ride(dest, t, v) { bruit(t, 0.35, dest, { type: 'highpass', freq: 7000, q: 0.5, vol: v }); ton(t, 5200, 0.25, dest, { type: 'square', vol: v * 0.05 }); }
  function charley(dest, t, v) { bruit(t, 0.05, dest, { type: 'highpass', freq: 8000, q: 0.7, vol: v }); }
  function grosse(dest, t, v) { ton(t, 95, 0.22, dest, { f2: 42, glisse: 0.18, vol: v }); }
  function caisse(dest, t, v) { bruit(t, 0.14, dest, { freq: 1800, q: 0.7, vol: v }); ton(t, 190, 0.08, dest, { f2: 140, vol: v * 0.5 }); }
  function cymbale(dest, t, v) { bruit(t, 2.2, dest, { type: 'highpass', freq: 5000, q: 0.4, vol: v }); }

  function aleaMesure(graine) {
    var a = (graine * 2654435761) >>> 0;
    return function () { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  }

  /* ------------------------------------------------------------------
     MUSIQUES (génératives, en boucle sauf « victoire »)
     ------------------------------------------------------------------ */
  // Accords : [basse, [voicing du piano], [notes d'accord pour la walking bass]]
  var JOUR = [
    [41, [57, 60, 64, 65], [41, 45, 48, 52]], [38, [57, 60, 62, 65], [38, 41, 45, 48]],
    [43, [55, 58, 62, 65], [43, 46, 50, 53]], [36, [58, 62, 64, 67], [36, 40, 43, 46]],
    [45, [55, 60, 64, 67], [45, 48, 52, 55]], [38, [54, 57, 60, 64], [38, 42, 45, 48]],
    [43, [55, 58, 62, 65], [43, 46, 50, 53]], [36, [58, 62, 64, 67], [36, 40, 43, 46]]
  ];
  var NUIT = [
    [38, [53, 57, 60, 64]], [34, [57, 62, 65, 69]], [43, [57, 58, 62, 65]], [45, [55, 58, 61, 64]]
  ];
  var MENU_ACC = [
    [36, [55, 60, 63, 69]], [36, [55, 60, 63, 69]], [41, [56, 60, 63, 65]], [41, [56, 60, 63, 65]],
    [44, [54, 60, 63, 68]], [43, [53, 56, 59, 62]], [36, [55, 60, 63, 69]], [43, [53, 56, 59, 62]]
  ];
  var MENU_MEL = [
    [[0.5, 0.5, 67], [1, 0.5, 72], [1.5, 0.5, 75], [2, 1.5, 74], [3.5, 0.5, 72]],
    [[0, 2.5, 72], [3, 0.5, 70], [3.5, 0.5, 67]],
    [[0, 0.5, 68], [0.5, 0.5, 72], [1, 0.5, 77], [1.5, 1.5, 75], [3, 0.5, 72], [3.5, 0.5, 68]],
    [[0, 3, 70], [3.5, 0.5, 67]],
    [[0, 0.5, 72], [0.5, 0.5, 75], [1, 1, 78], [2, 0.5, 77], [2.5, 0.5, 75], [3, 1, 72]],
    [[0, 1.5, 71], [1.5, 0.5, 68], [2, 0.5, 67], [2.5, 0.5, 65], [3, 1, 62]],
    [[0, 0.5, 63], [0.5, 0.5, 67], [1, 2.5, 72]],
    [[0, 1, 74], [1, 1, 71], [2, 2, 67]]
  ];

  function pos(b, beat, swing) {      // position (en temps, éventuellement « et ») → secondes swinguées
    var entier = Math.floor(b), frac = b - entier;
    return (entier + (frac >= 0.5 ? swing : 0) + (frac >= 0.5 ? 0 : frac)) * beat;
  }

  var PISTES = {
    jour: {
      tempo: 116, swing: 0.64, temps: 4, boucle: true,
      mesure: function (i, t, beat, out) {
        var acc = JOUR[i % JOUR.length], suiv = JOUR[(i + 1) % JOUR.length], r = aleaMesure(i + 11), sw = this.swing;
        // walking bass
        var tons = acc[2];
        var ligne = [tons[0], tons[1 + Math.floor(r() * 3)], tons[1 + Math.floor(r() * 3)], suiv[0] + (r() < 0.5 ? 1 : -1)];
        ligne.forEach(function (m, k) { basse(out, t + k * beat, m, beat * 0.9, 0.5); });
        // comping du piano électrique (swing)
        var motifs = [[[1.5, 0.4], [3, 0.9]], [[0, 1.2], [2.5, 0.4]], [[1.5, 0.3], [2.5, 0.3], [3.5, 0.5]], [[0.5, 0.4], [2, 1.5]]];
        motifs[Math.floor(r() * motifs.length)].forEach(function (h) { accord(out, t + pos(h[0], beat, sw), acc[1], h[1] * beat, 0.06); });
        // ride + charleston sur 2 et 4
        [0, 1, 1.5, 2, 3, 3.5].forEach(function (b) { ride(out, t + pos(b, beat, sw), b % 1 ? 0.04 : 0.06); });
        charley(out, t + beat, 0.08); charley(out, t + 3 * beat, 0.08);
        // petites phrases mélodiques (pentatonique de fa)
        if (i % 2 === 1) {
          var penta = [65, 67, 69, 72, 74, 77, 79], p = Math.floor(r() * 4) + 1, b0 = r() < 0.5 ? 0.5 : 1.5;
          for (var k = 0; k < 4; k++) {
            p = Math.max(0, Math.min(penta.length - 1, p + (r() < 0.5 ? -1 : 1)));
            rhodes(out, t + pos(b0 + k * 0.5, beat, sw), penta[p] + 12, beat * 0.45, 0.07);
          }
        }
      }
    },
    nuit: {
      tempo: 64, swing: 0.6, temps: 4, boucle: true,
      mesure: function (i, t, beat, out) {
        var acc = NUIT[i % NUIT.length], r = aleaMesure(i + 101), sw = this.swing;
        basse(out, t, acc[0], beat * 1.8, 0.55);
        basse(out, t + 2 * beat, acc[0] + (r() < 0.5 ? 7 : 12), beat * 1.6, 0.42);
        if (r() < 0.4) basse(out, t + pos(3.5, beat, sw), acc[0] + 5, beat * 0.4, 0.3);
        accord(out, t + 0.02, acc[1], beat * 3, 0.045);
        if (r() < 0.5) accord(out, t + pos(2.5, beat, sw), acc[1], beat * 1.2, 0.03);
        for (var b = 0; b < 4; b++) balai(out, t + b * beat, beat * 0.9, 0.035);
        caisse(out, t + beat, 0.03); caisse(out, t + 3 * beat, 0.03);
        // saxophone : une phrase toutes les deux mesures, puis silence
        if (i % 4 === 0 || i % 4 === 1) {
          var gamme = [62, 65, 67, 68, 69, 72, 74, 77], p = 3 + Math.floor(r() * 3), x = i % 4 === 0 ? 0.5 : 0;
          while (x < 4) {
            var d = [0.5, 0.5, 1, 1.5, 2][Math.floor(r() * 5)];
            if (x + d > 4) d = 4 - x;
            p = Math.max(0, Math.min(gamme.length - 1, p + Math.floor(r() * 5) - 2));
            if (r() < 0.82) saxo(out, t + pos(x, beat, sw), gamme[p], d * beat * 0.95, 0.075);
            x += d;
          }
        }
      }
    },
    tension: {
      tempo: 100, swing: 0.5, temps: 4, boucle: true,
      mesure: function (i, t, beat, out) {
        var r = aleaMesure(i + 501), dec = [0, 0, 1, -1, 0, 3, 1, 0][i % 8];
        var ostinato = [38, 38, 39, 38, 38, 38, 36, 37];
        ostinato.forEach(function (m, k) { basse(out, t + k * beat / 2, m + dec, beat * 0.42, k % 4 === 0 ? 0.55 : 0.38); });
        grosse(out, t, 0.35); grosse(out, t + beat * 0.3, 0.22);
        grosse(out, t + beat * 2, 0.35); grosse(out, t + beat * 2.3, 0.22);
        var dim = [74, 75, 77, 78, 80, 81, 83];
        for (var k = 0; k < 8; k++) if (r() < 0.32) pizz(out, t + k * beat / 2, dim[Math.floor(r() * dim.length)] + dec, 0.07);
        if (i % 2 === 0) {
          [50 + dec, 51 + dec].forEach(function (m) { ton(t, mtof(m), beat * 7.5, out, { type: 'sawtooth', vol: 0.018, a: beat * 2, filtre: 700 }); });
        }
        charley(out, t + beat * 1, 0.05); charley(out, t + beat * 3, 0.05);
      }
    },
    victoire: {
      tempo: 132, swing: 0.6, temps: 4, boucle: false, longueur: 3,
      mesure: function (i, t, beat, out) {
        var sw = this.swing;
        var mel = [
          [[0, 0.5, 67], [0.5, 0.5, 72], [1, 0.5, 76], [1.5, 0.5, 79], [2, 1, 76], [3, 1, 79]],
          [[0, 0.5, 77], [0.5, 0.5, 76], [1, 0.5, 74], [1.5, 0.5, 72], [2, 1.5, 74], [3.5, 0.5, 71]],
          [[0, 3.5, 84]]
        ][i];
        var acc = [[60, 64, 67], [59, 65, 67, 71], [60, 64, 67, 69, 74]][i];
        var bas = [[36, 40, 43, 45], [43, 41, 38, 35], [36]][i];
        (mel || []).forEach(function (n) { cuivre(out, t + pos(n[0], beat, sw), n[2], n[1] * beat * 0.92, 0.07); });
        (acc || []).forEach(function (m, k) { cuivre(out, t + k * 0.01, m, i === 2 ? beat * 3.5 : beat * 0.35, 0.04); });
        if (i < 2) acc.forEach(function (m) { cuivre(out, t + pos(2.5, beat, sw), m, beat * 0.3, 0.035); });
        (bas || []).forEach(function (m, k) { basse(out, t + k * beat, m, i === 2 ? beat * 3 : beat * 0.9, 0.5); });
        if (i === 1) [2, 2.5, 3, 3.33, 3.66].forEach(function (b) { caisse(out, t + b * beat, 0.16); });
        if (i === 2) { cymbale(out, t, 0.12); grosse(out, t, 0.5); accord(out, t + 0.05, [72, 76, 79, 81, 86], beat * 3, 0.05); }
        else { ride(out, t, 0.06); ride(out, t + beat * 2, 0.06); grosse(out, t, 0.3); }
      }
    },
    menu: {
      tempo: 86, swing: 0.62, temps: 4, boucle: true,
      mesure: function (i, t, beat, out) {
        var k = i % 8, acc = MENU_ACC[k], suiv = MENU_ACC[(k + 1) % 8], r = aleaMesure(i + 301), sw = this.swing;
        basse(out, t, acc[0], beat * 0.95, 0.55);
        basse(out, t + beat, acc[0] + 7, beat * 0.9, 0.4);
        basse(out, t + 2 * beat, acc[0] + 12, beat * 0.9, 0.42);
        basse(out, t + 3 * beat, acc[0] + (r() < 0.5 ? 10 : 7), beat * 0.4, 0.38);
        basse(out, t + pos(3.5, beat, sw), suiv[0] + 1, beat * 0.4, 0.34);
        accord(out, t + 0.02, acc[1], beat * 1.6, 0.05);
        accord(out, t + pos(2.5, beat, sw), acc[1], beat * 0.9, 0.04);
        for (var b = 0; b < 4; b++) balai(out, t + b * beat, beat * 0.8, 0.03);
        ride(out, t + beat, 0.04); ride(out, t + pos(1.5, beat, sw), 0.03); ride(out, t + 3 * beat, 0.04); ride(out, t + pos(3.5, beat, sw), 0.03);
        var tour = Math.floor(i / 8) % 2;
        MENU_MEL[k].forEach(function (n) {
          saxo(out, t + pos(n[0], beat, sw), n[2] - (tour ? 0 : 12), n[1] * beat * 0.95, tour ? 0.06 : 0.08);
        });
      }
    }
  };

  function demarrer(id) {
    var ctx = etat.ctx, p = PISTES[id];
    if (!ctx || !p) return;
    var g = ctx.createGain(), now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(1, now + (etat.piste ? 1.6 : 0.6));
    g.connect(bus.musique);
    var envoi = ctx.createGain(); envoi.gain.value = id === 'nuit' || id === 'menu' ? 0.35 : 0.22;
    g.connect(envoi); envoi.connect(bus.envoiMusique);
    etat.piste = { id: id, p: p, g: g, envoi: envoi, n: 0, t: now + 0.08, actif: true };
    planifier();
    if (!etat.timer) etat.timer = setInterval(planifier, 120);
  }

  function couper(piste, fondu) {
    if (!piste || !etat.ctx) return;
    piste.actif = false;
    var now = etat.ctx.currentTime;
    try {
      piste.g.gain.cancelScheduledValues(now);
      piste.g.gain.setValueAtTime(Math.max(0.0001, piste.g.gain.value), now);
      piste.g.gain.exponentialRampToValueAtTime(0.0001, now + fondu);
    } catch (e) { /* rien */ }
    setTimeout(function () {
      try { piste.g.disconnect(); piste.envoi.disconnect(); } catch (e) { /* rien */ }
    }, (fondu + 4) * 1000);
  }

  function planifier() {
    var ctx = etat.ctx, pi = etat.piste;
    if (!ctx || !pi || !pi.actif || ctx.state !== 'running') return;
    try {
      if (pi.t < ctx.currentTime - 0.05) pi.t = ctx.currentTime + 0.05;   // rattrapage après une pause
      var garde = 0;
      while (pi.actif && pi.t < ctx.currentTime + 0.7 && garde++ < 4) {
        var beat = 60 / pi.p.tempo;
        pi.p.mesure(pi.n, pi.t, beat, pi.g);
        pi.t += beat * pi.p.temps;
        pi.n += 1;
        if (!pi.p.boucle && pi.n >= pi.p.longueur) {
          pi.actif = false;
          var fin = (pi.t - ctx.currentTime) + 3;
          setTimeout(function () {
            if (etat.piste === pi) { etat.piste = null; if (etat.voulue === pi.id) etat.voulue = null; }
            try { pi.g.disconnect(); pi.envoi.disconnect(); } catch (e) { /* rien */ }
          }, fin * 1000);
        }
      }
    } catch (e) { pi.actif = false; }
  }

  /* ------------------------------------------------------------------
     EFFETS SONORES
     ------------------------------------------------------------------ */
  var SONS = {
    clic: function (t, o) {
      ton(t, 1900, 0.04, o, { type: 'square', f2: 900, glisse: 0.03, vol: 0.06, filtre: 4000 });
      bruit(t, 0.025, o, { type: 'highpass', freq: 3000, vol: 0.12 });
    },
    page: function (t, o) {
      bruit(t, 0.32, o, { freq: 1200, freq2: 4200, q: 0.9, vol: 0.32, a: 0.06 });
      bruit(t + 0.16, 0.2, o, { freq: 3000, freq2: 1800, q: 1.2, vol: 0.14, a: 0.03 });
    },
    machine: function (t, o) {
      var x = 0;
      for (var i = 0; i < 7; i++) {
        bruit(t + x, 0.03, o, { type: 'highpass', freq: 2200, vol: 0.42 });
        ton(t + x, 210 + Math.random() * 40, 0.04, o, { vol: 0.22, f2: 120 });
        x += 0.075 + Math.random() * 0.07;
      }
      ton(t + x + 0.12, 2093, 0.9, o, { vol: 0.12 });
      ton(t + x + 0.12, 4186, 0.5, o, { vol: 0.04 });
      bruit(t + x + 0.02, 0.18, o, { freq: 900, freq2: 2400, q: 2, vol: 0.12 });
    },
    telephone: function (t, o) {
      var ctx = etat.ctx;
      [0, 1.9].forEach(function (d) {
        var t0 = t + d, g = ctx.createGain(), am = ctx.createGain(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), fl = ctx.createBiquadFilter();
        var o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
        o1.type = 'triangle'; o1.frequency.value = 980; o2.type = 'sine'; o2.frequency.value = 1240;
        lfo.type = 'square'; lfo.frequency.value = 22; lfoG.gain.value = 0.5; am.gain.value = 0.5;
        lfo.connect(lfoG); lfoG.connect(am.gain);
        fl.type = 'lowpass'; fl.frequency.value = 3200;
        o1.connect(am); o2.connect(am); am.connect(fl); fl.connect(g); g.connect(o);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.13, t0 + 0.02);
        g.gain.setValueAtTime(0.13, t0 + 1.15);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
        o1.start(t0); o2.start(t0); lfo.start(t0);
        arreterApres([o1, o2, lfo], t0 + 1.45);
      });
    },
    porte: function (t, o) {
      var ctx = etat.ctx, s = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      s.type = 'sawtooth';
      s.frequency.setValueAtTime(70, t);
      s.frequency.linearRampToValueAtTime(130, t + 0.25);
      s.frequency.linearRampToValueAtTime(95, t + 0.45);
      s.frequency.linearRampToValueAtTime(150, t + 0.65);
      fl.type = 'bandpass'; fl.frequency.value = 1100; fl.Q.value = 7;
      s.connect(fl); fl.connect(g); g.connect(o);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.08);
      g.gain.setValueAtTime(0.2, t + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      s.start(t); s.stop(t + 0.8);
      ton(t + 0.8, 75, 0.3, o, { f2: 38, glisse: 0.25, vol: 0.55 });
      bruit(t + 0.8, 0.18, o, { type: 'lowpass', freq: 500, vol: 0.35 });
      bruit(t + 0.83, 0.03, o, { type: 'highpass', freq: 2500, vol: 0.15 });
    },
    pas: function (t, o) {
      for (var i = 0; i < 4; i++) {
        var t0 = t + i * 0.36 + (i % 2) * 0.02, v = 0.9 - i * 0.12;
        bruit(t0, 0.07, o, { type: 'lowpass', freq: 900, vol: 0.4 * v });
        ton(t0, 120, 0.08, o, { f2: 60, vol: 0.3 * v });
        bruit(t0 + 0.05, 0.03, o, { type: 'highpass', freq: 3000, vol: 0.1 * v });
      }
    },
    succes: function (t, o) {
      [72, 76, 79, 84].forEach(function (m, i) { rhodes(o, t + i * 0.075, m, 0.4, 0.13); });
      accord(o, t + 0.32, [72, 76, 79, 83, 86], 1.0, 0.06);
      ton(t + 0.32, mtof(96), 1.2, o, { vol: 0.03 });
    },
    echec: function (t, o) {
      var ctx = etat.ctx;
      var notes = [[58, 0.42], [57, 0.42], [56, 0.42], [55, 1.3]], x = 0;
      notes.forEach(function (n, i) {
        var t0 = t + x, d = n[1], f = mtof(n[0]);
        var s = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
        s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 1.02, t0); s.frequency.exponentialRampToValueAtTime(f, t0 + 0.08);
        fl.type = 'lowpass'; fl.Q.value = 6;
        fl.frequency.setValueAtTime(350, t0);
        fl.frequency.linearRampToValueAtTime(1500, t0 + Math.min(0.2, d * 0.5));
        fl.frequency.linearRampToValueAtTime(420, t0 + d);
        if (i === 3) {
          var lfo = ctx.createOscillator(), lg = ctx.createGain();
          lfo.frequency.value = 6; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(f * 0.03, t0 + 0.5);
          lfo.connect(lg); lg.connect(s.frequency); lfo.start(t0); lfo.stop(t0 + d + 0.1);
          var lf2 = ctx.createOscillator(), lg2 = ctx.createGain();
          lf2.frequency.value = 6; lg2.gain.value = 500; lf2.connect(lg2); lg2.connect(fl.frequency); lf2.start(t0 + 0.3); lf2.stop(t0 + d + 0.1);
        }
        s.connect(fl); fl.connect(g); g.connect(o);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.2, t0 + 0.04);
        g.gain.setValueAtTime(0.18, t0 + d - 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + (i === 3 ? 0.25 : 0.02));
        s.start(t0); s.stop(t0 + d + 0.3);
        x += d + 0.04;
      });
    },
    indice: function (t, o) {
      [79, 86, 91].forEach(function (m, i) {
        var f = mtof(m), t0 = t + i * 0.13;
        ton(t0, f, 1.3, o, { vol: 0.09 });
        ton(t0, f * 2.76, 0.6, o, { vol: 0.025 });
        ton(t0, f * 5.4, 0.25, o, { vol: 0.012 });
      });
    },
    bebe: function (t, o) {
      var ctx = etat.ctx;
      [[0, 0.62, 1], [0.78, 0.5, 0.9], [1.42, 0.85, 1.05]].forEach(function (c) {
        var t0 = t + c[0], d = c[1], k = c[2];
        var s = ctx.createOscillator(), g = ctx.createGain(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
        var lfo = ctx.createOscillator(), lg = ctx.createGain();
        s.type = 'sawtooth';
        s.frequency.setValueAtTime(380 * k, t0);
        s.frequency.linearRampToValueAtTime(520 * k, t0 + d * 0.3);
        s.frequency.linearRampToValueAtTime(470 * k, t0 + d * 0.7);
        s.frequency.linearRampToValueAtTime(330 * k, t0 + d);
        lfo.frequency.value = 7; lg.gain.value = 9; lfo.connect(lg); lg.connect(s.frequency);
        f1.type = 'bandpass'; f1.frequency.setValueAtTime(700, t0); f1.frequency.linearRampToValueAtTime(1100, t0 + d * 0.3); f1.Q.value = 4;
        f2.type = 'bandpass'; f2.frequency.value = 1900; f2.Q.value = 5;
        lp.type = 'lowpass'; lp.frequency.value = 2600;
        var m2 = ctx.createGain(); m2.gain.value = 0.5;
        s.connect(f1); s.connect(f2); f1.connect(lp); f2.connect(m2); m2.connect(lp); lp.connect(g); g.connect(o);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.5, t0 + 0.06);
        g.gain.setValueAtTime(0.45, t0 + d * 0.75);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        s.start(t0); lfo.start(t0);
        arreterApres([s, lfo], t0 + d + 0.05);
      });
    },
    presse: function (t, o) {
      for (var i = 0; i < 4; i++) {
        var t0 = t + i * 0.46;
        bruit(t0, 0.06, o, { type: 'highpass', freq: 1500, vol: 0.25 });
        ton(t0 + 0.17, 82, 0.16, o, { f2: 50, vol: 0.5 });
        bruit(t0 + 0.17, 0.12, o, { type: 'lowpass', freq: 350, vol: 0.4 });
        ton(t0 + 0.3, 620, 0.07, o, { type: 'square', vol: 0.04, filtre: 2500 });
        ton(t0 + 0.3, 935, 0.06, o, { type: 'square', vol: 0.03, filtre: 2500 });
        bruit(t0 + 0.3, 0.05, o, { freq: 2600, q: 4, vol: 0.12 });
      }
    },
    sirene: function (t, o) {
      var ctx = etat.ctx, s = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), d = 0.46, n = 6;
      s.type = 'square';
      for (var i = 0; i < n; i++) {
        var f = (i % 2 ? 587 : 440) * (1 - i * 0.004);
        s.frequency.setValueAtTime(f, t + i * d);
      }
      fl.type = 'lowpass'; fl.frequency.value = 1700; fl.Q.value = 0.8;
      s.connect(fl); fl.connect(g); g.connect(o);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.5);
      g.gain.linearRampToValueAtTime(0.13, t + d * n * 0.5);
      g.gain.linearRampToValueAtTime(0.0001, t + d * n);
      s.start(t); s.stop(t + d * n + 0.05);
    }
  };

  /* ------------------------------------------------------------------
     API publique
     ------------------------------------------------------------------ */
  function musique(id) {
    try {
      if (id === undefined) return;
      if (id !== null && !PISTES.hasOwnProperty(id)) return;   // id inconnu : ignoré
      etat.voulue = id;
      if (!etat.debloque || !etat.ctx) return;               // jouée au déblocage
      var pi = etat.piste;
      if (pi && pi.id === id && pi.actif) return;
      if (pi) { couper(pi, 1.6); etat.piste = null; }
      if (id !== null && etat.ctx.state === 'running') demarrer(id);
    } catch (e) { /* silence */ }
  }

  function son(id) {
    try {
      if (!pret() || !SONS.hasOwnProperty(id)) return;
      var now = etat.ctx.currentTime;
      if (etat.derniers[id] && now - etat.derniers[id] < 0.05) return;
      etat.derniers[id] = now;
      SONS[id](now + 0.01, bus.sons);
    } catch (e) { /* silence */ }
  }

  function volumes(v) {
    try {
      v = v || {};
      if (v.musique != null) etat.vol.musique = borne(v.musique, etat.vol.musique);
      if (v.sons != null) etat.vol.sons = borne(v.sons, etat.vol.sons);
      if (etat.ctx && bus.musique) {
        var now = etat.ctx.currentTime;
        bus.musique.gain.setTargetAtTime(Math.max(0.0001, gainMusique()), now, 0.08);
        bus.sons.gain.setTargetAtTime(Math.max(0.0001, gainSons()), now, 0.05);
      }
    } catch (e) { /* silence */ }
    return { musique: etat.vol.musique, sons: etat.vol.sons };
  }

  function lancerVoulue() {
    if (etat.voulue && !(etat.piste && etat.piste.actif && etat.piste.id === etat.voulue)) {
      var v = etat.voulue;
      if (etat.piste) { couper(etat.piste, 1.2); etat.piste = null; }
      demarrer(v);
    }
  }

  function debloquer() {
    try {
      var ctx = init();
      if (!ctx) return;
      etat.debloque = true;
      // astuce mobile : un tampon silencieux « réveille » la sortie audio
      try {
        var b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0);
      } catch (e1) { /* rien */ }
      if (document.hidden) { etat.pauseAuto = true; return; }
      if (ctx.state !== 'running') {
        var pr = ctx.resume();
        if (pr && pr.then) pr.then(lancerVoulue, noop); else lancerVoulue();
      } else lancerVoulue();
    } catch (e) { /* silence */ }
  }

  // Pause automatique quand l'application passe en arrière-plan
  function visibilite() {
    var ctx = etat.ctx;
    if (!ctx || !etat.debloque) return;
    try {
      if (document.hidden) {
        if (ctx.state === 'running') { etat.pauseAuto = true; ctx.suspend(); }
      } else if (etat.pauseAuto || ctx.state === 'suspended') {
        etat.pauseAuto = false;
        var pr = ctx.resume();
        var suite = function () { if (etat.piste && etat.piste.actif) planifier(); else lancerVoulue(); };
        if (pr && pr.then) pr.then(suite, noop); else suite();
      }
    } catch (e) { /* silence */ }
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', visibilite);
    window.addEventListener('pagehide', function () { try { if (etat.ctx && etat.ctx.state === 'running') { etat.pauseAuto = true; etat.ctx.suspend(); } } catch (e) { /* rien */ } });
    window.addEventListener('pageshow', visibilite);
  }

  NOIR.audio = {
    musique: musique,
    son: son,
    volumes: volumes,
    debloquer: debloquer,
    // extras facultatifs
    musiqueCourante: function () { return etat.piste && etat.piste.actif ? etat.piste.id : null; },
    disponible: !!AC,
    musiques: Object.keys(PISTES),
    sons: Object.keys(SONS)
  };
})();
