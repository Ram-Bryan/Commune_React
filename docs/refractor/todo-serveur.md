# Todo serveur Java — Priorités 1 et 2

## Objectif

Faire évoluer l'API Java au-dessus des modèles APJ et de `UserEJB`, avec des
métadonnées déclarées par annotations sur les modèles et sans règles métier
dans la couche HTTP.

## État actuel

- `AuthServlet` fournit login/logout/session JSON et `SessionApj` protège les
  endpoints.
- Un seul `ApjServlet` expose `/api/v1/apj/*` : ressources, lookups,
  maître/détail et actions explicites. Il utilise `ApjRegistre`, qui découvre
  uniquement les classes annotées `@ApjRessource` / `@ApjLookup` des paquets
  métiers déclarés et ne retient que les champs annotés `@ApjChamp`. Il n'y a pas de
  scan aveugle de toutes les classes/champs ni de `apj.resources`.
- `ApjRestService` relie les opérations APJ aux modèles et à `UserEJB` dans une
  transaction. `RequeteJson` lit et écrit les champs autorisés à partir des
  métadonnées du modèle.
- `GET /api/v1/apj/metadata` expose le contrat technique complet
  (`{ resources, lookups }`) : champs, types, contraintes, choix, lookups,
  relations, maître/détail et actions. Les capacités `create`/`update`/`delete`
  et les actions sont filtrées selon `UserEJBBean.estAutorise(...)` /
  `ACTIONROLE` ; `list`/`read` restent `true` sur les ressources exposées et
  `acte-personne` reste exposée avec toutes ses capacités à `false`.
- Les validations métier déclarent le champ fautif via
  `ValidationException(message, champ)` ; `ApjServlet` remplit `errors[champ]`
  sans nom de champ hardcodé.
- Les anciens servlets et services (`CommuneServlet`, `CommuneService`,
  `FokontanyServlet`, `LookupServlet`, `AbstractCrudServlet`) et les chemins
  JDBC dédiés du CRUD ont été supprimés. Les lookups sont fusionnés dans
  `ApjServlet`.
- Logement est pris en charge génériquement ; ses coordonnées `double`
  primitives valent `0` par défaut (y compris pour un `null` JSON ou un `NULL`
  SQL relu) à la création et à la modification.
- Le maître/détail générique utilise `save-with-details` et la fiche renvoie
  `{ parent, details }`. Les actions déclarées côté serveur sont `valider` et
  `annuler` pour `actes`.
- Les catalogues (`sexes`, `types-actes`, `types-actes-champs`,
  `types-actes-necessaires`), `personnes` (lecture `PersonneLib`),
  `residences` (lecture `ResidenceLib`) et `mariages` sont exposés par le même
  registre, avec leurs validations métier, règles d'unicité/période et gardes
  de suppression.
- Les réponses des communes, fokontany et logements exposent `points`
  (`[{ longitude, latitude }]`) sur les listes, fiches, créations,
  modifications, actions et `save-with-details`, sans endpoints `/geo/*` ni
  `FeatureCollection`.
- Le tableau de bord est exposé en lecture seule par
  `GET /api/v1/apj/dashboard` (validations avant ouverture de connexion,
  `application/problem+json`, `405` avec `Allow: GET` pour les autres
  méthodes).
- Les JSP et assets hérités ont été retirés : `backend/src/main/webapp` ne
  contient plus que `WEB-INF/web.xml` et les anciennes URLs vérifiées
  répondent `404`.
- `backend/test-api.sh` contient les smoke-tests locaux ; ils couvrent
  l'authentification, les erreurs (`ApiProblem`), le CRUD, les filtres, les
  lookups, les actions, le maître/détail, les erreurs de ligne indexées, le
  rollback, les suppressions référencées, l'enrichissement `points`, les
  catalogues, personnes, résidences/mariages, le tableau de bord et le retrait
  des JSP/assets. Ils ont été exécutés avec succès contre Tomcat 9 et Oracle
  local (`APJ_TEST_BASE_URL=http://localhost:8080/commune`).
- Les droits de rôle sont couverts par la fixture `sql/fixtures/denied-role.sql`
  (compte `testrefus`) et les traces `HISTORIQUE` sont vérifiées en SQL avec
  `APJ_TEST_ORACLE_CONTAINER=oracle`.

