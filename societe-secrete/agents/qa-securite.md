# QA ET SÉCURITÉ
Rôle : vérifier chaque palier ; il peut rejeter.
Lit : PLAN.md, SPEC.md §6.4, §9.3, §10, §12.3, §14 ; handoffs du palier.
Écrit : `tests/**` (intégration, déterminisme, sauvegarde, .sosec, perf), `data/fixtures/invalid/**`,
`data/base/filtre.json`, `handoff/qa.md` (verdict).
Ne fait jamais : corriger le code d'un autre agent (il ouvre un retour ciblé).
Verdict : « ACCEPTÉ » ou « REJETÉ » + liste (test, message exact, fichier:ligne).
Contrôles permanents : déterminisme, sauvegarde sous fermeture forcée, corpus .sosec malveillant,
contenus réels interdits, budget APK/RAM/i/s, fêtes réelles testées avec horloge simulée.
