# Ajouter un type d’acte et son métier

Ce guide décrit l’implémentation actuelle du projet Java/APJ. Les sources de
vérité sont l’instantané Oracle
[`structure.sql`](../sql/snapshot/structure.sql) et
[`data.dmp`](../sql/snapshot/data.dmp) (régénérés par
`sql/snapshot/export-snapshot.sh`), les modèles
`backend/src/main/java/commune/` et les décisions de
[`api/POINTS-A-VALIDER-BACKEND.md`](../api/POINTS-A-VALIDER-BACKEND.md).
Les anciens scripts `sql/archive/4-schema.sql` et `sql/archive/5-seed.sql`
sont conservés à titre historique.

> Les références à l’ancienne application C# (`OperationActe.cs`,
> `Saisie.cshtml`, `apresTarif.cshtml`, etc.) sont conservées uniquement comme
> contexte historique. Ces fichiers ne sont pas dans le dépôt et ne doivent pas
> être recherchés ni modifiés ; utiliser les classes Java, les annotations APJ
> et les scripts SQL ci-dessous.

## 1. Distinguer « type d’acte » et « opération métier »

Dans ce projet, ce sont deux niveaux différents :

- **Le type** est une ligne de `TYPE_ACTE` : code stable, nom affiché, tarif, âge/durée et limites de personnes.
- **L’opération** est le comportement partagé par un ou plusieurs types. Elle est définie par `TypeActe.OPERATIONS` et interprétée par `Acte`.

Exemples : deux types distincts peuvent avoir des prix ou des libellés différents tout en utilisant `operation = 'AUTRE'` ou la même opération métier. Ajouter seulement une variante de tarif/libellé/champs ne demande normalement **pas** de nouvelle opération.

À l’inverse, choisir une opération existante n’implémente pas une règle nouvelle. `AUTRE`, par exemple, a des contrôles génériques et aucun effet métier au visa.

## 2. Catalogues et API REST actuels

Les catalogues sont exposés par l’API APJ générique sous `/api/v1/apj/*` :

| Ressource | Modèle Java | Rôle |
|---|---|---|
| `sexes` | `Sexe` | Libellés de sexe ; suppression refusée si une personne le référence. |
| `types-actes` | `TypeActe` | Types d’actes et paramètres métier. |
| `types-actes-champs` | `TypeActeChamp` | Champs configurables par type d’acte (préfixe d’ID `TAC`). |
| `types-actes-necessaires` | `TypeActeNecessaire` | Dépendances entre types (préfixe d’ID `TNE`). |

### `types-actes` (`TypeActe`)

- `id` est un **code métier stable** (par exemple `NAISSANCE`, `CIN`,
  `EXTRAIT_SPECIAL`), obligatoire à la création, limité à 30 caractères et
  déclaré `creationSeule = true`. En modification, fournir `id` produit une
  erreur `"Le champ id n'est pas modifiable."` ; l’omettre est autorisé.
- `nom` est obligatoire (max 255) ; `operation` est obligatoire et doit
  appartenir à la liste `OPERATIONS` / au `CHECK` `typeacte_operation_ck`.
- `prix` ne peut pas être négatif ; `personnesmin` vaut `1` par défaut et doit
  être positif ; `personnesmax > 0` doit être supérieur ou égal à
  `personnesmin`.
- `dureevaliditemois`, `personnesmax` et `ageminimum` sont nullables en base
  mais stockés dans des `int` primitifs avec `0` comme sentinelle. Les getters
  exposent `null` pour `0`. Un champ `int` **absent** en écriture est ignoré
  (défaut ou valeur chargée conservé) ; un `null` JSON **explicite** applique
  le sentinelle `0`, écrit comme `NULL` en SQL. Les valeurs négatives sont
  rejetées pour que `0` reste le sentinelle.
- `ciblepossible` vaut `0` par défaut et n’accepte que `0` ou `1`.
- L’insertion et la mise à jour utilisent un SQL fixe paramétré afin de gérer
  ces `NULL` ; la mise à jour n’inclut jamais `id` dans le `SET`. Les erreurs
  SQL déclenchent un rollback et sont enveloppées en conservant leur cause.
- La suppression est refusée (`409`) si le type est utilisé par un `Acte`, un
  `TypeActeChamp` ou un `TypeActeNecessaire` (comme type mère ou requis).

Ce catalogue ne réalise pas de contrôle croisé `ciblepossible` /
`idactecible` / `designation` : ces règles appartiennent à `Acte` (voir
ci-dessous).

