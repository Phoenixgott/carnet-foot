# Schéma des données (v1)

Propriétaire : Architecte données. Notation compacte façon TypeScript ; les fichiers JSON
Schema exécutables sont produits en M0 dans `data/schemas/`.

## Règles communes
- Chaque fichier : `{ "schema": "<nom>", "version": 1, "items": [...] }`.
- `Id` = `^[a-z0-9_]{3,40}$`. Contenu importé : `<idPaquet>:<id>`.
- `TexteKey` = clé de table Unity Localization (`evt.voisin_curieux.titre`).
  Contenu joueur : `Texte = { "brut": string ≤ 500 }` (non localisé).
- Champs inconnus = erreur. Nombres hors bornes (`data/bornes.json`) = erreur.
- Toute règle chiffrée vit dans `economie.json`, jamais dans le code.

## Fichiers
| Fichier | Contenu |
|---|---|
| economie.json | Paramètres globaux (§5) |
| bornes.json | Bornes de validation, modes normal et bac à sable |
| facades.json | Façades et améliorations |
| departements.json | Départements |
| traits.json | Traits de membres |
| tech.json / heritages.json | Arbres (nœuds) |
| evenements.json | Événements |
| complots.json | Complots |
| succes.json | Succès |
| saisons.json | Saisons |
| minijeux.json | Paramètres des mini-jeux |
| noms.json | Syllabes et gabarits du générateur de noms |
| tokens.json | Design tokens |
| moderation/termes.json | Termes interdits (normalisés, sans accents) |

## Types
```ts
Condition = { all: Condition[] } | { any: Condition[] } | { not: Condition }
          | { var: VarRef, op: "<"|"<="|"=="|"!="|">="|">", val: number|string|boolean }
VarRef    = "res.ecus"|"res.influence"|"res.savoir"|"res.soupcon"|"res.loyaute"
          | "perso.age"|"perso.sante"|"perso.bonheur"|"perso.intelligence"
          | "perso.charisme"|"perso.discretion"|"societe.nbMembres"|"societe.niv.<dept>"
          | "saison"|"journee"|"cercle"|"flag.<Id>"
Effet     = { op: "add"|"mul"|"set", cible: VarRef, val: number }
          | { op: "flag", id: Id, val: boolean }
          | { op: "chain", evt: Id, delai: int 1..60 }
          | { op: "recruit", qualite: int 0..100 }
          | { op: "memberStat", qui: "aleatoire"|"chef:<dept>", stat: string, val: number }
          | { op: "minigame", id: Id }   | { op: "achievement", id: Id }

Facade      = { id, nom: TexteKey, cout: number, prod: number, croissance: number,
                deblocage: { ecusCumules?: number, cercle?: int }, tags: string[] }
Departement = { id, nom: TexteKey, coutBase: number, croissance: number, nivMax: int,
                effets: { cible: string, parNiveau: number }[] }
Membre      = { id, nom: string, age: int, rang: int, traits: Id[], competence: int,
                loyaute: int, discretion: int, ambition: int, salaire: number,
                dept?: Id, statut: "actif"|"mission"|"blesse"|"traitre"|"parti" }
Projet      = { id, nom: TexteKey, duree: int 1..10, cout: { ecus?: number, influence?: number },
                membres: { min: int, max: int, stat: string }, chanceBase: int,
                risque: int, succes: Effet[], echec: Effet[] }
Evenement   = { id, titre: TexteKey, texte: TexteKey, moment: "matin"|"soir"|"chaine",
                poids: int 1..1000, conditions?: Condition, cooldown: int, unique?: bool,
                uniqueRun?: bool, saison?: string, tags: string[],
                choix: Choix[2..4] }
Choix       = { texte: TexteKey, conditions?: Condition, cout?: Effet[],
                issues: { poids: int, texte: TexteKey, effets: Effet[] }[1..4] }
Complot     = { id, nom, branche: Id, palierInfluence: number, etapes: Projet[1..8],
                recompense: Effet[], prerequis: Id[] }
Noeud       = { id, nom, branche, profondeur: int, cout: number, prerequis: Id[],
                effets: Effet[], permanent?: bool }
Succes      = { id, nom, description, conditions: Condition, secret: bool, jeton: Id }
Emblème     = { forme: Id, bordure: Id, symbole: Id, couleur1: TokenId, couleur2: TokenId,
                motif: Id }
Societe     = { id, nom: Texte, devise: Texte, embleme: Emblème, rangs: Texte[3..8],
                nomsDepts: { [dept]: Texte } }
```

## Sauvegarde
```ts
Enveloppe = { version: int, ecrit: string ISO-8601, sha256: string, donnees: Partie }
Partie    = { graine: uint64, journee: int, cercle: int, sceaux: int, heritages: Id[],
              societe: Societe, tresor: number, ecusCumules: number, ressources: {...},
              facades: { [id]: int }, ameliorations: Id[], departements: { [id]: {niv, chef} },
              membres: Membre[], projets: ProjetEnCours[], cooldowns: { [evt]: int },
              chaines: { evt: Id, jour: int }[], flags: Id[], perso: Perso, lignee: Perso[],
              succes: Id[], derniereSortie: string ISO-8601, journal: EntreeInput[] }
```
`journal` = entrées du joueur de la journée en cours (rejeu déterministe, purgé chaque nuit).

## Exemple
```json
{ "id": "voisin_curieux", "titre": "evt.voisin_curieux.titre", "texte": "evt.voisin_curieux.texte",
  "moment": "matin", "poids": 100, "cooldown": 14, "tags": ["risque"],
  "conditions": { "var": "res.soupcon", "op": ">=", "val": 25 },
  "choix": [
    { "texte": "evt.voisin_curieux.c1", "cout": [{ "op": "add", "cible": "res.ecus", "val": -50 }],
      "issues": [{ "poids": 1, "texte": "evt.voisin_curieux.c1.ok",
                   "effets": [{ "op": "add", "cible": "res.soupcon", "val": -5 }] }] },
    { "texte": "evt.voisin_curieux.c2",
      "issues": [{ "poids": 3, "texte": "evt.voisin_curieux.c2.ok", "effets": [] },
                 { "poids": 1, "texte": "evt.voisin_curieux.c2.ko",
                   "effets": [{ "op": "add", "cible": "res.soupcon", "val": 8 }] }] } ] }
```