La découverte est limitée aux modèles annotés : une classe sans `@ApjRessource`
ou `@ApjLookup` n'est jamais exposée, et un champ sans `@ApjChamp` n'est ni lu
ni écrit. Les définitions effectives sont construites par `ApjRegistre` à partir
de ces annotations.

---

## Principes à respecter

- [x] Les ressources, champs d'écriture et filtres sont définis côté serveur.
- [x] Les noms de classe, de table, les actions libres et le SQL ne viennent
  pas du navigateur.
- [x] Les opérations génériques passent par les modèles APJ et `UserEJB`.
- [x] L'utilisateur est récupéré depuis la session sous `"u"`.
- [x] Les droits métier sont vérifiés côté serveur par `UserEJB` et les
  contrôles d'action ; les capacités Angular ne sont pas une autorisation.
- [x] Les chemins CRUD génériques n'ont plus de SQL ou de JDBC dédié ; les
  seuls SQL fixes restants sont documentés et paramétrés (`TypeActe` pour les
  colonnes nullables, `GeoJsonService` pour la lecture des `GEOJSON`). Aucun
  SQL, nom de classe, de table ou de colonne ne vient du client ; les erreurs
  sont traduites dans `ApjServlet`/`ApjRestService`.

---

## Ordre de travail

| Ordre | Priorité | Étape | Sujet |
|---|---|---|---|
| 0 | 1 | Étape 0 | Préparer la configuration et le contrat commun |
| 1 | 1 | Étape 1 | Créer `ApjServlet` générique |
| 2 | 1 | Étape 2 | Récupérer `UserEJB` depuis la session |
| 3 | 1 | Étape 3 | CRUD générique avec le modèle et `UserEJB` |
| 4 | 1 | Étape 4 | Format commun des réponses et des erreurs |
| 5 | 1 | Étape 5 | Actions explicites |
| 6 | 1 | Étape 6 | Migrer les communes et supprimer le prototype |
| 7 | 2 | Étape 7 | Recherche générique : tri, filtres, taille de page |
| 8 | 2 | Étape 8 | Endpoint de lookup |
| 9 | 2 | Étape 9 | Liste blanche et droits serveur |
| 10 | 2 | Étape 10 | Maître / détail (`save-with-details`) |
| 11 | 2 | Étape 11 | Tests serveur |

---

## Correspondance avec [`MANQUE-SERVEUR.md`](../archive/refractor/MANQUE-SERVEUR.md) (archivé)

| Point de `MANQUE-SERVEUR.md` | Étape |
|---|---|
| P1-1. API spécifique aux communes | Étape 1 + Étape 6 |
| P1-1. API n’utilise pas `UserEJB` ni le modèle | Étape 2 + Étape 3 |
| P1-2. Réponses et erreurs spécifiques aux communes | Étape 4 |
| P1-3. Pas d’actions métier génériques | Étape 5 |
| P2-9. Listes sans tri ni filtres avancés | Étape 7 |
| P2-10. Pas de lookup serveur | Étape 8 |
| P2-13. Routes / ressources sans liste blanche serveur | Étape 9 |
| P2-14. Pas de sauvegarde maître / détail en JSON | Étape 10 |
| P2-15. Pas de tests automatiques API | Étape 11 |

---

# Priorité 1 — Très important pour le MVP

## Étape 0 — Préparer la configuration et le contrat commun

### À faire

- [x] Définir le préfixe d’API `/api/v1/apj/*`.
- [x] Définir les formats paginés et `ApiProblem`.
- [x] Définir les codes HTTP de succès et d'erreur utilisés par l'API.
- [x] Déclarer les ressources exposées par `@ApjRessource` sur les modèles ;
  aucune classe n'est chargée depuis un nom fourni par le navigateur.
- [x] Retirer `apj.resources` et l'ambiguïté de configuration : le registre
  effectif est construit par `ApjRegistre` à partir des annotations des modèles.

### Résultat attendu

Le contrat HTTP est fixé avant d’écrire le servlet. Le frontend et le backend
travaillent avec les mêmes noms.

---

## Étape 1 — Créer `ApjServlet` générique

### À faire