### `types-actes-champs` (`TypeActeChamp`)

- `idtypeacte` doit exister dans `TypeActe` ; `nomchamp` doit appartenir à
  `NOMS_CHAMPS` (`dateevenement`, `idlogement`, `idacteprecedent`,
  `idactecible`, `designation`) ; `obligatoire` doit valoir `0` ou `1`.
- Unicité de `(idtypeacte, nomchamp)`, avec auto-exclusion de la ligne courante
  en modification. La modification revalide la ligne.

### `types-actes-necessaires` (`TypeActeNecessaire`)

- `idtypemere` et `idtyperequis` sont obligatoires, distincts et doivent
  exister dans `TypeActe`.
- Unicité de `(idtypemere, idtyperequis)` avec auto-exclusion en modification
  et refus des cycles (y compris une dépendance vers soi-même). La
  modification revalide la ligne.

### Créer un type via l’API REST

Les CRUD génériques restent disponibles, mais le parcours recommandé pour
configurer un type complet (parent + champs + actes nécessaires) est l’action
agrégée `enregistrer` déclarée sur `TypeActe` avec
`@ApjAction(nom = "enregistrer", type = TypeAction.ENREGISTRER, publiee = false)`.
Elle implémente `ActionAvecCorps` et exécute toutes les validations et écritures
dans une seule transaction.

- Création : `POST /api/v1/apj/types-actes/actions/enregistrer` → `201` avec
  `Location` vers `/api/v1/apj/types-actes/{id}`.
- Modification : `POST /api/v1/apj/types-actes/{id}/actions/enregistrer` → `200`.
  Les collections `champs` et `necessaires` sont **remplacées intégralement**
  (suppression puis recréation dans la même transaction) ; le parent est chargé
  et mis à jour sans accepter `id` dans son corps.

Payload :

```json
{
  "parent": {
    "id": "EXTRAIT_SPECIAL",
    "nom": "Extrait spécial",
    "operation": "AUTRE",
    "prix": 4000,
    "dureevaliditemois": null,
    "personnesmin": 1,
    "personnesmax": 1,
    "ageminimum": null,
    "ciblepossible": 0
  },
  "champs": [
    { "nomchamp": "idlogement", "obligatoire": 1 },
    { "nomchamp": "designation", "obligatoire": 0 }
  ],
  "necessaires": [
    { "idtyperequis": "NAISSANCE" }
  ]
}
```

- `parent` est obligatoire et doit être un objet (en création, `id` est
  obligatoire ; en modification, l’omettre est autorisé).
- `champs` et `necessaires` sont optionnels ; absents, ils valent tableau vide.
- Seules les clés `parent`, `champs`, `necessaires` sont acceptées. Dans chaque
  ligne enfant, seules `nomchamp`/`obligatoire` et `idtyperequis` sont
  acceptées ; `id`, `idtypeacte` et `idtypemere` sont fixés par le serveur.
- Les erreurs sont agrégées dans `application/problem+json` avec des clés
  préfixées : `parent.*`, `champs[i].*`, `necessaires[i].*`, plus les clés de
  structure (`parent`, `champs`, `necessaires`, clé inconnue). Les validations
  métier des modèles (`TypeActe`, `TypeActeChamp`, `TypeActeNecessaire`,
  doublons, cycles, types inexistants) sont renvoyées de la même façon. Une
  erreur sur une ligne tardive annule aussi le parent et les lignes déjà
  traitées (rollback de la connexion).
- Réponse : `{ "parent": {...}, "champs": [...], "necessaires": [...] }`, relue
  depuis la base (les enfants sont triés par `id`).
- L’action est déclarée `publiee = false` : elle n’apparaît pas dans
  `GET /api/v1/apj/metadata` (`types-actes.actions == []`).

Parcours CRUD détaillé si l’on n’utilise pas l’action agrégée :

1. `POST /api/v1/apj/types-actes` avec `id`, `nom`, `operation` et les autres
   paramètres souhaités (`prix`, `dureevaliditemois`, `personnesmin`,
   `personnesmax`, `ageminimum`, `ciblepossible`).
2. Ajouter les champs spécifiques avec `POST /api/v1/apj/types-actes-champs`.
3. Ajouter les dépendances avec `POST /api/v1/apj/types-actes-necessaires`.
4. Pour modifier un type, utiliser `PUT /api/v1/apj/types-actes/{id}` **sans**
   `id` dans le corps.

### Écran Angular dédié

Le parcours est disponible dans l’interface sans ajouter de dépendance UI :

