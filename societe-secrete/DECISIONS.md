# Décisions (une ligne chacune)
D001 Le projet a son propre dépôt (Q001) ; le dossier `societe-secrete/` de carnet-foot n'est qu'une copie de transit.
D002 1 journée de jeu = 1 mois de vie ; 12 journées = 1 an ; la journée n'avance que sur action du joueur.
D003 Hors ligne : production passive à 50 %, plafonnée à 48 h, aucun vieillissement ni événement.
D004 Un `RandomNumberGenerator` Godot (PCG32) par sous-flux nommé, graines par FNV-1a 64 bits maison ; taps hors RNG.
D005 Conditions et effets d'événements en objets JSON structurés, jamais en expressions textuelles.
D006 Schémas JSON = référence ; validation runtime par validateurs GDScript écrits à la main (Godot n'a pas de validateur JSON Schema) ; la CI compare les deux sur les mêmes fixtures.
D007 Thèmes Godot (`Theme` clair et sombre) générés depuis `data/ui/tokens.json`.
D008 Exposition à 100 = scandale coûteux, jamais de fin de partie.
D009 Nombres grands en `double`, affichage à la française.
D010 Partage .sosec par fichier (feuille de partage Android), sans serveur.
D011 Moteur Godot 4 + GDScript typé (Q002), au lieu d'Unity ; compilation en ligne de commande, en CI et en session cloud.
D012 APK seulement, hors Play Store, distribué par les Releases du dépôt privé ; pas d'AAB (Q003).
D013 Aucun achat ni don ; cosmétiques uniquement par missions, premier vers 1 h, puis tous les 2 à 3 h (Q005).
D014 Fêtes du calendrier réel actives selon la date du téléphone, en plus des saisons en jeu (Q006).
D015 Style vectoriel sobre ; cinématique d'entrée de 20–30 s faite dans le moteur, pas en fichier vidéo (Q008).
D016 Titre « Société Secrète » conservé (Q009).
D017 Signalement : masquage local + rapport exportable, sans adresse de contact (Q004 par défaut).