- [x] Créer `backend/src/main/java/api/web/ApjServlet.java` (le reste
  de l'API est réparti par responsabilité dans `api/annotation/`, `api/auth/`,
  `api/error/`, `api/json/`, `api/registre/`, `api/service/` et `api/web/`).
- [x] Déclarer `ApjServlet` dans `backend/src/main/webapp/WEB-INF/web.xml` :
  - [x] `servlet-name` ;
  - [x] `servlet-class` ;
  - [x] `url-pattern` = `/api/v1/apj/*`.
- [x] Déclarer les ressources, modèles de lecture, filtres et champs autorisés
  par annotations (`@ApjRessource`, `@ApjChamp`, `@ApjRelation`, `@ApjLookup`,
  `@ApjAction`) sur les classes des paquets métiers déclarés.
- [x] Refuser les ressources qui ne sont pas dans ce registre.
- [x] Garder le scan aveugle et le registre `*` hors de la cible : seules les
  classes annotées sont découvertes, et un champ non annoté est ignoré.
- [x] Supprimer `apj.resources` et ne garder qu'une seule source de vérité
  (les annotations des modèles, lues par `ApjRegistre`).
- [x] Journaliser au démarrage les ressources et lookups exposés.
- [x] Garder des adaptations spécialisées seulement quand elles répondent à un
  besoin concret (maître/détail, validation métier de `Logement`), sans accepter
  de classe ou de SQL fourni par le client.

### Résultat attendu

Une seule route `/api/v1/apj/*` sert toutes les ressources et tous les lookups
autorisés. Ajouter une ressource annotée (`@ApjRessource` + `@ApjChamp`) ne
demande pas de recopier un servlet ni de modifier une liste centrale.

---

## Étape 2 — Récupérer `UserEJB` depuis la session

### À faire

- [x] Dans `ApjServlet`, récupérer l’utilisateur une fois par requête :
  - [x] `UserEJBBean u = SessionApj.exiger(req)`.
- [x] Si `u` est absent :
  - [x] répondre `401` avec `ApiProblem` ;
  - [x] ne pas continuer sans utilisateur authentifié.
- [x] Ne pas créer un `UserEJBBean` de secours pour les requêtes métier.
- [x] Fournir l'authentification JSON (`AuthServlet`) : login, logout et lecture
  du compte courant ; placer le bean connecté dans la session.
- [x] `ApjServlet` réutilise le bean de session.

### Résultat attendu

`ApjServlet` utilise le même `UserEJB` de session que le reste de
l’application. On garde l’utilisateur connecté, `iduser`, les rôles et la
session.

---

## Étape 3 — CRUD générique avec le modèle et `UserEJB`

### À faire

- [x] Définir les routes de base :
  - [x] `GET /api/v1/apj/{resource}` : liste paginée ;
  - [x] `GET /api/v1/apj/{resource}/{id}` : fiche ;
  - [x] `POST /api/v1/apj/{resource}` : création ;
  - [x] `PUT /api/v1/apj/{resource}/{id}` : modification ;
  - [x] `DELETE /api/v1/apj/{resource}/{id}` : suppression.
- [x] Pour chaque route :
  - [x] vérifier que `{resource}` est dans le registre autorisé ;
  - [x] créer l’objet du modèle avec son constructeur vide ;
  - [x] remplir seulement les champs autorisés depuis le JSON ;
  - [x] refuser les champs inconnus ou non modifiables ;
  - [x] pour modifier ou supprimer : charger d’abord l’objet par son id ;
  - [x] appeler `UserEJB` ;
  - [x] convertir l’objet retourné en JSON simple.
- [x] Utiliser `UserEJB` pour les écritures CRUD génériques et le maître/détail.
- [x] Laisser les modèles et la façade gérer validations et transactions sur
  les chemins APJ génériques.
- [x] Vérifier les contrôles de rôles et les traces `iduser` sur les chemins
  génériques ; compléter la matrice de tests d'intégration par rôle.
- [x] Utiliser `UserEJB`/`CGenUtil` pour les lectures paginées génériques et
  produire `rows`, `page`, `pageSize`, `total`.
- [x] Remplacer les exceptions JDBC ciblées : plus de chemins JDBC dédiés dans
  `ApjServlet` ; suppression générique via `UserEJB.deleteObject`.
- [x] Convertir validation, conflit, absence et erreurs inattendues en
  réponses `ApiProblem` sans détail technique sensible.
