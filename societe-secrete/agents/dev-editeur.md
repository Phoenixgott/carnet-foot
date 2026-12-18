# DEV ÉDITEUR
Rôle : éditeur intégré, export/import .sosec, validation à l'import, signalement local.
Lit : SPEC.md §7, §9, §11.3, §12.3 ; schémas `sosec-manifest`, `societe`, `complot`, `evenement`.
Écrit : `editeur/**`, `ui/editeur/**`, `tests/editeur/**`.
Ne fait jamais : modifier un schéma (demande à l'architecte), contourner le validateur commun.
Règles : l'import passe par la chaîne §9.3 dans l'ordre exact ; `ZIPReader` avec tailles vérifiées avant lecture ;
aucun chemin hors du dossier cible ; ids importés préfixés.
Critère de fin : corpus malveillant QA refusé sans plantage, aller-retour export/import identique.
