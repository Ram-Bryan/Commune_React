# Backend — feuille de route

Cette liste suit l'ordre logique des travaux backend. Les dépendances sont
indiquées pour éviter de commencer une ressource avant que son contrat ou ses
prérequis métier soient définis. Les décisions ouvertes restent à valider avec
la personne qui maintient le backend.

## 1. Première tranche REST

- [x] **Stabiliser l'API REST des communes** (`backend-communes-baseline`)
  - GET liste et détail, POST, PUT, DELETE.
  - Validation, pagination, recherche, erreurs cohérentes et prévention des
    collisions d'identifiants.
  - Compilation, déploiement et tests HTTP CRUD effectués.

## 2. Fondations à avancer en parallèle

- [ ] **Automatiser les tests d'intégration des communes**
  (`backend-communes-tests`; dépend de `backend-communes-baseline`)
  - Vérifier les succès CRUD, les erreurs 400/404/409, la pagination, la
    recherche et l'échappement LIKE contre Oracle/Tomcat.
  - Nettoyer les données temporaires créées par les tests.

- [ ] **Trancher les questions ouvertes du contrat API**
  (`backend-contract-decisions`)
  - Revoir `api/POINTS-A-VALIDER-BACKEND.md` et
    `api/commune-v1.openapi.yaml` : conventions HTTP, pagination, identifiants,
    champs en lecture seule, erreurs, suppressions, règles métier des actes,
    authentification, transactions acte/participants et GeoJSON.
  - Aligner la règle de doublon avec la décision actuelle pour les communes.

- [ ] **Versionner les évolutions du schéma Oracle**
  (`backend-oracle-migrations`)
  - Définir une procédure sûre pour faire évoluer une base existante sans
    rejouer `4-schema.sql` ou `5-seed.sql`.
  - Prévoir des migrations ordonnées, leurs préconditions et leur vérification.

## 3. Authentification JSON

- [ ] **Définir le contrat d'authentification JSON**
  (`backend-auth-contract`; dépend de `backend-contract-decisions`)
  - Spécifier login/logout, session ou mécanisme retenu, réponses, erreurs,
    rôles et protections des requêtes d'écriture.

- [ ] **Implémenter l'authentification JSON**
  (`backend-auth-json`; dépend de `backend-auth-contract`)
  - Implémenter et tester les sessions, la lecture du compte courant, les refus
    d'accès et les autorisations, sans dépendre des formulaires JSP.

## 4. Ressources métier

- [ ] **Exposer le CRUD REST des fokontany** (`backend-fokontany-api`;
  dépend de `backend-communes-baseline`, `backend-contract-decisions` et
  `backend-auth-json`)
  - Lister, rechercher, créer, modifier et supprimer les fokontany.
  - Valider `idcommune` et garder `geojson` hors du CRUD.

- [ ] **Exposer le CRUD REST des logements** (`backend-logement-api`;
  dépend de `backend-fokontany-api`, `backend-contract-decisions` et
  `backend-auth-json`)
  - Gérer les logements, filtrer par `idfokontany`, valider les coordonnées et
    tester les références ainsi que les suppressions liées.

- [ ] **Exposer les catalogues de référence REST** (`backend-reference-api`;
  dépend de `backend-contract-decisions` et `backend-auth-json`)
  - Implémenter `SEXE`, `TYPE_ACTE`, `TYPE_ACTE_CHAMP` et
    `TYPE_ACTE_NECESSAIRE`.
  - Trancher le format de l'identifiant `TYPE_ACTE`, puis appliquer les enums et
    contraintes SQL.

- [ ] **Exposer l'API REST des personnes** (`backend-personne-api`;
  dépend de `backend-reference-api` et `backend-auth-json`)
  - Valider sexe, dates, parents et contraintes du schéma.
  - Garder `datedeces` en lecture seule si elle est renseignée par le workflow
    d'acte de décès.

- [ ] **Implémenter les actes et leurs participants**
  (`backend-actes-workflow`; dépend de `backend-reference-api`,
  `backend-personne-api`, `backend-communes-baseline` et
  `backend-auth-json`)
  - Gérer le cycle de vie de `ACTE` et `ACTE_PERSONNE` dans une transaction.
  - Garder `etat` et `iduser` sous contrôle serveur et vérifier qu'une erreur ne
    laisse pas de données partielles.

- [ ] **Exposer résidence et mariage** (`backend-relations-api`;
  dépend de `backend-logement-api`, `backend-personne-api` et
  `backend-actes-workflow`)
  - Valider les personnes, logements, dates et actes associés.
  - Préserver les contraintes d'unicité et de période du schéma.

## 5. Ressources spécialisées et finalisation

- [ ] **Exposer les ressources GeoJSON dédiées** (`backend-geojson-api`;
  dépend de `backend-fokontany-api`, `backend-logement-api` et
  `backend-contract-decisions`)
  - Définir des endpoints de lecture GeoJSON pour communes, fokontany et
    logements, distincts des CRUD.

- [ ] **Exposer les lectures de rapports métier** (`backend-reporting-api`;
  dépend de `backend-actes-workflow` et `backend-relations-api`)
  - Définir les besoins du frontend puis exposer les vues utiles (recettes,
    statut des actes, dashboard) avec filtres et pagination cohérents.

- [ ] **Retirer les JSP et assets hérités** (`backend-remove-jsp`;
  dépend de `backend-communes-baseline` et `backend-auth-json`)
  - Après validation de l'API communes et de l'authentification JSON, supprimer
    les ressources APJ devenues inutiles dans un changement dédié.
  - Recompiler le WAR et vérifier les routes REST restantes.