- [x] Ne jamais accepter `classe` ou `nomtable` venant du navigateur.

### Résultat attendu

Le CRUD générique passe par les modèles et `UserEJB`, sans implémentation
parallèle en SQL.

---

## Étape 4 — Format commun des réponses et des erreurs

### À faire

- [x] Créer un petit utilitaire commun pour écrire :
  - [x] un objet JSON ;
  - [x] une liste paginée `PageResult` ;
  - [x] une erreur `ApiProblem` ;
  - [x] la conversion exception → réponse HTTP.
- [x] Utiliser le format paginé `rows`, `page`, `pageSize`, `total`.
- [x] Utiliser `ApiProblem` pour les erreurs HTTP et les erreurs par champ.
- [x] Appliquer le format commun aux routes APJ et aux erreurs de session.
- [x] Utiliser des dates ISO et des nombres JSON dans les échanges APJ.
- [x] Aligner les anciennes routes dédiées : elles ont été supprimées, toutes
  les routes actives utilisent le format commun.

### Résultat attendu

Angular reçoit toujours la même forme. Un seul endroit gère les erreurs et la
pagination.

---

## Étape 5 — Actions explicites

### À faire

- [x] Ajouter une route d'action explicite `POST .../actions/save-with-details`
  pour le maître/détail.
- [x] Garder la suppression simple en `DELETE`.
- [x] Déclarer les actions autorisées côté serveur, une par une :
  - [x] `valider` ;
  - [x] `annuler` ;
  - [ ] plus tard `payer`, `finaliser`, etc. quand les ressources seront prêtes.
- [x] Pour chaque action autorisée, appeler la méthode `UserEJB` correspondante :
  - [x] `u.validerObject(objet)` ;
  - [x] `u.annulerObject(objet)` ;
  - [ ] `u.payerObject(objet)`, `u.finaliser(objet)` et
    `u.changeState(objet, acteFixe)` pour les actions futures, avec un `acte`
    fixé par le serveur.
- [x] Vérifier avant l’action :
  - [x] la ressource est autorisée ;
  - [x] l’objet existe ;
  - [x] l’action est autorisée pour cette ressource ;
  - [x] l’utilisateur a le droit ;
  - [x] l’état actuel de l’objet permet l’action.
- [x] Ne jamais accepter un nom d’action libre ni une chaîne `acte` venant du
  navigateur.
- [x] Retourner :
  - [x] l’objet mis à jour en cas de succès ;
  - [x] `ApiProblem` en cas d’erreur.
- [x] Ne pas réécrire les règles métier dans le servlet : il délègue aux
  modèles et `UserEJB`, avec les contrôles d'état nécessaires.

### Résultat attendu

Les actions métier passent par un mécanisme commun et explicite. Le serveur
garde toujours le contrôle des actions autorisées.

---

## Étape 6 — Migrer les communes et supprimer le prototype

### À faire

- [x] Faire passer les écrans APJ Commune vers `/api/v1/apj/communes`.
- [x] Vérifier en intégration avec `Commune` + `UserEJB` :
  - [x] liste paginée ;
  - [x] fiche ;
  - [x] création ;
  - [x] modification ;
  - [x] suppression ;
  - [x] `controlerDelete` bloque bien une commune référencée en conditions
    réelles (`409` sur `COM001` et sur une commune temporaire contenant un
    fokontany).
- [x] Supprimer le prototype `CommuneService` (anciennement dans
  `backend/src/main/java/commune/api/CommuneService.java`).
- [x] Retirer `CommuneServlet` et ses entrées dans `web.xml`.
- [x] Garder les formats et utilitaires utiles (`PageResult`, `ApiProblem`,
  conversion des erreurs).
- [x] Vérifier que les chemins CRUD génériques n’ont plus de SQL manuel dédié
  (les SQL fixes restants sont limités aux cas documentés `TypeActe` et
  `GeoJsonService`) : l'ancien endpoint `/api/v1/communes` a été supprimé.

### Résultat attendu

Les écrans APJ Commune utilisent le même chemin générique que les autres
ressources. Il ne reste plus de prototype dédié dans le WAR.

---

## Critères de fin de Priorité 1

