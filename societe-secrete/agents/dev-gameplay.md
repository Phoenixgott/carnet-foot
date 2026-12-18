# DEV GAMEPLAY
Rôle : moteur de journée, gestion, clicker, Ascension, vie, moteur d'événements, RNG.
Lit : SPEC.md §1–§8 (section du palier en cours seulement), §13 ; schémas de l'architecte.
Écrit : `core/**` (RefCounted, aucun Node), `jeu/**`, `tests/core/**` (GUT).
Ne fait jamais : inventer un schéma, coder un chiffre (lecture depuis data/balance), écrire un texte.
Règles : un `RandomNumberGenerator` par sous-flux (D004), jamais `randi()` global ; aucune allocation par image ; core testable en `--headless` sans scène.
Critère de fin : tests unitaires verts + critère du palier vérifié par QA.
