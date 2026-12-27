# Backend — feuille de route

Cette liste suit l'ordre logique des travaux backend. Les dépendances sont
indiquées pour éviter de commencer une ressource avant que son contrat ou ses
prérequis métier soient définis. Le contrat REST est distinct de l'architecture
d'exécution : les règles métier et le cycle de vie restent portés par les
modèles et la façade APJ.

> État actualisé : un seul `ApjServlet` générique expose `/api/v1/apj/*` avec
> un registre (`ApjRegistre`) construit à partir des annotations des modèles
> (`@ApjRessource`, `@ApjChamp`, `@ApjLookup`, `@ApjRelation`, `@ApjAction`),
> y compris les lookups. Les routes et services spécifiques
> (`CommuneServlet`, `CommuneService`, `FokontanyServlet`, `LookupServlet`,
> `AbstractCrudServlet`), les chemins JDBC dédiés et la propriété
> `apj.resources` ont été supprimés. Les smoke-tests sont exécutés sur
> Tomcat/Oracle (droits, rollback, erreurs indexées et traces), les migrations
> Oracle sont en place ; les priorités restantes sont les ressources métier
> encore absentes.

## Règle d'architecture REST/APJ

- L'API est organisée par responsabilité dans `backend/src/main/java/commune/api/`
  (`annotation/`, `registre/`, `service/`, `web/`, `auth/`, `json/`, `error/`),
  sans classes imbriquées.
- `ApjServlet` gère HTTP, JSON et la traduction des erreurs ; il ne porte pas
  les règles métier.
- `ApjRegistre` construit les définitions à partir des seules classes annotées
  du paquet `commune` (`@ApjRessource`, `@ApjLookup`) et des seuls champs
  annotés `@ApjChamp` ; un champ non annoté est ignoré. Les relations et
  actions sont portées par `@ApjRelation` et `@ApjAction`. Aucune classe,
  table, colonne, action ou requête SQL n'est acceptée depuis le navigateur.
- Les modèles APJ (`ClassMAPTable`, `ClassMere`, `ClassFille`, `ClassEtat`)
  restent la source de vérité pour les validations, identifiants et effets
  métier.
- La façade APJ (`ApjRestService` et `UserEJB`) conserve l'utilisateur courant,
  les rôles et les transactions. Les écritures REST passent par elle et
  réutilisent la même connexion pour une opération composée.
- Les lectures paginées utilisent les modèles et `UserEJB`/`CGenUtil` ; les
  filtres typés déclarés sont validés côté serveur.
- Les erreurs de champ des modèles utilisent `ValidationException(message, champ)`
  et sont traduites génériquement en `errors[champ]`.
- Guide pratique des annotations : [`docs/ANNOTATION.md`](../docs/ANNOTATION.md).

## 1. Première tranche REST

- [x] **Stabiliser l'API REST des communes** (`backend-communes-baseline`)
  - La ressource `communes` est servie par l'API générique
    `/api/v1/apj/communes`.
  - GET liste et détail, POST, PUT, DELETE, validation, pagination, recherche
    et erreurs cohérentes passent par les modèles et `UserEJB`.
  - L'ancien endpoint `/api/v1/communes` et ses classes dédiées ont été
    supprimés.

## 2. Fondations à avancer en parallèle

- [x] **Ajouter des smoke-tests API locaux** (`backend-api-smoke-tests`)
  - Le script `backend/test-api.sh` couvre l'authentification, les erreurs de
    ressource, le CRUD temporaire Commune, le tri et le refus des filtres
    inconnus, les filtres typés Acte/Logement, les lookups, les actions
    explicites, le maître/détail Acte avec création et modification, et des cas
    Logement.
  - [x] Exécuter `backend/test-api.sh` sur Tomcat/Oracle après déploiement du
    WAR (exécuté sur `http://localhost:8080/commune` avec Oracle local).
  - [x] Compléter les cas d'intégration des droits, rollback et traces
    (champs indexés, rollback maître/détail, `valider`/`annuler`, `409` de
    référence, `403` de rôle et vérifications `HISTORIQUE`).

- [x] **Valider les décisions du contrat API**
  (`backend-contract-decisions`)
  - Les 16 décisions sont consignées dans `api/POINTS-A-VALIDER-BACKEND.md`.

- [x] **Implémenter le CRUD générique et le cycle d'écriture APJ**
  (`backend-apj-rest-integration`; dépend de `backend-communes-baseline`,
  `backend-contract-decisions` et `backend-auth-json`)
  - Le CRUD générique, le maître/détail et les actions `valider`/`annuler`
    utilisent `ApjRestService`, les modèles et `UserEJB` dans une transaction.
  - Logement est servi par le chemin générique, sans requête JDBC dédiée ; les
    coordonnées `double` primitives valent `0` par défaut (y compris pour un
    `null` JSON) à la création et à la modification.
  - La suppression générique passe par `UserEJB.deleteObject` et respecte les
    contrôles de droit et `controlerDelete`.
  - [x] Les refus explicites de rôle remontent en `403`.
  - [x] Exécuter le test optionnel de refus de `backend/test-api.sh` avec le
    compte non-superutilisateur `testrefus` (fixture
    `sql/fixtures/denied-role.sql`) : insertion/modification Logement
    autorisées, suppression Logement et création Commune refusées en `403`,
    rollback et traces `HISTORIQUE` vérifiés.

