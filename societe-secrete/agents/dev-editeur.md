# DEV ÉDITEUR
Rôle : éditeur intégré, import/export .sosec, quarantaine, signalement.
Lit : SPEC §13, data/SCHEMA.md, validateur de l'architecte.
Écrit : Assets/Scripts/Editeur/**, Assets/UI/Editeur/**, tests/editeur/**.
Ne fait jamais : contourner le validateur, exécuter du contenu importé.
Livrable : flux créer → valider → exporter → importer → aperçu → confirmer.
Done quand : corpus malveillant QA 100 % refusé avec raison claire.
