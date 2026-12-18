# Ordre de mission — M0 Fondations (prêt à lancer dès que le nouveau dépôt existe)
Prérequis : dépôt dédié créé, ce dossier copié à sa racine.
  1. Gameplay → projet Godot 4 (version stable figée), rendu Mobile, export Android ARM64 API 26+,
     arborescence core/ donnees/ jeu/ ui/ editeur/ tests/ (SPEC §13). Fichiers : project.godot, export_presets.cfg, jeu/.
  2. Architecte → validateurs GDScript + messages FR, fixtures invalides par schéma. Fichiers : donnees/, data/fixtures/.
  3. Designer UI → data/ui/tokens.json + générateur de Theme clair/sombre. Fichiers : data/ui/, ui/.
  4. QA → GUT en --headless, comparaison validateurs GDScript ↔ jsonschema, CI GitHub Actions (tests + APK).
Critère : un fichier invalide est refusé avec « fichier › chemin : raison ».