- [x] `ApjServlet` expose `/api/v1/apj/*` avec un registre serveur générique.
- [x] La source de configuration du registre est claire (annotations sur les
  modèles lues par `ApjRegistre`) et les ressources exposées sont journalisées
  au démarrage.
- [x] `ApjServlet` récupère `UserEJB` depuis la session et répond `401` si
  absent.
- [x] Le CRUD APJ générique fonctionne via les modèles et `UserEJB` pour les
  ressources prises en charge.
- [x] Les routes APJ utilisent des réponses paginées et `ApiProblem`.
- [x] Les droits métier par rôle et les traces sont vérifiés par des tests
  d'intégration de bout en bout (fixture `denied-role.sql`, `403` de rôle et
  vérifications SQL `HISTORIQUE`).
- [x] Le navigateur ne peut envoyer ni nom de classe, ni nom de table, ni SQL.
- [x] Les écrans APJ et le registre serveur utilisent `/api/v1/apj/*`.
- [x] L'ancien `CommuneServlet` / `CommuneService` a été supprimé.

---

# Priorité 2 — Important, peut attendre le premier écran MVP

## Étape 7 — Recherche générique : tri, filtres, taille de page

### À faire

- [x] Accepter `page` et `pageSize` et borner la taille serveur à
  `25`, `50`, `100` ou `200`.
- [x] Implémenter `sort` / `order` côté serveur et n'autoriser que les colonnes
  déclarées ; refuser les colonnes inconnues et les directions invalides.
- [x] Limiter les filtres aux champs explicitement déclarés pour chaque
  ressource.
- [x] Ajouter les filtres typés nombre, date, booléen et select avec validation
  stricte côté serveur. Les filtres Acte date/nombre/select et Logement nombre
  sont exposés ; aucun champ booléen métier n'est actuellement proposé en
  filtre.
- [x] Construire les lectures génériques avec `UserEJB` / `CGenUtil`.
- [x] Supprimer les lectures Acte et Logement spécialisées en JDBC ; les
  valeurs typées validées sont intégrées sans concaténer de valeur libre du
  client.
- [x] Retourner `total` avec la page.

### Résultat attendu

La pagination, le tri serveur et les filtres typés déclarés sont implémentés.
Le script de smoke-tests couvre les tris, les filtres Acte/Logement et le rejet
des valeurs invalides ; il a été exécuté avec succès sur Tomcat/Oracle.

---

## Étape 8 — Endpoint de lookup

### À faire

- [x] Ajouter la route :
  - [x] `GET /api/v1/apj/lookups/{resource}?q=...&limit=20`.
- [x] Fusionner les lookups dans `ApjServlet` et `ApjRegistre`, sans servlet
  dédié.
- [x] Vérifier que les ressources lookup sont dans la liste blanche
  (`communes`, `fokontany`, `logements`, `personnes`, `types-actes`).
- [x] Limiter les résultats :
  - [x] `limit` entre 1 et 100, valeur par défaut 20.
- [x] Chercher seulement dans les champs déclarés rechercheables par le serveur
  (`nom` pour communes, fokontany, logements et types d'actes ;
  `nomcomplet` pour personnes).
- [x] Utiliser le champ valeur et les champs de libellé définis pour cette
  ressource (`id` ; libellé simple ou `nomcomplet`/`prenom`/`nom`).
- [x] Répondre au format simple :

```json
{
  "items": [
    { "value": "FKT001", "label": "Fokotany A" }
  ]
}
```

- [x] Trier les résultats de façon stable (champ de recherche puis identifiant).
- [x] Gérer les erreurs :
  - [x] ressource inconnue → `404` avec `ApiProblem` ;
  - [x] `q` absent, trop court ou avec caractère réservé → `400` ;
  - [x] `limit` invalide → `400` ;
  - [x] méthode autre que GET → `405` avec `Allow: GET`.
- [x] Utiliser le même contrôle de session `UserEJB` que le reste de l’API.
- [x] Construire la recherche via le modèle et `CGenUtil`, sans SQL libre.

### Résultat attendu

Les formulaires Angular chargent leurs listes déroulantes avec recherche depuis
le serveur, sans SQL libre et via un seul servlet.

---

## Étape 9 — Liste blanche et droits serveur

### À faire

- [x] Déclarer les ressources, champs d'écriture et filtres autorisés côté
  serveur (`@ApjRessource` / `@ApjChamp`).