- `/apj/types-actes/nouvelle` : création d’un type avec le formulaire parent
  (`ApjFormulaireComponent` surchargé par `type-acte.meta.ts`) et les sections
  « Champs configurés » et « Actes nécessaires » ;
- `/apj/types-actes/:id/modifier` : même écran en modification, préchargé avec
  le parent et les enfants existants ;
- la fiche et la liste restent sur les routes génériques `/apj/types-actes...`.
  Les routes dédiées sont déclarées avant les routes génériques et protégées
  par `apjProtectedResourceGuard` (`data.apjResource = 'types-actes'`).

Le composant `TypeActePageComponent` s’appuie sur les métadonnées backend
(`GET /api/v1/apj/metadata`), charge les options `nomchamp` depuis les
métadonnées de `types-actes-champs` (repli sur `typeActeChampNoms`) et les types
disponibles via la recherche paginée de `types-actes`. Il valide localement
lignes vides, doublons et auto-dépendance avant d’appeler
`ApjResourceService.executerAction(meta, 'enregistrer', payload, id)`. Les
erreurs serveur sont réparties vers les champs du parent (`parent.*`), les
cartes de ligne (`champs[i]`, `necessaires[i]`) ou le bloc global ; après succès
il redirige vers `/apj/types-actes/{id}`. Le menu « Types d’actes » se trouve
dans le groupe **Actes** (aux côtés de « Saisie d’acte » et « Registre des
actes ») ; les ressources techniques `types-actes-champs` et
`types-actes-necessaires` restent dans **Référentiels**. Aucun appel HTTP direct
n’est fait dans le composant : le service APJ et le moteur de formulaire
gèrent les requêtes et les surcharges.

Pour la recette API, `backend/test-api.sh` couvre création, modification avec
remplacement des enfants, validations indexées, rollback et absence de
`enregistrer` dans `/metadata`.

### En SQL, pour les références/jeux de données

Le schéma courant est décrit dans l’instantané
[`structure.sql`](../sql/snapshot/structure.sql), et les données de
démonstration dans [`data.dmp`](../sql/snapshot/data.dmp). Les anciens scripts
[`4-schema.sql`](../sql/archive/4-schema.sql) et
[`5-seed.sql`](../sql/archive/5-seed.sql) sont conservés à titre historique.
Exemple de type sans effet métier particulier, avec logement obligatoire :

```sql
INSERT INTO TYPE_ACTE
  (id, nom, prix, dureevaliditemois, operation, personnesmin, personnesmax, ageminimum, ciblepossible)
VALUES
  ('EXTRAIT_SPECIAL', 'Extrait spécial', 4000, NULL, 'AUTRE', 1, 1, NULL, 0);

INSERT INTO TYPE_ACTE_CHAMP (id, idtypeacte, nomchamp, obligatoire)
VALUES ('TAC014', 'EXTRAIT_SPECIAL', 'idlogement', 1);
```

Les champs configurables autorisés actuellement sont :

| `nomchamp` | Utilisation typique |
|---|---|
| `dateevenement` | Date du fait / événement |
| `idlogement` | Logement concerné ou destination |
| `idacteprecedent` | Chaînage vers un acte antérieur |
| `idactecible` | Acte visé par certification/légalisation |
| `designation` | Désignation libre, notamment sans cible |

`TYPE_ACTE_CHAMP.id` et `TYPE_ACTE_NECESSAIRE.id` sont des clés texte. Pour un
ajout aux seeds, attribuer un identifiant unique dans le jeu (ou utiliser la
séquence/fonction prévue par le schéma lors d’une insertion applicative) ; ne
pas réutiliser un code `TAC…` / `TNE…` existant. Les scripts Oracle utilisent
les noms de colonnes sans underscore.

Insérer les lignes nécessaires via l’API (`POST /api/v1/apj/types-actes` et
`types-actes-champs`) ou directement dans la base, puis régénérer l’instantané
avec `./sql/snapshot/export-snapshot.sh`. Une ligne créée seulement dans une
base locale sans régénération de l’instantané ne sera pas reproduite lors
d’une restauration.

### Règles des champs spécifiques dans `Acte`

- `Acte.verifierChampsType(TypeActe, Connection)` parcourt les lignes
  `TYPE_ACTE_CHAMP` du type : chaque champ marqué `obligatoire = 1` doit être
  renseigné, et les champs spécifiques non configurés sont effacés avant
  enregistrement (création et modification). Le jeu de démonstration configure
  notamment `designation` et `idlogement` facultatifs pour `AUTRE`.
