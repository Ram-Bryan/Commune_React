# Todo serveur Java — Priorités 1 et 2

## Objectif

Faire évoluer l'API Java au-dessus des modèles APJ et de `UserEJB`, en gardant
des registres explicites et en évitant les règles métier dans la couche HTTP.

## État actuel

- `AuthServlet` fournit login/logout/session JSON et `SessionApj` protège les
  endpoints.
- `ApjServlet` expose un registre de ressources explicite pour
  `/api/v1/apj/*`; il n'utilise pas de scan automatique de classes.
- `ApjRestService` relie les opérations APJ à `UserEJB` dans une transaction.
  Le pilote `Acte + ActePersonne` utilise `save-with-details`.
- Les lookups disposent d'un registre distinct. Fokontany a aussi son servlet
  CRUD dédié ; l'ancien endpoint Commune est encore présent.
- Logement est pris en charge, avec des chemins JDBC ciblés pour les
  coordonnées nullables. Leur audit et les droits associés restent à vérifier.
- `backend/test-api.sh` contient des smoke-tests locaux ; ils ne couvrent pas
  encore toute la matrice des droits, filtres, erreurs et transactions.

La cible n'est pas le scan réflexif : les classes et champs accessibles
doivent rester déclarés explicitement dans des listes blanches.

Ne pas confondre avec le `CommuneService` côté Angular.

---

## Principes à respecter

- [x] Les ressources, champs d'écriture et filtres sont définis côté serveur.
- [x] Les noms de classe, de table, les actions libres et le SQL ne viennent
  pas du navigateur.
- [x] Les opérations génériques passent par les modèles APJ et `UserEJB`.
- [x] L'utilisateur est récupéré depuis la session sous `"u"`.
- [ ] Vérifier les droits métier par opération côté serveur ; les capacités
  Angular ne sont pas une autorisation.
- [ ] Auditer les exceptions JDBC (Logement et endpoint historique Commune).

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

## Correspondance avec `MANQUE-SERVEUR.md`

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
- [x] Déclarer explicitement les ressources exposées ; aucune classe n'est
  chargée depuis un nom fourni par le navigateur.
- [ ] Clarifier le rôle de `apj.resources` : la propriété est présente, mais le
  registre effectif de `ApjServlet` est explicite dans le code.

### Résultat attendu

Le contrat HTTP est fixé avant d’écrire le servlet. Le frontend et le backend peuvent travailler avec les mêmes noms.

---

## Étape 1 — Créer `ApjServlet` générique

### À faire

- [x] Créer `backend/src/main/java/commune/api/ApjServlet.java`.
- [x] Déclarer `ApjServlet` dans `backend/src/main/webapp/WEB-INF/web.xml` :
  - [x] `servlet-name` ;
  - [x] `servlet-class` ;
  - [x] `url-pattern` = `/api/v1/apj/*`.
- [x] Déclarer explicitement les ressources, leurs modèles, filtres et champs
  autorisés dans le registre serveur.
- [x] Refuser les ressources qui ne sont pas dans ce registre.
- [x] Garder le scan automatique et le registre `*` hors de la cible : une
  ressource doit être ajoutée explicitement au registre serveur.
- [ ] Décider si `apj.resources` doit réellement piloter ce registre ; la
  propriété existe, mais `ApjServlet` utilise actuellement son propre registre
  explicite.
- [ ] Ajouter au démarrage un log lisible des ressources exposées.
- [x] Garder des adaptations spécialisées seulement quand elles répondent à un
  besoin concret (maître/détail, coordonnées nullables), sans accepter de
  classe ou de SQL fourni par le client.

### Résultat attendu

Une seule route `/api/v1/apj/*` sert toutes les ressources autorisées. Ajouter une ressource ne demande pas de recopier un servlet.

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

`ApjServlet` utilise le même `UserEJB` que les anciens JSP. On garde l’utilisateur connecté, `iduser`, les rôles et la session.

---

## Étape 3 — CRUD générique avec le modèle et `UserEJB`

### À faire

- [x] Définir les routes de base :
  - [x] `GET /api/v1/apj/{resource}` : liste paginée ;
  - [x] `GET /api/v1/apj/{resource}/{id}` : fiche ;
  - [x] `POST /api/v1/apj/{resource}` : création ;
  - [x] `PUT` ou `PATCH /api/v1/apj/{resource}/{id}` : modification ;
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
- [ ] Vérifier les contrôles de rôles et les traces `iduser` sur chaque
  opération et chaque adaptation spécialisée.
- [x] Utiliser `UserEJB`/`CGenUtil` pour les lectures paginées génériques et
  produire `rows`, `page`, `pageSize`, `total`.
- [ ] Remplacer ou documenter les exceptions JDBC ciblées : Logement et anciens
  endpoints dédiés.
