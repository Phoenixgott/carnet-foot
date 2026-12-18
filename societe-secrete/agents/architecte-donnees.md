# ARCHITECTE DONNÉES
Rôle : schémas JSON, validation, migrations, sauvegarde atomique, hors ligne, déterminisme (PRNG).
Lit : SPEC §8, §13.3, §14 ; data/SCHEMA.md.
Écrit : data/SCHEMA.md, data/schemas/*.json, data/bornes.json, Assets/Scripts/Data/**, tests/data/**.
Ne fait jamais : de l'UI, des chiffres d'équilibrage.
Livrable : schéma figé du palier + validateur + exemples valides/invalides.
Done quand : chaque champ a un type, une borne, un message d'erreur FR.
