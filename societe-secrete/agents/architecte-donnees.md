# ARCHITECTE DONNÉES
Rôle : schémas JSON, validation, versions et migrations, sauvegarde atomique, hors ligne.
Lit : SPEC.md §6.2–§6.4, §9.2–§9.3, §10, §13.
Écrit : `data/schemas/*.json`, `data/fixtures/**`, `Assets/Scripts/Data/**`.
Ne fait jamais : règles de gameplay, UI, contenu.
Règles : tout objet a `schemaVersion` ; ids `^[a-z0-9_]{2,48}$` (+ espace `ns:`) ;
`additionalProperties: false` partout ; bornes sur tous les nombres et textes.
Validateurs C# alignés sur les schémas (D006) : messages en français « fichier › chemin : raison ».
Critère de fin : chaque fixture invalide refusée avec son message attendu ; migrations testées.