- Les règles de cible (`idactecible`, `designation`, `ciblepossible`) sont
  contrôlées dans `Acte` lors de la préparation et de la validation de l’acte
  (`preparerDepuisCible`, `validerDocument`, `appliquerCible`), pas dans le
  catalogue `TypeActeChamp` ni dans `TypeActe.controler`.
- L’API générique n’accepte en écriture que les champs annotés
  `@ApjChamp(ecriture = true)` ; un champ non déclaré est refusé. Un champ
  spécifique déclaré dans l’API mais absent de `TYPE_ACTE_CHAMP` pour le type
  est accepté puis effacé par `Acte.verifierChampsType`.

## 3. Ajouter une nouvelle opération métier

Une opération nouvelle touche plusieurs couches ; l’ajouter seulement dans la
base est insuffisant.

### Étape A — préciser la règle avant le code

Définir explicitement :

- combien de personnes sont concernées et leurs rôles implicites ;
- quelles informations spécifiques sont requises ;
- les préconditions à contrôler à la création, puis à revérifier au visa ;
- les changements qui ne doivent arriver **qu’au visa** ;
- la transaction complète, y compris les tables concernées ;
- le comportement en modification/suppression d’un brouillon et le caractère définitif ou non du visa ;
- les avertissements ou données dérivées à afficher.

Préciser si l’opération peut être réutilisée par plusieurs codes de type. Les
règles qui dépendent du type (tarif, âge, cardinalité, champs) devraient rester
dans la configuration quand c’est suffisant, plutôt que d’être codées avec un
`id` de type en dur.

### Étape B — déclarer l’opération dans le code Java

1. Ajouter la valeur dans `TypeActe.OPERATIONS` et dans la contrainte `CHECK`
   `typeacte_operation_ck` du schéma (voir `sql/snapshot/structure.sql` ;
   référence historique `sql/archive/4-schema.sql`), ainsi que dans le type
   TypeScript correspondant si l’UI doit la proposer.
2. Vérifier que `TypeActe.controler(Connection)` reconnaît la nouvelle valeur
   et que les seeds SQL restent cohérents.
3. Ne pas se contenter d’un nouveau code de type dans `TYPE_ACTE` si le
   comportement doit changer : l’opération doit aussi être traitée par `Acte`.

### Étape C — ajouter les règles dans `Acte`

Le point principal est `backend/src/main/java/commune/Acte.java` :

- `controler(Connection)` : contrôles de création du brouillon (type,
  nombre de personnes, demandeur, commune, champs obligatoires, préconditions
  initiales) ;
- `controlerUpdate(Connection)` : contrôles avant le visa (état encore créé,
  préconditions revérifiées, effets métier) ;
- `verifierChampsType`, `preparerDepuisCible`, `validerDocument` : champs
  configurés et règles de cible ;
- `createObject` : création transactionnelle du brouillon et des actes requis
  ou liés (déménagement du conjoint, `TYPE_ACTE_NECESSAIRE`) ;
- `controlerDelete` / `controlerAnnulationVisa` : protections du cycle de vie.

Le visa doit garder le modèle existant : relire l’acte, le verrouiller
(`FOR UPDATE`), vérifier qu’il est encore créé, revalider les préconditions,
appliquer les effets puis changer l’état dans **la même transaction**. Ne pas
appliquer les effets métier lors du simple INSERT.

Vérifier également les méthodes spécialisées déjà dépendantes d’opérations :
création automatique de naissance, types requis, chaîne CIN, cible
certification/légalisation, décès, mariage/divorce, résidence, déménagement.
L’ajout d’une opération peut devoir être pris en compte dans les règles
transversales (personne décédée, cardinalité, cibles ou documents requis).

### Étape D — étendre l’interface seulement si nécessaire

Le frontend Angular possède le moteur générique APJ et le pilote maître/détail
Acte (`acte.meta.ts`). L’écran de saisie dédié aux actes reste à construire
selon l’architecture retenue (**Option B**) détaillée dans
[`frontend/todo-frontend-projet.md`](../frontend/todo-frontend-projet.md) :

- un écran Acte dédié orchestre `TYPE_ACTE`, `TYPE_ACTE_CHAMP` et
  `TYPE_ACTE_NECESSAIRE` ; il compose les briques génériques du moteur
  (`ApjFormFieldComponent`, `ApjChampComponent`, `ApjLookupComponent`,
  `apj-form-helpers`, `apj-master-detail`, `SuiviGenerations`, `ApjPageState`,
  `ApjResourceService`, `sauvegarderMaitreDetail`) ;
