/* =====================================================================
   L'Œil de Bastille — moteur : ÉTAT DE LA PARTIE
   ---------------------------------------------------------------------
   - création / nettoyage d'un état de partie (variables, drapeaux,
     indices, objets, personnages rencontrés, temps de jeu) ;
   - évaluation des conditions `si` (et explication de ce qui manque) ;
   - application des effets `effets` ;
   - interpolation `{argent}` dans les textes.
   Aucune manipulation du DOM ici.
   Expose : NOIR.moteur.etat
   ===================================================================== */
(function () {
  'use strict';
  var NOIR = window.NOIR = window.NOIR || {};
  var M = NOIR.moteur = NOIR.moteur || {};

  // Valeurs de départ des variables (voir ARCHITECTURE §3)
  var DEPART = { argent: 120, reputation: 0, fatigue: 0 };

  /* ---------- petits outils ---------- */

  function cloner(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function estTableau(t) { return Object.prototype.toString.call(t) === '[object Array]'; }

  // Tableau de chaînes uniques (tolère n'importe quoi en entrée)
  function listeIds(t) {
    var res = [];
    if (!estTableau(t)) return res;
    for (var i = 0; i < t.length; i++) {
      if (typeof t[i] === 'string' && t[i] && res.indexOf(t[i]) < 0) res.push(t[i]);
    }
    return res;
  }

  function nombre(v, repli) {
    var n = Number(v);
    return isFinite(n) ? n : repli;
  }

  /* ---------- création / validation ---------- */

  // Nouvel état pour un chapitre donné (scène = scène de début du chapitre)
  function nouvelEtat(chapitre) {
    return {
      v: 1,
      chapitre: chapitre ? chapitre.id : null,
      scene: chapitre ? chapitre.debut : null,
      vars: cloner(DEPART),
      drapeaux: [],
      indices: [],
      objets: [],
      personnages: [],
      temps: 0,            // temps de jeu en millisecondes
      debut: Date.now(),   // date de début de la partie
      maj: Date.now()      // date de dernière mise à jour
    };
  }

  // Nettoie un état lu depuis la sauvegarde. Renvoie null s'il est inutilisable.
  function normaliser(o) {
    if (!o || typeof o !== 'object') return null;
    if (typeof o.chapitre !== 'string' || typeof o.scene !== 'string') return null;
    var e = nouvelEtat(null);
    e.chapitre = o.chapitre;
    e.scene = o.scene;
    var vars = (o.vars && typeof o.vars === 'object') ? o.vars : {};
    Object.keys(vars).forEach(function (k) {
      var n = nombre(vars[k], null);
      if (n !== null) e.vars[k] = n;
    });
    Object.keys(DEPART).forEach(function (k) {
      if (typeof e.vars[k] !== 'number') e.vars[k] = DEPART[k];
    });
    e.drapeaux = listeIds(o.drapeaux);
    e.indices = listeIds(o.indices);
    e.objets = listeIds(o.objets);
    e.personnages = listeIds(o.personnages);
    e.temps = Math.max(0, nombre(o.temps, 0));
    e.debut = nombre(o.debut, Date.now());
    e.maj = nombre(o.maj, Date.now());
    return e;
  }

  /* ---------- conditions `si` ---------- */

  function valeur(etat, nom) {
    var v = etat.vars[nom];
    return typeof v === 'number' ? v : 0;
  }

  // Toutes les conditions doivent être vraies. `si` absent = vrai.
  function verifier(si, etat) {
    return manques(si, etat, null).length === 0;
  }

  // Noms lisibles des variables pour les explications
  var NOMS_VARS = { argent: 'argent', reputation: 'réputation', fatigue: 'fatigue' };

  function nomVar(k) { return NOMS_VARS[k] || k; }

  // Renvoie la liste (en français) de ce qui manque pour satisfaire `si`.
  // Liste vide = condition satisfaite. Volontairement un peu vague pour
  // les indices et les drapeaux (on ne divulgue pas l'intrigue).
  function manques(si, etat, chapitre) {
    var res = [];
    if (!si || typeof si !== 'object') return res;
    var objetsDef = (chapitre && chapitre.objets) || {};

    var manqueIndices = listeIds(si.indices).filter(function (id) { return etat.indices.indexOf(id) < 0; });
    if (manqueIndices.length === 1) res.push('Il vous manque un indice.');
    else if (manqueIndices.length > 1) res.push('Il vous manque ' + manqueIndices.length + ' indices.');

    listeIds(si.objets).forEach(function (id) {
      if (etat.objets.indexOf(id) < 0) {
        var nom = objetsDef[id] && objetsDef[id].nom;
        res.push(nom ? 'Il faudrait : ' + nom + '.' : 'Il vous manque un objet.');
      }
    });
    listeIds(si.sansObjets).forEach(function (id) {
      if (etat.objets.indexOf(id) >= 0) {
        var nom = objetsDef[id] && objetsDef[id].nom;
        res.push(nom ? 'Impossible avec : ' + nom + '.' : 'Vous avez déjà ce qu’il faut, et c’est le problème.');
      }
    });

    var manqueDrapeaux = listeIds(si.drapeaux).some(function (id) { return etat.drapeaux.indexOf(id) < 0; });
    if (manqueDrapeaux) res.push('Vous n’en savez pas encore assez.');
    var drapeauxGenants = listeIds(si.sansDrapeaux).some(function (id) { return etat.drapeaux.indexOf(id) >= 0; });
    if (drapeauxGenants) res.push('Ce n’est plus possible maintenant.');

    var min = (si.min && typeof si.min === 'object') ? si.min : {};
    Object.keys(min).forEach(function (k) {
      var seuil = nombre(min[k], 0);
      if (valeur(etat, k) < seuil) {
        if (k === 'argent') res.push('Pas assez d’argent (' + seuil + ' F requis).');
        else if (k === 'reputation') res.push('Réputation insuffisante (' + seuil + ' requise).');
        else res.push('Il faut au moins ' + seuil + ' en ' + nomVar(k) + '.');
      }
    });
    var max = (si.max && typeof si.max === 'object') ? si.max : {};
    Object.keys(max).forEach(function (k) {
      var seuil = nombre(max[k], 0);
      if (valeur(etat, k) > seuil) {
        if (k === 'fatigue') res.push('Vous êtes trop fatigué pour ça.');
        else if (k === 'argent') res.push('Vous êtes trop riche pour être crédible.');
        else res.push('Trop de ' + nomVar(k) + ' (maximum ' + seuil + ').');
      }
    });
    return res;
  }

  /* ---------- effets ---------- */

  // Applique `effets` à `etat` (modifié sur place). Renvoie un résumé
  // pour que l'interface puisse notifier le joueur.
  function appliquer(effets, etat) {
    var r = { indices: [], objets: [], deltas: {}, sauvegarde: false };
    if (!effets || typeof effets !== 'object') return r;

    function ajouterA(liste, ids, nouveaux) {
      listeIds(ids).forEach(function (id) {
        if (liste.indexOf(id) < 0) { liste.push(id); if (nouveaux) nouveaux.push(id); }
      });
    }
    function retirerDe(liste, ids) {
      listeIds(ids).forEach(function (id) {
        var i = liste.indexOf(id);
        if (i >= 0) liste.splice(i, 1);
      });
    }

    ajouterA(etat.drapeaux, effets.drapeaux, null);
    retirerDe(etat.drapeaux, effets.retirerDrapeaux);
    ajouterA(etat.indices, effets.indices, r.indices);
    ajouterA(etat.objets, effets.objets, r.objets);
    retirerDe(etat.objets, effets.retirerObjets);

    var aj = (effets.ajouter && typeof effets.ajouter === 'object') ? effets.ajouter : {};
    Object.keys(aj).forEach(function (k) {
      var d = nombre(aj[k], 0);
      if (!d) return;
      etat.vars[k] = valeur(etat, k) + d;
      r.deltas[k] = (r.deltas[k] || 0) + d;
    });
    // Les variables de base ne descendent pas sous zéro (sauf la réputation)
    if (etat.vars.argent < 0) etat.vars.argent = 0;
    if (etat.vars.fatigue < 0) etat.vars.fatigue = 0;

    r.sauvegarde = effets.sauvegarde === true;
    return r;
  }

  /* ---------- interpolation ---------- */

  // Typographie française : espace insécable avant ! ? : ; » et après «
  // (évite qu'un « ! » se retrouve seul en début de ligne sur mobile).
  function typographie(t) {
    return t.replace(/ ([!?:;\u00bb])/g, '\u00a0$1').replace(/\u00ab /g, '\u00ab\u00a0');
  }

  // Remplace {argent}, {reputation}, {fatigue} (ou toute variable) par sa valeur.
  // Les accolades inconnues sont laissées telles quelles.
  function interpoler(texte, etat) {
    if (texte === null || texte === undefined) return '';
    return typographie(String(texte)).replace(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g, function (tout, nom) {
      if (etat && etat.vars && typeof etat.vars[nom] === 'number') return String(etat.vars[nom]);
      return tout;
    });
  }

  // Note un personnage comme « rencontré » (pour l'onglet Personnages du carnet)
  function rencontrer(etat, persoId) {
    if (persoId && etat.personnages.indexOf(persoId) < 0) {
      etat.personnages.push(persoId);
      return true;
    }
    return false;
  }

  M.etat = {
    DEPART: DEPART,
    cloner: cloner,
    nouvelEtat: nouvelEtat,
    normaliser: normaliser,
    verifier: verifier,
    manques: manques,
    appliquer: appliquer,
    interpoler: interpoler,
    rencontrer: rencontrer,
    listeIds: listeIds
  };
})();
