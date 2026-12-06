/* =====================================================================
   L'Œil de Bastille — moteur : SAUVEGARDE (localStorage)
   ---------------------------------------------------------------------
   Trois entrées séparées :
     'oeil-bastille-v1'              → { v, partie, point, date }
                                        partie = état courant (auto à chaque scène)
                                        point  = dernier point de sauvegarde explicite
     'oeil-bastille-v1-options'      → réglages du joueur
     'oeil-bastille-v1-progression'  → chapitres terminés (+ stats)
   Tout est résistant aux données corrompues : en cas de JSON illisible
   ou de forme inattendue, on repart des valeurs par défaut sans planter.
   Si localStorage est indisponible (navigation privée, WebView bridée),
   on garde tout en mémoire pour la session.
   Expose : NOIR.moteur.sauvegarde
   ===================================================================== */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};
  var M = NOIR.moteur = NOIR.moteur || {};

  var CLE = 'oeil-bastille-v1';
  var CLE_OPTIONS = CLE + '-options';
  var CLE_PROGRESSION = CLE + '-progression';

  // Options par défaut
  var OPTIONS_DEFAUT = {
    vitesse: 'normale',     // 'lente' | 'normale' | 'rapide' | 'instantane'
    musique: 0.6,           // 0..1
    sons: 0.8,              // 0..1
    taille: 'moyen',        // 'petit' | 'moyen' | 'grand'
    difficulte: 2,          // 1 facile, 2 normal, 3 dur
    vibrations: true
  };
  var VITESSES = ['lente', 'normale', 'rapide', 'instantane'];
  var TAILLES = ['petit', 'moyen', 'grand'];

  /* ---------- accès bas niveau (avec repli en mémoire) ---------- */

  var memoire = {};
  var stockage = null;
  try {
    stockage = window.localStorage;
    var essai = CLE + '-essai';
    stockage.setItem(essai, '1');
    stockage.removeItem(essai);
  } catch (e) {
    stockage = null;
  }

  function lireBrut(cle) {
    try {
      if (stockage) return stockage.getItem(cle);
    } catch (e) { /* on tombe sur la mémoire */ }
    return memoire.hasOwnProperty(cle) ? memoire[cle] : null;
  }

  function ecrireBrut(cle, valeur) {
    memoire[cle] = valeur;
    try {
      if (stockage) stockage.setItem(cle, valeur);
      return true;
    } catch (e) {
      // quota dépassé ou stockage interdit : on garde la copie en mémoire
      return false;
    }
  }

  function effacerBrut(cle) {
    delete memoire[cle];
    try { if (stockage) stockage.removeItem(cle); } catch (e) { /* rien */ }
  }

  function lireJSON(cle) {
    var brut = lireBrut(cle);
    if (!brut) return null;
    try {
      var o = JSON.parse(brut);
      return (o && typeof o === 'object') ? o : null;
    } catch (e) {
      if (window.console) console.warn('[Bastille] sauvegarde illisible ignorée :', cle);
      return null;
    }
  }

  /* ---------- partie en cours + point de sauvegarde ---------- */

  // Renvoie { partie, point } (états normalisés, ou null) — jamais d'exception.
  function lirePartie() {
    var o = lireJSON(CLE) || {};
    var E = M.etat;
    return {
      partie: E.normaliser(o.partie),
      point: E.normaliser(o.point),
      date: Number(o.date) || 0
    };
  }

  function ecrirePartie(partie, point) {
    var o = { v: 1, partie: partie || null, point: point || null, date: Date.now() };
    try {
      return ecrireBrut(CLE, JSON.stringify(o));
    } catch (e) {
      return false;
    }
  }

  function aUnePartie() {
    return !!lirePartie().partie;
  }

  function effacerPartie() { effacerBrut(CLE); }

  /* ---------- options ---------- */

  function lireOptions() {
    var o = lireJSON(CLE_OPTIONS) || {};
    var r = {};
    Object.keys(OPTIONS_DEFAUT).forEach(function (k) { r[k] = OPTIONS_DEFAUT[k]; });
    if (VITESSES.indexOf(o.vitesse) >= 0) r.vitesse = o.vitesse;
    if (TAILLES.indexOf(o.taille) >= 0) r.taille = o.taille;
    ['musique', 'sons'].forEach(function (k) {
      var n = Number(o[k]);
      if (o[k] !== undefined && o[k] !== null && isFinite(n)) r[k] = Math.max(0, Math.min(1, n));
    });
    var d = Number(o.difficulte);
    if (d === 1 || d === 2 || d === 3) r.difficulte = d;
    if (typeof o.vibrations === 'boolean') r.vibrations = o.vibrations;
    return r;
  }

  function ecrireOptions(opts) {
    try { return ecrireBrut(CLE_OPTIONS, JSON.stringify(opts)); } catch (e) { return false; }
  }

  /* ---------- progression des chapitres ---------- */

  // { termines: { ch1: { date, indices, total, argent, reputation, temps } } }
  function lireProgression() {
    var o = lireJSON(CLE_PROGRESSION) || {};
    var t = (o.termines && typeof o.termines === 'object') ? o.termines : {};
    var propre = {};
    Object.keys(t).forEach(function (k) {
      if (t[k] && typeof t[k] === 'object') propre[k] = t[k];
      else if (t[k] === true) propre[k] = { date: 0 };
    });
    return { termines: propre };
  }

  function ecrireProgression(p) {
    try { return ecrireBrut(CLE_PROGRESSION, JSON.stringify(p)); } catch (e) { return false; }
  }

  function marquerTermine(chapitreId, stats) {
    var p = lireProgression();
    var ancien = p.termines[chapitreId];
    var s = stats || {};
    s.date = Date.now();
    // On garde le meilleur nombre d'indices trouvés
    if (ancien && typeof ancien.indices === 'number' && typeof s.indices === 'number' && ancien.indices > s.indices) {
      s.meilleurIndices = ancien.indices;
    }
    p.termines[chapitreId] = s;
    ecrireProgression(p);
  }

  function estTermine(chapitreId) {
    return !!lireProgression().termines[chapitreId];
  }

  function effacerProgression() { effacerBrut(CLE_PROGRESSION); }

  M.sauvegarde = {
    CLE: CLE,
    OPTIONS_DEFAUT: OPTIONS_DEFAUT,
    persistant: !!stockage,
    lirePartie: lirePartie,
    ecrirePartie: ecrirePartie,
    aUnePartie: aUnePartie,
    effacerPartie: effacerPartie,
    lireOptions: lireOptions,
    ecrireOptions: ecrireOptions,
    lireProgression: lireProgression,
    marquerTermine: marquerTermine,
    estTermine: estTermine,
    effacerProgression: effacerProgression
  };
})();
