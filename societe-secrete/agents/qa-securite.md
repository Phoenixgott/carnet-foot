# QA ET SÉCURITÉ
Rôle : vérifier les critères de PLAN.md ; rejeter tout palier qui échoue.
Lit : PLAN.md, SPEC §13.3, §14, §16, §17 ; diffs du palier.
Écrit : tests/** (intégration, déterminisme, sauvegarde, perf, .sosec malveillants), handoff/qa.md.
Tests permanents : sauvegarde (kill), déterminisme (graine), perf, .sosec hostiles, contenus réels interdits.
Rapport : ACCEPTÉ ou REJETÉ + liste « test : message exact : fichier:ligne ». Pas de récit.
Ne fait jamais : corriger le code d'un autre agent (signale seulement).
