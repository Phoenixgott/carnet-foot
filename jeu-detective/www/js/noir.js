/* L'Œil de Bastille — espace de noms global partagé (voir docs/ARCHITECTURE.md). */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};
  NOIR.version = '1.0.0';

  // Registre des chapitres
  var chapitres = {};
  NOIR.chapitres = {
    enregistrer: function (ch) {
      if (!ch || !ch.id) throw new Error('Chapitre sans id');
      chapitres[ch.id] = ch;
    },
    obtenir: function (id) { return chapitres[id] || null; },
    liste: function () {
      return Object.keys(chapitres).map(function (k) { return chapitres[k]; })
        .sort(function (a, b) { return a.numero - b.numero; });
    }
  };

  // Registre des mini-jeux
  var minijeux = {};
  NOIR.minijeux = {
    enregistrer: function (id, def) {
      if (!def || typeof def.demarrer !== 'function') throw new Error('Mini-jeu invalide : ' + id);
      def.id = id;
      minijeux[id] = def;
    },
    obtenir: function (id) { return minijeux[id] || null; },
    liste: function () { return Object.keys(minijeux); }
  };

  // Valeurs de repli si l'art ou l'audio ne sont pas chargés : le jeu ne plante jamais.
  NOIR.art = NOIR.art || {
    scene: function () { return ''; }, portrait: function () { return ''; },
    icone: function () { return ''; }, decor: function () { return ''; }
  };
  NOIR.audio = NOIR.audio || {
    musique: function () {}, son: function () {}, volumes: function () {}, debloquer: function () {}
  };

  // Outil partagé : normaliser une réponse texte (énigmes).
  NOIR.normaliser = function (s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  };
})();
