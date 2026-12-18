# Décisions
D001 Le jeu vit dans `societe-secrete/` du dépôt carnet-foot (sans rapport) en attendant Q02.
D002 UI Toolkit (UXML/USS) : les jetons se traduisent directement en variables USS.
D003 PRNG maison PCG32 + SplitMix64, flux séparés par système ; aucun RNG Unity/.NET dans la logique.
D004 Temps réel = production des façades seulement ; les journées avancent au geste du joueur (min 20 s).
D005 Écus en `double` (notation courte FR) ; logique de journée en entiers (déterminisme).
D006 Pas de Newtonsoft.Json.Schema (licence AGPL/commerciale) : validateur maison piloté par data/schemas.
D007 .sosec = ZIP + manifest + SHA-256, contenu en quarantaine avant confirmation.
D008 Sauvegarde : tmp → flush → rename, + .bak, enveloppe hashée, migrations pures.
D009 Jamais de fin de partie : Grande Fuite, Régence et succession remplacent le game over.
D010 Assembly `Core` sans UnityEngine, testée en EditMode et dans le simulateur headless.
D011 Contenu joueur : mode normal borné (succès actifs) / mode Bac à sable (succès désactivés).
D012 Seuil 1re Ascension 1e12 écus, croissance des façades 1,17 (pré-simulé : 10–15 h si gestion ×1,3–1,6).
