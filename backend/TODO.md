# Backend — feuille de route

Cette liste suit l'ordre logique des travaux backend. Les dépendances sont
indiquées pour éviter de commencer une ressource avant que son contrat ou ses
prérequis métier soient définis. Le contrat REST est distinct de l'architecture
d'exécution : les règles métier et le cycle de vie restent portés par les
modèles et la façade APJ.

> État actualisé : un seul `ApjServlet` générique expose `/api/v1/apj/*` avec
> un registre (`ApjRegistre`) construit à partir des annotations des modèles
> (`@ApjRessource`, `@ApjChamp`, `@ApjLookup`, `@ApjRelation`, `@ApjAction`),
> y compris les lookups. Les routes et services spécifiques historiques
> (`CommuneServlet`, `CommuneService`, `FokontanyServlet`, `LookupServlet`,
> `AbstractCrudServlet`), les chemins JDBC dédiés du CRUD et la propriété
> `apj.resources` ont été supprimés. Les ressources validées sont exposées :
> communes, fokontany, logements, actes, catalogues de référence, personnes,
> résidences et mariages ; les réponses géographiques portent `points`, et
> `points` est accepté en écriture sur `communes`/`fokontany` (contrat GeoJSON,
> CLOB écrit dans la même transaction). Les lookups `sexes` et `actes` sont
> exposés, et `Acte.idacteprecedent`/`idactecible` sont écrivables. Le tableau
> de bord utilise `GET /api/v1/apj/dashboard`. Les JSP et assets hérités ont été
> retirés. Les smoke-tests couvrent droits, rollback, erreurs indexées, traces,
> nouveaux endpoints, écriture GeoJSON et lookups ; les derniers ajouts restent
> à rejouer sur Tomcat/Oracle. Les migrations Oracle sont en place. Les éléments
> explicitement exclus restent hors périmètre (voir la fin du document).

## Règle d'architecture REST/APJ

- L'API est organisée par responsabilité dans `backend/src/main/java/api/`
  (`annotation/`, `registre/`, `service/`, `web/`, `auth/`, `json/`, `error/`),
  sans classes imbriquées.
- `ApjServlet` gère HTTP, JSON et la traduction des erreurs ; il ne porte pas
  les règles métier.
- `ApjRegistre` construit les définitions à partir des seules classes annotées
  des paquets métiers déclarés (`commune`, `referentiel`, `achat`, `vente`,
  `stock`; `@ApjRessource`, `@ApjLookup`) et des seuls champs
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
    explicites, le maître/détail Acte avec création et modification, des cas
    Logement, l'enrichissement `points` (dont `MultiPolygon`, `Polygon`,
    GeoJSON invalide/vide et logement), les catalogues de référence, les
    personnes, résidences et mariages, le tableau de bord et le retrait des
    JSP/assets hérités.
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

- [x] **Exposer les catalogues de référence REST** (`backend-reference-api`;
  dépend de `backend-contract-decisions`, `backend-auth-json` et
  `backend-apj-rest-integration`)
  - `sexes` (`libelle` obligatoire), `types-actes` (`id` stable fourni à la
    création et immuable, colonnes numériques nullables, validations et SQL
    fixe pour `NULL`), `types-actes-champs` (`TAC`, énumération `nomchamp`,
    `obligatoire` 0/1, existence du type, unicité `(idtypeacte, nomchamp)`) et
    `types-actes-necessaires` (`TNE`, types distincts et existants, unicité
    `(idtypemere, idtyperequis)`, garde-fou de cycle).
  - Suppression refusée (`409`) lorsqu'une ligne est référencée par Acte,
    Personne, champ ou dépendance nécessaire.
  - Les lookups `sexes` (`Sexe`, recherche `libelle`) et `actes` (`ActeLib`,
    recherche `typeactelib`, libellés `designation`, `typeactelib`,
    `communelib`, `demandeurlib`) sont exposés pour les formulaires.
  - Les règles croisées `idactecible`/`designation`/`ciblepossible` ne sont pas
    ajoutées au catalogue dans cette tranche ; `Acte` contrôle les champs
    requis configurés et la cible.

- [x] **Exposer l'API REST des personnes** (`backend-personne-api`;
  dépend de `backend-reference-api`, `backend-auth-json` et
  `backend-apj-rest-integration`)
  - `personnes` avec lecture `PersonneLib` ; validation du sexe, des dates,
    des parents (existence, distincts, âge et mère vivante) et des contraintes
    du schéma ; chaînes optionnelles vides normalisées en `null`.
  - `datedeces` reste en lecture seule dans le CRUD générique ; seul l'effet
    métier d'un acte de décès peut la renseigner. Les suppressions référencées
    (actes, résidence, mariage, enfants) sont refusées avec un champ indexé.