- [x] Convertir validation, conflit, absence et erreurs inattendues en
  réponses `ApiProblem` sans détail technique sensible.
- [x] Ne jamais accepter `classe` ou `nomtable` venant du navigateur.

### Résultat attendu

Le CRUD générique passe par les modèles et `UserEJB`. Les adaptations JDBC
spécifiques restent identifiées et doivent être auditées avant généralisation.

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
- [ ] Vérifier l'alignement complet des anciennes routes dédiées avec ce format.

### Résultat attendu

Angular reçoit toujours la même forme. Un seul endroit gère les erreurs et la pagination.

---

## Étape 5 — Actions explicites

### À faire

- [x] Ajouter une route d'action explicite `POST .../actions/save-with-details`
  pour le pilote Acte.
- [x] Garder la suppression simple en `DELETE`.
- [ ] Déclarer les actions autorisées côté serveur, une par une :
  - [ ] `valider` ;
  - [ ] `annuler` ;
  - [ ] plus tard `payer`, `finaliser`, etc.
- [ ] Pour chaque action autorisée, appeler la méthode `UserEJB` correspondante :
  - [ ] `u.validerObject(objet)` ;
  - [ ] `u.annulerObject(objet)` ;
  - [ ] `u.payerObject(objet)` ;
  - [ ] `u.finaliser(objet)` ;
  - [ ] `u.changeState(objet, acteFixe)` avec un `acte` fixé par le serveur.
- [ ] Vérifier avant l’action :
  - [ ] la ressource est autorisée ;
  - [ ] l’objet existe ;
  - [ ] l’action est autorisée pour cette ressource ;
  - [ ] l’utilisateur a le droit ;
  - [ ] l’état actuel de l’objet permet l’action.
- [x] Ne jamais accepter un nom d’action libre ni une chaîne `acte` venant du navigateur.
- [ ] Retourner :
  - [ ] l’objet mis à jour en cas de succès ;
  - [ ] `ApiProblem` en cas d’erreur.
- [ ] Ne pas réécrire les règles métier dans le servlet.

### Résultat attendu

Les actions métier passent par un mécanisme commun et explicite. Le serveur garde toujours le contrôle des actions autorisées.

---

## Étape 6 — Migrer les communes et supprimer le prototype

### À faire

- [x] Faire passer les écrans APJ Commune vers `/api/v1/apj/communes`.
- [ ] Vérifier avec `Commune` + `UserEJB` :
  - [ ] liste paginée ;
  - [ ] fiche ;
  - [ ] création ;
  - [ ] modification ;
  - [ ] suppression ;
  - [ ] `controlerDelete` bloque bien une commune référencée.
- [ ] Supprimer `backend/src/main/java/commune/api/CommuneService.java`.
- [ ] Retirer ou désactiver `CommuneServlet` après la migration du frontend :
  - [ ] supprimer son entrée dans `web.xml` ;
  - [ ] garder une redirection temporaire seulement si nécessaire.
- [x] Garder les formats et utilitaires utiles (`PageResult`, `ApiProblem`, conversion des erreurs).
- [ ] Vérifier qu’il ne reste plus de SQL manuel dans les chemins API actifs.
  L'ancien endpoint `/api/v1/communes` reste mappé pour compatibilité.

### Résultat attendu

Les écrans APJ Commune utilisent le même chemin générique que les autres
ressources. L'ancien endpoint `CommuneServlet` + `CommuneService` reste
disponible temporairement et doit être retiré après vérification de compatibilité.

---

## Critères de fin de Priorité 1

- [x] `ApjServlet` expose `/api/v1/apj/*` avec un registre serveur explicite.
- [ ] La source de configuration du registre est clarifiée et les ressources
  exposées sont journalisées au démarrage.
- [x] `ApjServlet` récupère `UserEJB` depuis la session et répond `401` si absent.
- [x] Le CRUD APJ générique fonctionne via les modèles et `UserEJB` pour les
  ressources prises en charge.
- [x] Les routes APJ utilisent des réponses paginées et `ApiProblem`.
- [ ] Les droits métier par rôle et les traces doivent être vérifiés de bout en bout.
- [x] Le navigateur ne peut envoyer ni nom de classe, ni nom de table, ni SQL.
- [x] Les écrans APJ Commune utilisent `ApjServlet` + `UserEJB`.
- [ ] L'ancien `CommuneServlet` / `CommuneService` demeure mappé ; suppression
  après validation de compatibilité.

---

# Priorité 2 — Important, peut attendre le premier écran MVP

## Étape 7 — Recherche générique : tri, filtres, taille de page

### À faire

- [x] Accepter `page` et `pageSize` et borner la taille serveur à
  `25`, `50`, `100` ou `200`.
- [x] Implémenter `sort` / `order` côté serveur et n'autoriser que les colonnes
  déclarées ; refuser les colonnes inconnues et les directions invalides.