- aucun composant n’est créé par type ou opération d’acte et aucun framework de
  schéma dynamique n’est ajouté au core pour l’instant (Option A différée) ;
- `TYPE_ACTE_CHAMP.nomchamp` référence un champ déclaré dans `acte.meta.ts` ;
  la configuration du type décide visibilité et caractère obligatoire, et les
  champs masqués sont exclus du payload ;
- la liste et la fiche Acte restent portées par les routes génériques
  `/apj/:resource...` ; les routes de saisie dédiées
  (`/apj/actes/nouvelle`, `/apj/actes/:id/modifier`) utilisent le guard du
  moteur via `data.apjResource = 'actes'` et sont déclarées avant les routes
  génériques.

L’ancienne page `Saisie.cshtml` est historique et absente du dépôt.

Si la nouvelle opération nécessite :

- un formulaire dédié ou des listes référentielles : étendre la configuration
  `ResourceMeta` / `acte.meta.ts` ou créer un composant Angular spécifique
  réutilisant le moteur (sans dupliquer un formulaire par type) ;
- une validation instantanée, un préremplissage ou une sélection de famille :
  l’ajouter côté Angular **et** refaire le contrôle côté serveur ;
- une nouvelle API pour charger des données : définir une route ou une
  ressource APJ déclarée par annotation dans le backend Java ;
- un affichage spécifique de fiche : créer l’écran Angular correspondant ;
- des modèles de lecture : compléter les classes `…Lib` et vues SQL.

Ne pas dupliquer une règle métier dans `ApjServlet` : mettre les contrôles et
les effets dans `Acte` et les modèles, pour qu’ils soient également appliqués
quand l’opération est déclenchée via l’API générique.

### Étape E — schéma, seeds et vues

Si les champs existants dans `ACTE` et `TYPE_ACTE_CHAMP` suffisent, aucune colonne n’est nécessaire. Ajouter alors le code du type et ses champs dans la base (voir API ci-dessus), puis régénérer l’instantané.

Si le métier requiert une nouvelle donnée persistée :

1. Appliquer la modification de schéma dans la base cible : colonne/table,
   contraintes, index et clés étrangères nécessaires.
2. Respecter Oracle 11g ; ne pas introduire de syntaxe JSON 12c+ ou de valeurs métier calculées par trigger.
3. Mettre à jour les modèles Java et les annotations `@ApjChamp` concernés. Le
   mapping APJ fait correspondre les propriétés aux colonnes ; les noms doivent
   être compatibles.
4. Mettre à jour les vues `_LIB` et classes de lecture lorsqu’elles exposent ces données.
5. Ajouter des données cohérentes en base si nécessaire.
6. Toujours régénérer l’instantané avec `./sql/snapshot/export-snapshot.sh` après une modification de schéma ou de données ; ne pas compter sur une modification faite seulement dans Oracle.

La table `TYPE_ACTE_NECESSAIRE` peut créer des brouillons d’actes requis
automatiquement. `Acte.createObject` détecte les cycles ; ajouter une relation
dans cette table ne remplace pas l’implémentation du métier de l’acte requis.

## 4. Écrans, contrôleurs et actions

En règle générale, un nouveau type ou une nouvelle opération ne doit pas
nécessiter de contrôleur HTTP spécifique : le CRUD et le visa passent par
l’API APJ générique (`save-with-details`, actions explicites `valider` et
`annuler` déclarées par `@ApjAction`). L’écran Acte dédié lit la configuration
du type sans code dédié par type d’acte. `ApjServlet` se limite au routage, à
la lecture JSON et à la traduction des erreurs ; aucune requête SQL métier n’y
est ajoutée.

Une route ou une action dédiée ne se justifie que si le flux ne peut pas être
représenté par le formulaire APJ standard. Toute écriture de plusieurs objets
doit utiliser la même connexion/transaction et annuler l’ensemble en cas
d’erreur.

Ajouter une colonne `ACTE` ne suffit pas : il faut aussi annoter le champ dans
`Acte` (`@ApjChamp` avec `ecriture = true` si modifiable), vérifier les
éventuelles règles dans `controler`/`controlerUpdate`, et mettre à jour les
vues/classes `…Lib` si le champ doit être lu.

## 5. Recette minimale après un changement

Pour chaque nouvelle opération, vérifier au minimum :

