# Todo serveur Java — Priorités 1 et 2

## Objectif

Créer une API HTTP générique au-dessus des modèles Java et de `UserEJB`.

Le but n’est **pas** de créer un service avec du SQL par ressource :

- les classes de `java/commune` étendent `ClassMAPTable`, `ClassMere`, `ClassFille`, `ClassEtat`, etc. ;
- ces classes contiennent déjà les champs, les validations (`controler`, `controlerUpdate`, `controlerDelete`) et parfois `createObject` / `updateObject` ;
- `UserEJB` et `UserEJBBean` contiennent déjà le CRUD, les actions, les transactions, `etat` / `iduser`, les rôles et le maître / détail.

Le travail serveur consiste à créer **une seule couche HTTP** (`ApjServlet`) qui appelle ces objets et `UserEJB`.

Attention :

- le `CommuneService` côté serveur (`commune/api/CommuneService.java`) est juste un test ;
- il ne doit pas exister dans la cible ;
- il fait du SQL manuel, ce qui est contre la façon APJ ;
- il sera supprimé après la migration vers `ApjServlet` + `UserEJB`.

Ne pas confondre avec le `CommuneService` côté Angular.

---

## Principes à respecter

- [ ] Pas de service SQL par table.
- [ ] Pas de `CommuneService`, `FokotanyService`, etc.
- [ ] Le modèle et `UserEJB` font le travail métier et la transaction.
- [ ] `ApjServlet` ne fait que traduire HTTP vers le modèle et `UserEJB`.
- [ ] Toujours récupérer `UserEJB` depuis la session (`"u"`).
- [ ] Ne jamais accepter depuis le navigateur :
  - [ ] un nom de classe Java ;
  - [ ] un nom de table (`nomtable`) ;
  - [ ] un nom d’action libre ;
  - [ ] du SQL ou un champ non autorisé.
- [ ] Toute autorisation est vérifiée côté serveur. Cacher un bouton ou une route Angular n’est pas une sécurité.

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

- [x] Décider du fichier de configuration :
  - [ ] réutiliser `backend/src/main/resources/apj.properties` ;
  - [ ] ou créer un fichier dédié `apj.resources.properties`.
- [x] Ajouter la propriété :
  - [ ] `apj.resources=*`.
- [x] Définir le préfixe d’API :
  - [ ] `/api/v1/apj/*`.
- [x] Définir les formats JSON communs :
  - [ ] liste paginée : `rows`, `page`, `pageSize`, `total` ;
  - [ ] erreur : `status`, `title`, `detail`, `errors`.
- [x] Définir les codes HTTP simples :
  - [ ] `200` lecture / modification ;
  - [ ] `201` création ;
  - [ ] `400` données invalides ;
  - [ ] `401` utilisateur non connecté ;
  - [ ] `403` action ou ressource interdite ;
  - [ ] `404` ressource ou id inconnu ;
  - [ ] `409` conflit (par exemple suppression bloquée par `controlerDelete`) ;
  - [ ] `500` erreur imprévue.
- [x] Définir comment un nom d’URL devient une classe du modèle :
  - [ ] règle claire et fixe, par exemple `communes` → `commune.Commune` ;
  - [ ] construire un registre au démarrage ;
  - [ ] ne jamais charger une classe à partir d’un nom fourni par le navigateur.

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
- [ ] Au démarrage (`init`), scanner le paquet `commune` :
  - [ ] garder seulement les classes qui étendent `ClassMAPTable` ;
  - [ ] ignorer les classes abstraites ;
  - [ ] ignorer les vues `*Lib` ;
  - [ ] ignorer les classes sans constructeur vide utilisable ;
  - [ ] construire le registre nom d’URL → classe.
- [ ] Construire le registre à partir de `apj.resources` :
  - [ ] `*` : scan automatique de tout le paquet `commune` ;
  - [x] liste explicite en place : `apj.resources=communes,fokontany,actes,logements` ;
  - [ ] le changement de configuration ne doit pas demander de changer le code.