- [x] Limiter les filtres texte aux champs explicitement déclarés pour chaque
  ressource.
- [x] Ajouter les filtres typés nombre, date, booléen et select avec validation
  stricte côté serveur. Les filtres Acte date/nombre/select et Logement nombre
  sont exposés; aucun champ booléen métier n'est actuellement proposé en filtre.
- [x] Construire les lectures génériques avec `UserEJB` / `CGenUtil`.
- [x] Garder les lectures Acte et Logement spécialisées en JDBC préparé pour
  les filtres typés, sans concaténer de valeurs venant du client.
- [x] Retourner `total` avec la page.

### Résultat attendu

La pagination, le tri serveur et les filtres typés déclarés sont implémentés.
Les smoke-tests couvrent les tris, les filtres Acte/Logement et le rejet des
valeurs invalides.

---

## Étape 8 — Endpoint de lookup

### À faire

- [x] Ajouter la route :
  - [x] `GET /api/v1/apj/lookups/{resource}?q=...&limit=20`.
- [x] Vérifier que les ressources lookup sont dans la liste blanche
  (`communes`, `fokontany`, `logements`, `personnes`, `types-actes`).
- [x] Limiter les résultats :
  - [x] `limit` par défaut et maximum serveur.
- [x] Chercher seulement dans les champs déclarés rechercheables par le serveur (`nom`).
- [x] Utiliser le champ valeur et le champ libellé définis pour cette ressource (`id`, `nom`).
- [x] Répondre au format simple :

```json
{
  "items": [
    { "value": "FKT001", "label": "Fokotany A" }
  ]
}
```

- [x] Trier les résultats de façon stable (par libellé puis identifiant).
- [x] Gérer les erreurs :
  - [x] ressource inconnue → `404` avec `ApiProblem` ;
  - [x] `q` trop court → `400` ;
  - [x] `limit` invalide → `400`.
- [x] Utiliser le même contrôle de session `UserEJB` que le reste de l’API.

### Résultat attendu

Les formulaires Angular peuvent charger leurs listes déroulantes avec recherche depuis le serveur, sans SQL libre.

---

## Étape 9 — Liste blanche et droits serveur

### À faire

- [x] Déclarer explicitement les ressources, champs d'écriture et filtres
  autorisés côté serveur.
- [x] Refuser toute ressource absente du registre serveur, même si la route
  Angular est cachée.
- [x] N'accepter que les actions explicites prévues (dont `save-with-details`).
- [ ] Centraliser/compléter les capacités et actions autorisées par ressource,
  puis vérifier les rôles via `UserEJB` / `ActionRole`.
- [x] Renvoyer `401` sans session et `ApiProblem` pour les refus et erreurs.
- [x] Aligner les identifiants de ressources du registre serveur et du
  `ResourceMeta` frontend.
- [ ] Ajouter des tests d'intégration pour les refus selon rôle/capacité.

### Résultat attendu

La liste blanche existe des deux côtés. Le serveur reste la vraie sécurité.

---

## Étape 10 — Maître / détail (`save-with-details`)

### À faire

- [x] Utiliser les méthodes déjà présentes dans `UserEJB` :
  - [x] `createObjectMultiple(...)` ;
  - [x] `updateObjectMultiple(...)` ;
  - [ ] `deleteObjectMultiple(...)`.
- [x] Déclarer côté serveur les relations maître / détail autorisées :
  - [x] pilote `Acte` (`ClassMere`) ;
  - [x] pilote `ActePersonne` (`ClassFille`) ;
  - [x] champ de liaison `idacte` ;
  - [x] champs autorisés du parent : `idtypeacte`, `idcommune`, `iddemandeur`, `dateacte`, `dateevenement`, `idlogement`, `designation` ;
  - [x] champ autorisé de la ligne : `idpersonne`.
- [x] Ajouter une action explicite :
  - [x] `POST /api/v1/apj/{resource}/actions/save-with-details` pour la création ;
  - [x] `POST /api/v1/apj/{resource}/{id}/actions/save-with-details` pour la modification.
- [x] Définir le payload métier consommé par Angular :
  - [x] `parent` ;
  - [x] `lignesAjoutees` (sans identifiant pour les nouvelles lignes) ;
  - [x] `lignesModifiees` (avec identifiant) ;
  - [x] `lignesSupprimees` (liste d’identifiants).
- [x] Remplir les objets `ClassMere` et `ClassFille` depuis ce payload :
  - [x] seulement les champs autorisés ;
  - [x] lier les enfants au parent avec `idacte` côté serveur ;
  - [x] ne jamais demander à Angular le nom de la classe enfant.
- [x] Appeler `UserEJB` pour sauvegarder le tout.
- [x] Laisser `UserEJB` gérer :
  - [x] une seule transaction ;
  - [x] `commit` ;
  - [x] `rollback` si une ligne échoue.