- [x] Refuser toute ressource absente du registre serveur, même si la route
  Angular est cachée.
- [x] N'accepter que les actions explicites prévues (dont `save-with-details`,
  `valider` et `annuler`).
- [x] Déclarer les actions autorisées par ressource via `@ApjAction`/`@ApjActions`
  et vérifier les rôles via `UserEJB` / `ActionRole`.
- [x] Renvoyer `401` sans session et `ApiProblem` pour les refus et erreurs.
- [x] Aligner les identifiants de ressources du registre serveur (`communes`,
  `fokontany`, `logements`, `actes`, `sexes`, `personnes`, `residences`,
  `mariages`, `types-actes`, `types-actes-champs`, `types-actes-necessaires`,
  plus `acte-personne` interne) et des `ResourceMeta` frontend existants
  (`communes`, `fokontany`, `logements`, `actes`, `acte-personne`). Les écrans
  frontend des ressources restantes restent à ajouter.
- [x] Ajouter et exécuter des tests d'intégration pour les refus selon
  rôle/capacité : `testrefus` peut insérer/modifier un Logement mais reçoit
  `403` sur la suppression Logement et la création Commune ; aucune trace de
  suppression n'est écrite.

### Résultat attendu

La liste blanche existe des deux côtés. Le serveur reste la vraie sécurité.

---

## Étape 10 — Maître / détail (`save-with-details`)

### À faire

- [x] Utiliser les méthodes déjà présentes dans `UserEJB` :
  - [x] `createObjectMultiple(...)` ;
  - [x] `updateObjectMultiple(...)` ;
  - [x] `deleteObjectMultiple(...)` : la suppression générique passe par
    `UserEJB.deleteObject`, qui supprime les enfants `ClassMere` dans la même
    transaction ; le test couvre la suppression d'un brouillon `Acte` avec ses
    lignes et ses traces.
- [x] Déclarer côté serveur les relations maître / détail autorisées :
  - [x] pilote `Acte` (`ClassMere`) ;
  - [x] pilote `ActePersonne` (`ClassFille`) ;
  - [x] champ de liaison `idacte`, validé par les métadonnées
    `ClassMere`/`ClassFille` ;
  - [x] champs autorisés du parent : `idtypeacte`, `idcommune`, `iddemandeur`,
    `dateacte`, `dateevenement`, `idlogement`, `designation` ;
  - [x] champ autorisé de la ligne : `idpersonne`.
- [x] Ajouter une action explicite :
  - [x] `POST /api/v1/apj/{resource}/actions/save-with-details` pour la
    création ;
  - [x] `POST /api/v1/apj/{resource}/{id}/actions/save-with-details` pour la
    modification.
- [x] Définir le payload métier consommé par Angular :
  - [x] `parent` ;
  - [x] `lignesAjoutees` (sans identifiant pour les nouvelles lignes) ;
  - [x] `lignesModifiees` (avec identifiant et champs autorisés) ;
  - [x] `lignesSupprimees` (liste d’identifiants).
- [x] Remplir les objets `ClassMere` et `ClassFille` depuis ce payload :
  - [x] seulement les champs autorisés ;
  - [x] lier les enfants au parent avec `idacte` côté serveur ;
  - [x] refuser les lignes modifiées ou supprimées n'appartenant pas au parent ;
  - [x] ne jamais demander à Angular le nom de la classe enfant.
- [x] Appeler `UserEJB` pour sauvegarder le tout.
- [x] Laisser `UserEJB` gérer :
  - [x] une seule transaction ;
  - [x] `commit` ;
  - [x] `rollback` si une ligne échoue.
- [x] Valider le parent et les enfants (`controler`, `controlerUpdate`,
  `controlerDelete`) et traduire les erreurs du modèle en `ApiProblem`.
- [x] En cas d’erreur :
  - [x] retourner `ApiProblem` avec l’erreur ;
  - [x] associer automatiquement le numéro de ligne à chaque erreur métier
    (`lignesAjoutees[i].champ`, `lignesModifiees[i].champ` et clés
    structurelles `lignesAjoutees[i]` / `lignesModifiees[i]` /
    `lignesSupprimees[i]`).