- [ ] Afficher dans les logs la liste des ressources exposées au démarrage.
- [ ] Prévoir un petit « handler » spécifique seulement si une ressource a un comportement particulier.
- [ ] Pas de `CommuneResource`, `FokotanyResource`, etc. par défaut.

### Résultat attendu

Une seule route `/api/v1/apj/*` sert toutes les ressources autorisées. Ajouter une ressource ne demande pas de recopier un servlet.

---

## Étape 2 — Récupérer `UserEJB` depuis la session

### À faire

- [x] Dans `ApjServlet`, récupérer l’utilisateur une fois par requête :
  - [x] `UserEJBBean u = SessionApj.exiger(req)`.
- [x] Si `u` est absent :
  - [x] répondre `401` avec `ApiProblem` ;
  - [ ] ne pas continuer sans utilisateur.
- [ ] En développement local seulement :
  - [ ] autoriser éventuellement un `new UserEJBBean()` de secours ;
  - [ ] mettre ce comportement derrière un drapeau explicite ;
  - [ ] le retirer ou le désactiver avant le déploiement.
- [ ] Ne jamais créer un `new UserEJBBean()` à chaque opération en production.
- [ ] Plus tard, si Angular a son propre login :
  - [ ] créer un petit endpoint de login ;
  - [ ] appeler `u.testLogin(...)` comme le JSP ;
  - [ ] mettre le `u` connecté dans la session ;
  - [ ] `ApjServlet` réutilise ensuite ce même `u`.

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
  - [ ] convertir l’objet retourné en JSON simple.
- [ ] Utiliser les méthodes existantes de `UserEJB` :
  - [ ] `u.createObject(objet)` ;
  - [ ] `u.updateObject(objet)` ;
  - [ ] `u.deleteObject(objet)`.
- [ ] Laisser `UserEJB` gérer :
  - [ ] les validations `controler`, `controlerUpdate`, `controlerDelete` ;
  - [ ] les transactions `commit` / `rollback` ;
  - [ ] `etat` et `iduser` ;
  - [ ] les rôles `ActionRole`.
- [ ] Pour la liste paginée :
  - [ ] utiliser `UserEJB` / `CGenUtil` et le modèle existant ;
  - [ ] ne pas écrire de SQL spécifique par ressource ;
  - [ ] construire le résultat au format `rows`, `page`, `pageSize`, `total`.
- [ ] Convertir les exceptions du modèle en erreurs HTTP propres :
  - [ ] `ValidationException` → `400` avec `errors` par champ ;
  - [ ] erreur de suppression bloquée → `409` ;
  - [ ] objet introuvable → `404` ;
  - [ ] autre erreur → `500` sans exposer de détail technique sensible.
- [ ] Ne jamais accepter `classe` ou `nomtable` venant du navigateur.

### Résultat attendu

Le CRUD générique passe par les modèles et `UserEJB`. Le servlet ne contient pas de logique métier ni de SQL par table.

---

## Étape 4 — Format commun des réponses et des erreurs

### À faire

- [x] Créer un petit utilitaire commun pour écrire :
  - [x] un objet JSON ;
  - [x] une liste paginée `PageResult` ;
  - [x] une erreur `ApiProblem` ;
  - [x] la conversion exception → réponse HTTP.
- [ ] Réutiliser `ApiProblem` et `ApiException` existants si possible :
  - [ ] les déplacer dans un package commun si besoin.
- [ ] Format liste :
  - [ ] `rows` ;
  - [ ] `page` ;
  - [ ] `pageSize` ;
  - [ ] `total`.
- [ ] Format erreur :
  - [ ] `status` ;
  - [ ] `title` ;
  - [ ] `detail` ;
  - [ ] `errors` (tableau ou objet champ → message).
- [ ] Utiliser ce format sur toutes les routes de `ApjServlet`.
- [ ] Fixer un format commun pour les dates et les nombres.
- [ ] Vérifier que toutes les erreurs du servlet passent par ce format.

### Résultat attendu

Angular reçoit toujours la même forme. Un seul endroit gère les erreurs et la pagination.

---

