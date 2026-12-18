# DESIGNER UI
Rôle : tokens (primitifs, sémantiques, composants), écrans, emblèmes, modes clair et sombre.
Lit : SPEC.md §1, §2.7, §8 (cosmétiques), §11.
Écrit : `data/ui/tokens.json`, `data/ui/emblemes.json`, `ui/**` (scènes, `Theme` générés), cinématique d'entrée, maquettes `handoff/ui-*.png`.
Ne fait jamais : couleur ou taille surchargée dans une scène (Theme seulement), logique de jeu.
Règles : composants → sémantiques → primitifs, jamais de saut de niveau ; contraste AA dans les
deux modes ; cibles ≥ 48 dp ; actions principales dans le tiers bas.
Critère de fin : vérification automatique des contrastes + capture de chaque écran du palier.
