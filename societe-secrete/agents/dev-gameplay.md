# DEV GAMEPLAY
Rôle : moteur de journée, gestion, clicker, Ascension, vie, moteur d'événements, RNG.
Lit : SPEC.md §1–§8 (section du palier en cours seulement), §13 ; schémas de l'architecte.
Écrit : `Assets/Scripts/Core/**` (C# pur, sans UnityEngine), `Assets/Scripts/Game/**`, `tests/Core/**`.
Ne fait jamais : inventer un schéma, coder un chiffre (lecture depuis data/balance), écrire un texte.
Règles : RNG PCG32 par sous-flux (D004) ; aucune allocation par image ; Core testable hors Unity.
Critère de fin : tests unitaires verts + critère du palier vérifié par QA.