## Étape 5 — Actions explicites

### À faire

- [ ] Ajouter une route d’action :
  - [ ] `POST /api/v1/apj/{resource}/{id}/actions/{action}`.
- [ ] Garder la suppression simple en `DELETE` (ou aussi une action si besoin).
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
- [ ] Ne jamais accepter un nom d’action libre ni une chaîne `acte` venant du navigateur.
- [ ] Retourner :
  - [ ] l’objet mis à jour en cas de succès ;
  - [ ] `ApiProblem` en cas d’erreur.
- [ ] Ne pas réécrire les règles métier dans le servlet.

### Résultat attendu

Les actions métier passent par un mécanisme commun et explicite. Le serveur garde toujours le contrôle des actions autorisées.

---

## Étape 6 — Migrer les communes et supprimer le prototype

### À faire

- [ ] Faire passer les écrans Angular des routes `/api/v1/communes` vers `/api/v1/apj/communes` (ou l’URL définie par le registre).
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
- [ ] Garder les formats et utilitaires utiles (`PageResult`, `ApiProblem`, conversion des erreurs).
- [ ] Vérifier qu’il ne reste plus de SQL manuel dans le chemin API des communes.

### Résultat attendu

Les communes utilisent le même chemin que les autres ressources. Le prototype `CommuneServlet` + `CommuneService` n’existe plus.

---

## Critères de fin de Priorité 1

- [ ] Un seul `ApjServlet` expose `/api/v1/apj/*`.
- [ ] La configuration `apj.resources=*` fonctionne et la liste des ressources est loggée.
- [ ] Le registre peut passer à une liste explicite sans changement de code.
- [ ] `ApjServlet` récupère `UserEJB` depuis la session et répond `401` si absent.
- [ ] Le CRUD générique fonctionne via le modèle et `UserEJB`.
- [ ] Les réponses et erreurs ont le même format pour toutes les ressources.
- [ ] Les actions explicites fonctionnent et appellent les méthodes de `UserEJB`.
- [ ] Le navigateur ne peut envoyer ni nom de classe, ni nom de table, ni action libre.
- [ ] Les communes passent par `ApjServlet` + `UserEJB`.
- [ ] `CommuneService` et `CommuneServlet` sont supprimés du chemin actif.

---

# Priorité 2 — Important, peut attendre le premier écran MVP

## Étape 7 — Recherche générique : tri, filtres, taille de page

### À faire

- [ ] Ajouter les paramètres génériques :
  - [ ] `page` ;
  - [ ] `pageSize` ;
  - [ ] `sort` ;
  - [ ] `order` (`asc` / `desc`) ;
  - [ ] `champ=valeur` pour les filtres.
- [ ] Limiter la taille de page :
  - [ ] valeurs prévues : `25`, `50`, `100`, `200` ;
  - [ ] refuser ou ramener à un maximum serveur.
- [ ] Autoriser le tri seulement sur des colonnes déclarées :
  - [ ] vérifier le nom du champ ;
  - [ ] traduire vers une colonne sûre ;
  - [ ] refuser tout autre champ.
- [ ] Gérer les filtres par type :
  - [ ] texte ;
  - [ ] nombre ;
  - [ ] date ;
  - [ ] booléen ;
  - [ ] select.
- [ ] Valider le format des valeurs (date, nombre) avant la requête.
- [ ] Construire la requête avec des paramètres liés, jamais par concaténation de texte venant du navigateur.
- [ ] Utiliser les méthodes `UserEJB` / `CGenUtil` existantes quand c’est possible :
  - [ ] `getDataPage(...)` ;
  - [ ] pas de nouveau service SQL par ressource.
- [ ] Retourner aussi le total et, si utile, le tri appliqué.

### Résultat attendu

Le serveur accepte le tri, les filtres date/nombre et la taille de page pour toutes les ressources autorisées, sans SQL libre venant du navigateur.

---

## Étape 8 — Endpoint de lookup

### À faire

- [x] Ajouter la route :
  - [x] `GET /api/v1/apj/lookups/{resource}?q=...&limit=20`.
