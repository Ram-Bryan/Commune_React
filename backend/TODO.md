# Backend — feuille de route

Cette liste suit l'ordre logique des travaux backend. Les dépendances sont
indiquées pour éviter de commencer une ressource avant que son contrat ou ses
prérequis métier soient définis. Le contrat REST est distinct de l'architecture
d'exécution : les règles métier et le cycle de vie doivent rester portés par
les modèles et la façade APJ.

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
- Exception actuelle à résorber ou à confirmer explicitement : le CRUD
  `communes` testé passe directement par JDBC dans `CommuneService`; il ne doit
  pas servir de modèle aux prochaines ressources.

## 1. Première tranche REST

- [x] **Stabiliser l'API REST des communes** (`backend-communes-baseline`)
  - GET liste et détail, POST, PUT, DELETE.
  - Validation, pagination, recherche, erreurs cohérentes et prévention des
    collisions d'identifiants.
  - Compilation, déploiement et tests HTTP CRUD effectués.
  - Limite connue : les écritures actuelles passent directement par JDBC; le
    pont avec la façade et le modèle APJ reste à faire.

## 2. Fondations à avancer en parallèle

- [ ] **Automatiser les tests d'intégration des communes**
  (`backend-communes-tests`; dépend de `backend-communes-baseline`)
  - Vérifier les succès CRUD, les erreurs 400/404/409, la pagination, la
    recherche et l'échappement LIKE contre Oracle/Tomcat.
  - Nettoyer les données temporaires créées par les tests.

- [x] **Valider les décisions du contrat API**
  (`backend-contract-decisions`)
  - Les 16 décisions sont consignées dans `api/POINTS-A-VALIDER-BACKEND.md` et
    répercutées dans `api/commune-v1.openapi.yaml`.

- [ ] **Relier les écritures REST à la façade APJ**
  (`backend-apj-rest-integration`; dépend de `backend-communes-baseline`,
  `backend-contract-decisions` et `backend-auth-json`)
  - Définir comment le servlet récupère l'utilisateur APJ authentifié depuis la
    session HTTP et transmet les contrôles de rôles.
  - Faire passer les créations, modifications, suppressions et visas par les
    modèles/fonctions APJ; conserver une transaction commune pour les
    opérations composées.
  - Déplacer les validations métier réutilisables dans les modèles, et décider
    si les écritures JDBC directes de `CommuneService` sont remplacées ou
    conservées comme exception temporaire.
  - Tester les refus sans session/droits et vérifier les transactions et traces
    APJ.

- [ ] **Versionner les évolutions du schéma Oracle**
  (`backend-oracle-migrations`)
  - Définir une procédure sûre pour faire évoluer une base existante sans
    rejouer `4-schema.sql` ou `5-seed.sql`.
  - Prévoir des migrations ordonnées, leurs préconditions et leur vérification.

## 3. Authentification JSON

- [ ] **Définir le contrat d'authentification JSON**
  (`backend-auth-contract`; dépend de `backend-contract-decisions`)
  - Spécifier login/logout sur session HTTP `JSESSIONID`, réponses, erreurs,
    rôles et protections des requêtes d'écriture.

- [ ] **Implémenter l'authentification JSON**
  (`backend-auth-json`; dépend de `backend-auth-contract`)
  - Implémenter et tester les sessions, la lecture du compte courant, les refus
    d'accès et les autorisations, sans dépendre des formulaires JSP.

## 4. Ressources métier

- [ ] **Exposer le CRUD REST des fokontany** (`backend-fokontany-api`;
  dépend de `backend-communes-baseline`, `backend-contract-decisions`,
  `backend-auth-json` et `backend-apj-rest-integration`)
  - Lister, rechercher, créer, modifier et supprimer les fokontany.
  - Valider `idcommune` et garder `geojson` hors du CRUD.

- [ ] **Exposer le CRUD REST des logements** (`backend-logement-api`;
  dépend de `backend-fokontany-api`, `backend-contract-decisions`,
  `backend-auth-json` et `backend-apj-rest-integration`)
  - Gérer les logements, filtrer par `idfokontany`, valider les coordonnées et
    tester les références ainsi que les suppressions liées.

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

- [ ] **Implémenter les actes et leurs participants**
  (`backend-actes-workflow`; dépend de `backend-reference-api`,
  `backend-personne-api`, `backend-communes-baseline` et
  `backend-auth-json` et `backend-apj-rest-integration`)
  - Gérer le cycle de vie de `ACTE` et `ACTE_PERSONNE` dans une transaction.
  - Garder `etat` et `iduser` sous contrôle serveur et vérifier qu'une erreur ne
    laisse pas de données partielles.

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
