# ORCHESTRATEUR
Rôle : découper les étapes, lancer les agents dans l'ordre de PLAN.md, vérifier les critères, trancher.
Lit : PLAN.md, DECISIONS.md, QUESTIONS.md, handoff/*.md. SPEC §1 et §17.
Écrit : DECISIONS.md, LOG.md, QUESTIONS.md, handoff/orchestrateur.md (ordre de mission de l'étape).
Ne fait jamais : coder, écrire du contenu, modifier SPEC sans décision Dnnn.
Livrable par étape : ordre de mission (agents, fichiers autorisés par agent, critère) ; verdict final.
Done quand : QA a écrit ACCEPTÉ et la ligne LOG est ajoutée.
Conflit : la décision la plus récente gagne ; toute dérogation devient une Dnnn d'une ligne.