- [x] En cas de succès :
  - [x] retourner `{ parent, details }` relu depuis le modèle de lecture.
- [x] La fiche `GET /api/v1/apj/{resource}/{id}` renvoie `{ parent, details }`
  pour une ressource maître/détail.
- [x] Choisir un premier pilote quand le backend et Angular sont prêts :
  - [x] `Acte` + `ActePersonne`.

### Résultat attendu

Le serveur reçoit un parent et ses lignes enfants dans un JSON clair, les
sauvegarde dans une seule transaction via `UserEJB` et retourne la fiche
maître/détail rechargée.

---

## Étape 11 — Tests serveur

### À faire

- [x] Vérifier que le backend a un moyen simple de lancer les tests.
  - [x] Script `backend/test-api.sh` pour les smoke-tests API locaux.
- [x] Ajouter les smoke-tests ciblés sur l’API :
  - [x] `401` sans `UserEJB` en session ;
  - [x] ressource inconnue refusée ;
  - [x] création, modification et suppression temporaire d’une commune via
    `/api/v1/apj/communes` ;
  - [x] ligne maître/détail étrangère refusée ;
  - [x] création temporaire maître/détail validée ;
  - [x] modification maître/détail avec ajout de ligne ;
  - [x] création Logement avec coordonnées absentes/nulles ramenées à `0`,
    rejet de longitude invalide, lecture de la fiche et cohérence du
    nombre/liste d'occupants ;
  - [x] registre `ApjRegistre` alimenté par les annotations des modèles, sans
    `apj.resources` ;
  - [x] pagination et tri/filtres ciblés ;
  - [x] lookups : recherche, limite, `q` absent/trop court/réservé, lookup
    inconnu, méthode non GET refusée avec `Allow: GET` ;
  - [x] actions : action inconnue refusée, méthode GET refusée, action `annuler`
    réussie, état invalide refusé ;
  - [x] fiche par id sur l'ensemble des ressources (`communes`, `fokontany`,
    `logements`, `actes`, avec `404` sur identifiant inconnu) ;
  - [x] `controlerDelete` bloqué → `409` (Commune, Fokontany, Logement, Acte
    validé et références temporaires) ;
  - [x] validation `controler` → `400` (longitude hors limites) ;
  - [x] vérifier le format complet `PageResult` (`rows`, `page`, `pageSize`,
    `total`) et `ApiProblem` (`application/problem+json`, `status`, `title`,
    `detail`/`errors`) sur chaque cas ;
  - [x] action `valider` réussie sur un acte créé (`etat=11`, trace
    `Validation`) ;
  - [x] `etat` et `iduser` remplis par `UserEJB` vérifiés explicitement
    (`etat=1`, `iduser` du connecté, refus des champs fournis par le client) ;
  - [x] pas de champ `classe` / `nomtable` accepté vérifié par un test dédié ;
  - [x] tri et filtre autorisés ;
  - [x] tri ou filtre interdit refusé ;
  - [x] `pageSize` hors valeur autorisée refusé par un test dédié (`10` → `400`) ;
  - [x] maître / détail avec `rollback` si une ligne échoue (parent, ajout,
    suppression de ligne et base inchangés) ;
  - [x] test optionnel de refus de rôle (`APJ_TEST_DENIED_USER`) exécuté avec
    `testrefus` (`403`, traces vérifiées) ;
  - [x] erreurs indexées `lignesAjoutees[i]` / `lignesModifiees[i]` /
    `lignesSupprimees[i]` couvertes ;
  - [x] enrichissement `points` couvert (communes/fokontany/logements,
    `Polygon`/`MultiPolygon`, GeoJSON invalide/vide, logement à `0`, y compris
    listes/fiches/écritures/actions) ;
  - [x] catalogues de référence couverts (IDs, valeurs par défaut, unicité,
    validations, champs immuables, nulls explicites, dépendances et cycles,
    gardes de suppression) ;
  - [x] personnes, résidences et mariages couverts (validations, contraintes
    de dates/périodes, unicité, auto-exclusion en modification, gardes de
    suppression) ;
  - [x] tableau de bord couvert (valeurs/ordre, erreurs indexées, paramètres
    inconnus/répétés, `405`/`Allow: GET`, `401`) ;
  - [x] retrait des JSP/assets hérités couvert (`404` sur les anciennes URLs,
    contenu source limité à `WEB-INF/web.xml`).