1. Le démarrage réussit et le type est lisible via
   `GET /api/v1/apj/types-actes/{id}` ; les seeds SQL référencent une opération
   autorisée par `TypeActe.OPERATIONS` et la contrainte SQL.
2. Le type apparaît dans le CRUD et la saisie ; tarif, bornes, âge et champs
   obligatoires sont conformes.
3. Une saisie incorrecte est refusée côté serveur (`400` avec erreurs par
   champ), même si les contrôles Angular sont contournés.
4. La création produit un brouillon sans effet métier prématuré.
5. Le visa applique les effets et l’état validé ensemble ; une erreur en cours
   de visa annule tous les changements.
6. Les préconditions sont revérifiées au visa après une modification concurrente des données.
7. Modification/suppression d’un brouillon fonctionnent ; un acte visé reste protégé.
8. Les historiques personne/demande, fiche acte, carte et recettes reflètent correctement l’opération.
9. Tester via l’API APJ générique (et l’écran Angular s’il existe) ; vérifier
   les données Oracle après succès et après rollback.
10. Ajouter le cas au jeu de démonstration si utile et consigner le résultat dans [recette.md](recette.md).

## 6. Checklist de fichiers (implémentation Java actuelle)

| Besoin | Fichiers généralement concernés |
|---|---|
| Nouveau code de type, opération existante, tarif/champs | API `/api/v1/apj/types-actes` et `types-actes-champs` (ou base), puis régénération de l’instantané (`sql/snapshot/export-snapshot.sh`) ; référence historique `sql/archive/5-seed.sql` |
| Nouvelle opération | `TypeActe.java` (`OPERATIONS`), `Acte.java`, contrainte `CHECK` du schéma (instantané `sql/snapshot/structure.sql` ; historique `sql/archive/4-schema.sql`), puis régénération de l’instantané |
| Interaction ou validation dynamique | configuration Angular (`features/commune/*.meta.ts`, éventuel composant) et règles serveur dans `Acte` |
| Nouveau champ d’acte | schéma (instantané `sql/snapshot/structure.sql`), champ `@ApjChamp` dans `Acte.java`, vues/classes `…Lib`, et éventuellement `TypeActeChamp.NOMS_CHAMPS` |
| Nouvel effet sur une table existante | `Acte.java` et modèle métier concerné (`Personne.java`, `Residence.java`, `Mariage.java`, etc.) |
| Nouvelle table ou vue | schéma (instantané `sql/snapshot/structure.sql` ; historique `sql/archive/4-schema.sql`), modèle métier/lecture et écrans pertinents, puis régénération de l’instantané |
| Action HTTP spéciale | exceptionnellement `@ApjAction`/registre APJ ; garder la logique métier dans les modèles et ne jamais accepter de SQL/classes du client |

## 7. Pièges fréquents

- Un **nouveau code de type** n’est pas un nouvel enum : privilégier une opération existante si son comportement correspond réellement.
- Ajouter une valeur dans `TypeActe.OPERATIONS` sans la ligne correspondante dans `TYPE_ACTE` ou sans mise à jour du `CHECK` SQL bloque ou rend le type incohérent.
- Ajouter uniquement le traitement au visa dans `Acte` oublie les préconditions de création, la cardinalité, les champs obligatoires et les cas « personne décédée ».
- Un contrôle Angular améliore l’expérience mais n’est jamais une protection métier ; refaire le contrôle côté serveur et au visa.
- Les opérations possibles en base sont contraintes par le `CHECK` `typeacte_operation_ck` du schéma (voir `sql/snapshot/structure.sql` ; référence historique `sql/archive/4-schema.sql`).
- Les nouveaux champs dynamiques doivent être ajoutés à `TypeActeChamp.NOMS_CHAMPS` et traités dans `Acte` ; l’ajout d’une ligne SQL seule ne crée pas de contrôle.
- `Acte.verifierChampsType` contrôle les champs configurés `obligatoire = 1` et efface les champs spécifiques non configurés ; les règles de cible sont dans `Acte`, pas dans `TypeActeChamp`.
- Ne pas insérer de valeurs utilisateur dans du SQL par concaténation. Utiliser les modèles/`CGenUtil` ou des requêtes préparées ; les fragments `apresWhere` sont construits et échappés côté serveur uniquement.
- Un test unitaire ou compilation ne prouve pas l’atomicité Oracle ; tester un échec après le premier INSERT et vérifier le rollback. Les smoke-tests `backend/test-api.sh` couvrent ces parcours sur Tomcat/Oracle.