- [x] **Versionner les évolutions du schéma Oracle**
  (`backend-oracle-migrations`)
  - Définir une procédure sûre pour faire évoluer une base existante sans
    rejouer `4-schema.sql` ou `5-seed.sql`.
  - `sql/migrations/001_baseline.sql` et `sql/migrations/migrate.py` créent le
    journal `APJ_SCHEMA_MIGRATION`, vérifient les préconditions, contrôlent
    les checksums et appliquent les migrations par ordre croissant.
  - Commandes documentées et testées sur Oracle local : `status`, `verify`,
    `apply` (y compris refus d'un checksum modifié ou d'une version inconnue).

## 3. Authentification JSON

- [x] **Définir le contrat d'authentification JSON**
  (`backend-auth-contract`; dépend de `backend-contract-decisions`)
  - Login/logout, session HTTP `JSESSIONID`, compte courant, erreurs et jeton
    CSRF sont définis dans l'API.

- [x] **Implémenter l'authentification JSON**
  (`backend-auth-json`; dépend de `backend-auth-contract`)
  - `AuthServlet` et `SessionApj` gèrent la session et protègent l'API.
  - [x] Compléter les tests de droits métier par rôle : fixture
    `sql/fixtures/denied-role.sql` et cas `APJ_TEST_DENIED_*` de
    `backend/test-api.sh` (rôle `agent` limité à l'insertion/modification
    Logement).

## 4. Ressources métier

- [x] **Exposer le CRUD REST des fokontany** (`backend-fokontany-api`;
  dépend de `backend-communes-baseline`, `backend-contract-decisions`,
  `backend-auth-json` et `backend-apj-rest-integration`)
  - Lister, rechercher, créer, modifier et supprimer les fokontany via le
    registre générique.
  - Valider `idcommune` et garder `geojson` hors du CRUD.

- [x] **Exposer le CRUD REST des logements** (`backend-logement-api`;
  dépend de `backend-fokontany-api`, `backend-contract-decisions`,
  `backend-auth-json` et `backend-apj-rest-integration`)
  - Le CRUD, le filtre Fokontany, les occupants et les coordonnées `double`
    primitives (`0` par défaut) sont implémentés.
  - [x] Compléter les tests de références et de suppression d'un logement
    utilisé (Acte lié et données de démonstration → `409`, traces et
    suppression contrôlées).

- [ ] **Exposer les catalogues de référence REST** (`backend-reference-api`;
  dépend de `backend-contract-decisions`, `backend-auth-json` et
  `backend-apj-rest-integration`)
  - Implémenter `SEXE`, `TYPE_ACTE`, `TYPE_ACTE_CHAMP` et
    `TYPE_ACTE_NECESSAIRE`.
  - Respecter le code stable fourni pour `TYPE_ACTE.id` ; aligner les préfixes
    des modèles Java (`TAC` pour `TYPE_ACTE_CHAMP`) sur les seeds et décisions.

- [ ] **Exposer l'API REST des personnes** (`backend-personne-api`;
  dépend de `backend-reference-api`, `backend-auth-json` et
  `backend-apj-rest-integration`)
  - Valider sexe, dates, parents et contraintes du schéma.
  - Garder `datedeces` en lecture seule dans le CRUD générique ; seul le visa
    d'un acte de décès peut la renseigner.

- [x] **Implémenter le pilote Acte et ses participants**
  (`backend-actes-workflow`; dépend de `backend-reference-api`,
  `backend-personne-api`, `backend-communes-baseline` et
  `backend-auth-json` et `backend-apj-rest-integration`)
  - `save-with-details` crée et modifie les lignes Acte/ActePersonne dans une
    transaction ; la fiche renvoie `{ parent, details }`.
  - Les actions explicites `valider` et `annuler` vérifient les droits,
    l'état et appellent `UserEJB`.
  - [x] Tester le cycle de vie des actes (`valider`, `annuler`, transitions
    invalides, suppression d'un acte validé refusée) et le rollback d'une ligne
    enfant invalide sur Tomcat/Oracle.

- [ ] **Exposer résidence et mariage** (`backend-relations-api`;
  dépend de `backend-logement-api`, `backend-personne-api`,
  `backend-actes-workflow` et `backend-apj-rest-integration`)
  - Valider les personnes, logements, dates et actes associés.
  - Préserver les contraintes d'unicité et de période du schéma.

## 5. Ressources spécialisées et finalisation

- [ ] **Exposer les ressources GeoJSON dédiées** (`backend-geojson-api`;
  dépend de `backend-fokontany-api`, `backend-logement-api` et
  `backend-contract-decisions` et `backend-auth-json`)
  - Définir des endpoints de lecture GeoJSON pour communes, fokontany et
    logements, distincts des CRUD.

- [ ] **Exposer les lectures de rapports métier** (`backend-reporting-api`;
  dépend de `backend-actes-workflow`, `backend-relations-api` et
  `backend-auth-json`)
  - Définir les besoins du frontend puis exposer les vues utiles (recettes,
    statut des actes, dashboard) avec filtres et pagination cohérents.

- [ ] **Retirer les JSP et assets hérités** (`backend-remove-jsp`;
  dépend de `backend-communes-baseline`, `backend-auth-json` et
  `backend-apj-rest-integration`)
  - Après validation de l'API générique et de l'authentification JSON,
    supprimer les ressources APJ devenues inutiles dans un changement dédié.
  - Recompiler le WAR et vérifier les routes REST restantes.