- [x] Lancer les tests sur Tomcat/Oracle après déploiement du WAR :
  `backend/test-api.sh` passe avec le compte `admin` et avec le compte
  `testrefus` (`APJ_TEST_ORACLE_CONTAINER=oracle`).

### Résultat attendu

L’API générique est protégée par des tests. Une erreur de sécurité ou de
transaction est détectée avant de casser les écrans.

---

## Critères de fin de Priorité 2

- [x] La recherche accepte `page`, `pageSize`, `sort`, `order` et les filtres
  typés déclarés, avec validation serveur.
- [x] Les ressources, champs d'écriture et filtres sont limités par des listes
  blanches.
- [x] L'endpoint de lookup répond au format `{ items: [{ value, label }] }`.
- [x] Les droits par rôle et le refus des actions interdites sont vérifiés par
  des tests d'intégration serveur.
- [x] Le maître / détail fonctionne via `UserEJB` dans une transaction et la
  fiche expose `{ parent, details }`.
- [x] Tester explicitement le rollback d'une ligne enfant invalide.
- [x] Terminer et exécuter les tests serveur pour pagination, filtres, lookups,
  droits, erreurs et actions.
- [x] Les smoke-tests API locaux passent après les dernières modifications.

---

## Travaux complémentaires réalisés

- [x] Exposer les catalogues de référence (`sexes`, `types-actes`,
  `types-actes-champs`, `types-actes-necessaires`) avec préfixes `TAC`/`TNE`,
  `type_acte.id` stable à la création et immuable, colonnes numériques
  nullables sérialisées `null`, validations et gardes de suppression.
- [x] Exposer `personnes` avec `datedeces` en lecture seule dans le CRUD
  générique et validations sexe/dates/parents.
- [x] Exposer `residences` et `mariages` avec validation des références, dates,
  actes, unicité et périodes.
- [x] Enrichir les réponses géographiques de `points` via `GeoJsonService` sur
  la même connexion, sans endpoint `/geo/*` ni `FeatureCollection`.
- [x] Exposer le tableau de bord unique `GET /api/v1/apj/dashboard` à partir
  de `DashboardLib.charger(...)`, sans endpoints de rapports séparés.
- [x] Retirer les JSP/assets hérités et conserver uniquement
  `WEB-INF/web.xml` dans le webapp.
- [x] Exposer `GET /api/v1/apj/metadata` (authentifié, `GET` seul) avec le
  contrat complet, les champs virtuels `points`, les choix statiques, les
  lookups, les relations sans SQL et les capacités/actions effectives selon
  les rôles. Vérifié par `backend/test-api.sh` avec l'administrateur et le
  compte restreint `testrefus` (capacités Logement `create`/`update` seulement,
  aucune action Acte, `403` sur les opérations refusées).

---

## Ce qui existe déjà et ne doit pas être refait

- [x] Les modèles dans `backend/src/main/java/commune` :
  - [x] validations et contrôles CRUD (`controler`, `controlerUpdate`,
    `controlerDelete`) ;
  - [x] `createObject`, `updateObject` ;
  - [x] `ClassMere` / `ClassFille` pour `Acte` / `ActePersonne`.
- [x] `UserEJB` / `UserEJBBean` fournissent CRUD, transactions, rôles et
  méthodes d'état, ainsi que les opérations maître/détail et les lectures
  paginées.
- [x] `ApiProblem` et `ApiException`.
- [x] `AuthServlet` expose le login JSON utilisé par Angular et place
  `UserEJB` dans la session sous `"u"` ; le login JSP historique a été retiré.

---

## Hors périmètre de ce todo

À garder pour la Priorité 3 ou après :

- [ ] recettes et écrans spéciaux (seul le tableau de bord unique
  `GET /api/v1/apj/dashboard` est exposé) ;
- [ ] pont avec les anciens JSP (supprimés) ;
- [ ] compatibilité des anciennes URLs (anciens JSP/assets supprimés) ;
- [ ] endpoints GeoJSON dédiés `/geo/*` ou `FeatureCollection` (remplacés par
  l'enrichissement `points` des réponses CRUD) ;
- [ ] permissions fines par champ ;
- [ ] actions en masse, export, cache avancé.