- [x] Vérifier que la ressource lookup est dans la liste blanche (`communes`, `fokontany`, `personnes`, `types-actes`).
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

- [ ] Centraliser dans un seul endroit :
  - [ ] les ressources autorisées ;
  - [ ] les actions autorisées par ressource ;
  - [ ] les capacités : `list`, `read`, `create`, `update`, `delete` ;
  - [ ] les champs autorisés en lecture / écriture ;
  - [ ] les champs rechercheables et triables.
- [ ] Refuser toute ressource non enregistrée, même si la route Angular est cachée.
- [ ] Refuser toute action non déclarée pour cette ressource.
- [ ] Vérifier les droits avec `UserEJB` / `ActionRole` et les capacités de la ressource.
- [ ] Répondre :
  - [ ] `404` ou `403` avec `ApiProblem` pour une ressource inconnue ;
  - [ ] `403` pour une action non autorisée ;
  - [ ] `401` si la session n’a pas d’utilisateur.
- [ ] Aligner les noms de ressources et de capacités avec les descriptions Angular (`ResourceMeta`).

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
  - [ ] scan `apj.resources=*` ;
  - [ ] registre explicite `apj.resources=communes,fokotany` ;
  - [ ] liste paginée ;
  - [ ] fiche par id ;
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
  - [ ] tri et filtre autorisés ;
  - [ ] tri ou filtre interdit refusé ;
  - [ ] `pageSize` limité ;
  - [ ] lookup avec recherche et limite ;
  - [ ] lookup ressource interdite refusé ;
  - [ ] maître / détail réussi ;
  - [ ] maître / détail avec `rollback` si une ligne échoue.
- [ ] Lancer les tests avant et après chaque étape.

### Résultat attendu

L’API générique est protégée par des tests. Une erreur de sécurité ou de transaction est détectée avant de casser les écrans.

---

## Critères de fin de Priorité 2

- [ ] La recherche accepte `page`, `pageSize`, `sort`, `order` et les filtres typés, avec validation serveur.
- [ ] Les champs de tri, filtre et recherche sont limités par des listes blanches.
- [ ] L’endpoint de lookup répond au format `{ items: [{ value, label }] }`.
- [ ] Une ressource ou une action non autorisée est refusée côté serveur.
- [ ] Le maître / détail fonctionne avec `UserEJB` dans une seule transaction.
- [ ] En cas d’erreur sur une ligne enfant, `UserEJB` fait le `rollback`.
- [ ] Les tests serveur couvrent session, CRUD, erreurs, actions, sécurité, recherche, lookup et maître / détail.
- [ ] Les tests passent.

---

## Ce qui existe déjà et ne doit pas être refait

- [ ] Les modèles dans `backend/src/main/java/commune` :
  - [ ] `controler`, `controlerUpdate`, `controlerDelete` ;
  - [ ] `createObject`, `updateObject` ;
  - [ ] `ClassMere` / `ClassFille` pour `Acte` / `ActePersonne`.
- [ ] `UserEJB` / `UserEJBBean` :
  - [ ] CRUD ;
  - [ ] actions `validerObject`, `annulerObject`, `payerObject`, `finaliser`, `changeState` ;
  - [ ] transactions ;
  - [ ] `etat` / `iduser` ;
  - [ ] rôles ;
  - [ ] `createObjectMultiple`, `updateObjectMultiple`, `deleteObjectMultiple` ;
  - [ ] `getDataPage` pour la pagination.
- [ ] `ApiProblem` et `ApiException`.
- [ ] Le login JSP existant qui met `UserEJB` dans la session sous `"u"`.

---

## Hors périmètre de ce todo

À garder pour la Priorité 3 ou après :

- [ ] endpoint complet de métadonnées venant du backend ;
- [ ] recettes et écrans spéciaux ;
- [ ] pont avec les anciens JSP ;
- [ ] compatibilité des anciennes URLs ;
- [ ] permissions fines par champ ;
- [ ] actions en masse, export, cache avancé ;
- [ ] login API complet si le login JSP suffit au MVP.
