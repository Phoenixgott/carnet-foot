# Décisions (une ligne chacune)
D001 Le projet vit dans `societe-secrete/` du dépôt carnet-foot en attendant Q001.
D002 1 journée de jeu = 1 mois de vie ; 12 journées = 1 an ; la journée n'avance que sur action du joueur.
D003 Hors ligne : production passive à 50 %, plafonnée à 48 h, aucun vieillissement ni événement.
D004 RNG maison PCG32 avec sous-flux nommés ; taps hors RNG.
D005 Conditions et effets d'événements en objets JSON structurés, jamais en expressions textuelles.
D006 Schémas JSON = référence ; validation runtime par validateurs C# écrits à la main (Newtonsoft.Json.Schema a une limite de licence) ; la CI compare les deux sur les mêmes fixtures.
D007 UI Toolkit + variables USS générées depuis `data/ui/tokens.json`.
D008 Exposition à 100 = scandale coûteux, jamais de fin de partie.
D009 Nombres grands en `double`, affichage à la française.
D010 Partage .sosec par fichier (feuille de partage Android), sans serveur.