- [x] Valider le parent et les enfants (`controler`, `controlerUpdate`, `controlerDelete`).
- [x] En cas d’erreur :
  - [x] retourner `ApiProblem` avec l’erreur ;
  - [ ] associer automatiquement le numéro de ligne à chaque erreur métier.
- [x] En cas de succès :
  - [x] retourner l’objet complet avec ses lignes.
- [x] Choisir un premier pilote quand le backend et Angular sont prêts :
  - [x] `Acte` + `ActePersonne`.

### Résultat attendu

Le serveur sait recevoir un parent et ses lignes enfants dans un JSON clair, et les sauvegarder dans une seule transaction via `UserEJB`.

---

## Étape 11 — Tests serveur

### À faire

- [x] Vérifier que le backend a un moyen simple de lancer les tests.
  - [x] Script `backend/test-api.sh` pour les smoke-tests API locaux.
- [x] Ajouter les smoke-tests ciblés sur l’API :
  - [x] `401` sans `UserEJB` en session ;
  - [x] ressource inconnue refusée ;
  - [x] création/modification/suppression temporaire d’une commune ;
  - [x] ligne maître/détail étrangère refusée ;
  - [x] création temporaire maître/détail validée ;
  - [x] création Logement avec coordonnées nulles, rejet de longitude invalide,
    lecture de la fiche et cohérence du nombre/liste d'occupants.
  - [ ] registre explicite `apj.resources=communes,fokotany` ;
  - [x] pagination et tri/filtres ciblés ;
  - [ ] fiche par id sur l'ensemble des ressources ;
  - [ ] création via `UserEJB` ;
  - [ ] modification via `UserEJB` ;
  - [ ] suppression via `UserEJB` ;
  - [ ] `controlerDelete` bloqué → `409` ;
  - [ ] validation `controler` → `400` avec erreurs par champ ;
  - [ ] format `PageResult` ;
  - [ ] format `ApiProblem` ;
  - [ ] action autorisée (`valider`, `annuler`) ;
  - [ ] action non autorisée refusée ;
  - [ ] `etat` et `iduser` remplis par `UserEJB` ;
  - [ ] pas de champ `classe` / `nomtable` accepté ;
  - [x] tri et filtre autorisés ;
  - [x] tri ou filtre interdit refusé ;
  - [ ] `pageSize` limité (la validation existe, le cas limite reste à tester) ;
  - [ ] lookup backend avec recherche et limite ;
  - [ ] lookup ressource interdite refusé ;
  - [ ] maître / détail réussi ;
  - [ ] maître / détail avec `rollback` si une ligne échoue.
- [ ] Lancer les tests avant et après chaque étape.

### Résultat attendu

L’API générique est protégée par des tests. Une erreur de sécurité ou de transaction est détectée avant de casser les écrans.

---

## Critères de fin de Priorité 2

- [x] La recherche accepte `page`, `pageSize`, `sort`, `order` et les filtres
  typés déclarés, avec validation serveur.
- [x] Les ressources, champs d'écriture et filtres texte sont limités par des
  listes blanches.
- [x] L'endpoint de lookup répond au format `{ items: [{ value, label }] }`.
- [ ] Les droits par rôle et le refus des actions interdites sont vérifiés par
  des tests serveur.
- [x] Le pilote maître / détail fonctionne via `UserEJB` dans une transaction.
- [ ] Tester explicitement le rollback d'une ligne enfant invalide.
- [ ] Compléter les tests serveur pour pagination, filtres, lookups, droits,
  erreurs et actions.
- [x] Les smoke-tests API locaux passent.

---

## Ce qui existe déjà et ne doit pas être refait

- [x] Les modèles dans `backend/src/main/java/commune` :
  - [x] validations et contrôles CRUD (`controler`, `controlerUpdate`, `controlerDelete`) ;
  - [x] `createObject`, `updateObject` ;
  - [x] `ClassMere` / `ClassFille` pour `Acte` / `ActePersonne`.
- [x] `UserEJB` / `UserEJBBean` fournissent CRUD, transactions, rôles et
  méthodes d'état, ainsi que les opérations maître/détail et `getDataPage`.
- [x] `ApiProblem` et `ApiException`.
- [x] Le login JSP historique place `UserEJB` dans la session sous `"u"`.
- [x] `AuthServlet` expose aussi le login JSON utilisé par Angular.

---

## Hors périmètre de ce todo

À garder pour la Priorité 3 ou après :

- [ ] endpoint complet de métadonnées venant du backend ;
- [ ] recettes et écrans spéciaux ;
- [ ] pont avec les anciens JSP ;
- [ ] compatibilité des anciennes URLs ;
- [ ] permissions fines par champ ;
- [ ] actions en masse, export, cache avancé ;
