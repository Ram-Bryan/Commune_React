# Backend — feuille de route

Cette liste suit l'ordre logique des travaux backend. Les dépendances sont
indiquées pour éviter de commencer une ressource avant que son contrat ou ses
prérequis métier soient définis. Le contrat REST est distinct de l'architecture
d'exécution : les règles métier et le cycle de vie doivent rester portés par
les modèles et la façade APJ.

> État actualisé : l'authentification JSON, les routes APJ génériques,
> les lookups, les CRUD Fokontany et Logement ainsi que le pilote transactionnel
> Acte/ActePersonne sont présents. Les priorités restantes sont la vérification
> des droits et de l'audit, des tests d'intégration plus complets, les migrations
> Oracle et les ressources métier encore absentes. Le tri APJ et les filtres
> typés déclarés sont implémentés et couverts par des smoke-tests ciblés.

## Règle d'architecture REST/APJ

- Les servlets REST gèrent HTTP, JSON et la traduction des erreurs; elles ne
  portent pas les règles métier.
- Les modèles APJ (`ClassMAPTable`, `ClassMere`, `ClassEtat`) restent la source
  de vérité pour les validations, identifiants et effets métier.
- La façade APJ conserve l'utilisateur courant, les rôles et les transactions.
  Les écritures REST doivent passer par elle et réutiliser la même connexion
  pour une opération composée.
- Les requêtes de lecture/pagination peuvent avoir un accès dédié si besoin,
  mais ne doivent pas devenir une implémentation parallèle des écritures métier.
- Les routes historiques `/api/v1/communes` et leur `CommuneService` JDBC
  restent dans le WAR. Le parcours APJ générique `/api/v1/apj/communes` passe,
  lui, par `ApjRestService` et la façade.
- Le CRUD Logement garde des chemins JDBC préparés ciblés pour les coordonnées
  nullables. Vérifier qu'ils conservent les validations, droits et traces
  attendues avant de généraliser ce contournement.

## 1. Première tranche REST

- [x] **Stabiliser l'API REST des communes** (`backend-communes-baseline`)
  - GET liste et détail, POST, PUT, DELETE.
  - Validation, pagination, recherche, erreurs cohérentes et prévention des
    collisions d'identifiants.
  - Compilation, déploiement et tests HTTP CRUD effectués.
  - Cette tranche désigne l'ancien `/api/v1/communes`, qui passe encore par
    JDBC. Le parcours APJ actif `/api/v1/apj/communes` utilise maintenant la
    façade ; retirer l'ancien endpoint après validation de compatibilité.

## 2. Fondations à avancer en parallèle

- [x] **Ajouter des smoke-tests API locaux**
  (`backend-api-smoke-tests`)
  - Le script `backend/test-api.sh` couvre l'authentification, les erreurs de
    ressource, le CRUD temporaire Commune, le tri et le refus des filtres
    inconnus, les filtres typés Acte/Logement, le maître/détail Acte et des cas
    Logement.
  - Les tests d'intégration complets des droits, actions, rollback et de toutes
    les ressources restent à ajouter.

- [x] **Valider les décisions du contrat API**
  (`backend-contract-decisions`)
  - Les 16 décisions sont consignées dans `api/POINTS-A-VALIDER-BACKEND.md` et
    répercutées dans `api/commune-v1.openapi.yaml`.

- [ ] **Terminer la vérification des écritures REST et de l'audit**
  (`backend-apj-rest-integration`; dépend de `backend-communes-baseline`,
  `backend-contract-decisions` et `backend-auth-json`)
  - Le CRUD générique et le pilote Acte/ActePersonne utilisent
    `ApjRestService`/`UserEJB` et des transactions.
  - Confirmer les contrôles de rôles par opération côté serveur ; les capacités
    frontend ne constituent pas une autorisation.
  - Vérifier validations et traces des chemins Logement JDBC ainsi que de
    l'ancien endpoint JDBC Commune, puis décider de leur maintien ou retrait.
  - Compléter les tests de refus sans droits, rollback et traces APJ.

- [ ] **Versionner les évolutions du schéma Oracle**
  (`backend-oracle-migrations`)
  - Définir une procédure sûre pour faire évoluer une base existante sans
    rejouer `4-schema.sql` ou `5-seed.sql`.
  - Prévoir des migrations ordonnées, leurs préconditions et leur vérification.

## 3. Authentification JSON

- [x] **Définir le contrat d'authentification JSON**
  (`backend-auth-contract`; dépend de `backend-contract-decisions`)
  - Login/logout, session HTTP `JSESSIONID`, compte courant, erreurs et jeton
    CSRF sont définis dans l'API.

- [x] **Implémenter l'authentification JSON**
  (`backend-auth-json`; dépend de `backend-auth-contract`)
  - `AuthServlet` et `SessionApj` gèrent la session et protègent l'API.
  - Reste à compléter les tests de droits métier par rôle.

## 4. Ressources métier

- [x] **Exposer le CRUD REST des fokontany** (`backend-fokontany-api`;
  dépend de `backend-communes-baseline`, `backend-contract-decisions`,
  `backend-auth-json` et `backend-apj-rest-integration`)
  - Lister, rechercher, créer, modifier et supprimer les fokontany.
  - Valider `idcommune` et garder `geojson` hors du CRUD.

- [x] **Exposer le CRUD REST des logements** (`backend-logement-api`;
  dépend de `backend-fokontany-api`, `backend-contract-decisions`,
  `backend-auth-json` et `backend-apj-rest-integration`)
  - Le CRUD, le filtre Fokontany et les coordonnées nullables sont implémentés.
    Compléter les tests de références et de suppression d'un logement utilisé.

- [ ] **Exposer les catalogues de référence REST** (`backend-reference-api`;
  dépend de `backend-contract-decisions`, `backend-auth-json` et
  `backend-apj-rest-integration`)
  - Implémenter `SEXE`, `TYPE_ACTE`, `TYPE_ACTE_CHAMP` et
    `TYPE_ACTE_NECESSAIRE`.
  - Respecter le code stable fourni pour `TYPE_ACTE.id`; aligner les préfixes
    des modèles Java (`TAC` pour `TYPE_ACTE_CHAMP`) sur les seeds et décisions.

- [ ] **Exposer l'API REST des personnes** (`backend-personne-api`;
  dépend de `backend-reference-api`, `backend-auth-json` et
  `backend-apj-rest-integration`)
  - Valider sexe, dates, parents et contraintes du schéma.
  - Garder `datedeces` en lecture seule dans le CRUD générique; seul le visa
    d'un acte de décès peut la renseigner.

- [x] **Implémenter le pilote Acte et ses participants**
  (`backend-actes-workflow`; dépend de `backend-reference-api`,
  `backend-personne-api`, `backend-communes-baseline` et
  `backend-auth-json` et `backend-apj-rest-integration`)
  - Le `save-with-details` Acte/ActePersonne crée, modifie et lit les lignes
    dans une transaction. Les smoke-tests couvrent création et rejet d'une
    ligne étrangère.
  - Le cycle de vie complet des actes (visa et autres transitions), ses droits,
    et les tests de rollback restent à terminer.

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
  - Après validation de l'API communes et de l'authentification JSON, supprimer
    les ressources APJ devenues inutiles dans un changement dédié.
  - Recompiler le WAR et vérifier les routes REST restantes.