- [x] **Implémenter le pilote Acte et ses participants**
  (`backend-actes-workflow`; dépend de `backend-reference-api`,
  `backend-personne-api`, `backend-communes-baseline` et
  `backend-auth-json` et `backend-apj-rest-integration`)
  - `save-with-details` crée et modifie les lignes Acte/ActePersonne dans une
    transaction ; la fiche renvoie `{ parent, details }`.
  - `idacteprecedent` et `idactecible` sont écrivables dans le CRUD générique
    (`ecriture = true`, longueur maximale 255) et exposés au lookup `actes`.
  - Les actions explicites `valider` et `annuler` vérifient les droits,
    l'état et appellent `UserEJB`.
  - [x] Tester le cycle de vie des actes (`valider`, `annuler`, transitions
    invalides, suppression d'un acte validé refusée) et le rollback d'une ligne
    enfant invalide sur Tomcat/Oracle.

- [x] **Exposer résidence et mariage** (`backend-relations-api`;
  dépend de `backend-logement-api`, `backend-personne-api`,
  `backend-actes-workflow` et `backend-apj-rest-integration`)
  - `residences` avec lecture `ResidenceLib` : validation des champs requis,
    de l'existence personne/logement/acte, des dates, de l'unicité
    `(idpersonne, datedebut)` et d'une seule résidence ouverte par personne.
  - `mariages` : validation des deux conjoints distincts et existants, de la
    date, des actes de début/fin distincts et existants, et de l'absence de
    mariage ouvert pour chaque conjoint ; auto-exclusion en modification.

## 5. Ressources spécialisées et finalisation

- [x] **Exposer les points géographiques dans les réponses CRUD**
  (`backend-geojson-api`; dépend de `backend-fokontany-api`,
  `backend-logement-api`, `backend-contract-decisions` et `backend-auth-json`)
  - Le plan d'endpoints `/geo/*` et de `FeatureCollection` est abandonné : les
    réponses liste/fiche/création/modification/action/`save-with-details` des
    communes, fokontany et logements exposent `points`
    (`[{ longitude, latitude }]`).
  - `GeoJsonService` lit `GEOJSON` par SQL fixe paramétré sur la connexion
    ouverte pour les anneaux extérieurs `Polygon`/`MultiPolygon` ; un GeoJSON
    absent, vide ou invalide donne `points: []`. Un logement expose toujours
    son point depuis `longitude`/`latitude`, y compris `0`. Les classes `_Lib`
    sont prises en charge.
  - [x] Écriture GeoJSON : `points` est accepté en écriture sur `communes` et
    `fokontany` uniquement ; chaque point est validé (longitude/latitude
    numériques finies, bornes ±180/±90), l'anneau doit être fermé avec au moins
    trois points distincts, puis est canonicalisé en `Polygon` GeoJSON stocké
    dans le CLOB sur la même transaction que l'écriture. En modification,
    `points` absent conserve la géométrie, `[]` ou `null` l'efface ; `geojson`
    brut et `points` sur les autres ressources (dont Logement) sont refusés
    avec une erreur indexée `points`.
  - [x] Étendre `backend/test-api.sh` avec les cas d'écriture/effacement/
    conservation, les coordonnées invalides, le refus `geojson`/Logement et les
    lookups `sexes`/`actes`.
  - [ ] Rejouer `backend/test-api.sh` sur Tomcat/Oracle après ces ajouts.

- [x] **Exposer le tableau de bord** (`backend-reporting-api`;
  dépend de `backend-actes-workflow`, `backend-relations-api` et
  `backend-auth-json`)
  - `GET /api/v1/apj/dashboard` s'appuie sur `DashboardLib.charger(...)` et
    reste en lecture seule (méthode non `GET` refusée en `405` avec
    `Allow: GET`).
  - Paramètres validés avant ouverture de connexion : `du` et `au` ISO
    obligatoires avec `du <= au`, `ordre` optionnel `ASC`/`DESC` (défaut
    `DESC`) ; paramètres absents, invalides, inconnus ou répétés renvoient
    `application/problem+json` avec erreurs par champ.
  - Réponse manuelle : `libelle` (non initialisé, donc `null`), `du`, `au`,
    `totalActes`, `totalMontant`, `montantMoyen`, `parJour`, `parType`,
    `parCommune` (dates ISO). Aucun endpoint de rapport distinct n'est ajouté
    sans besoin établi.

- [x] **Retirer les JSP et assets hérités** (`backend-remove-jsp`;
  dépend de `backend-communes-baseline`, `backend-auth-json` et
  `backend-apj-rest-integration`)
  - `backend/src/main/webapp` ne conserve que `WEB-INF/web.xml` ; `home_page`
    et `homePageUrl` de `UserEJBBean` valent `""` et les affectations vers
    `commune/dashboard.jsp` ont été retirées.
  - Le WAR a été reconstruit et déployé ; les anciennes URLs JSP/assets
    vérifiées par les smoke-tests répondent `404`.

- [x] **Exposer les métadonnées APJ** (`backend-metadata-api`)
  - `GET /api/v1/apj/metadata` authentifié, `GET` uniquement (`405` +
    `Allow: GET` sinon), renvoie `{ resources, lookups }` avec le contrat
    technique complet (ressources, endpoints, champs, types, contraintes,
    choix, lookups, relations, maître/détail, actions, capacités).
  - Les capacités `create`/`update`/`delete` et les actions `valider`/`annuler`
    sont filtrées selon `UserEJBBean.estAutorise(...)` et les règles
    `ACTIONROLE` ; `list`/`read` restent `true` pour les ressources exposées et
    tout est `false` pour `acte-personne` (`exposee = false`).
  - Les champs `points` virtuels (`geoPoints`, lecture/écriture Commune et
    Fokontany, lecture seule Logement), les choix statiques
    (`TypeActe.OPERATIONS`, `TypeActeChamp.NOMS_CHAMPS`) et les mappings de
    lookups sont exposés et validés au démarrage.
  - Le contrat et ses flux frontend sont documentés dans
    `docs/FRONTEND.md` (annotations Java dans `docs/ANNOTATION.md`) ;
    `backend/test-api.sh` vérifie le contrat et les capacités de
    l'administrateur et du compte restreint `testrefus`.

## Hors périmètre

- Recettes et écrans spéciaux (au-delà du tableau de bord unique ci-dessus).
- Pont avec les anciens JSP et compatibilité des anciennes URLs.
- Permissions fines par champ et actions en masse.
- Export, cache avancé et endpoints GeoJSON dédiés (`/geo/*`,
  `FeatureCollection`).
