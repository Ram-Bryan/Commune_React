# Ce qui ne va pas — serveur Java et client Angular

## But du document

Ce document liste simplement les problèmes actuels :

- côté serveur Java ;
- côté client Angular ;
- puis ce qu’il faut faire.

Les points sont classés du plus important au moins important pour le MVP.

> État actuel : l'analyse ci-dessous décrit les manques initiaux. La cible
> principale est maintenant mise en œuvre : un seul `ApjServlet` générique
> avec `ApjRegistre`, les modèles et `UserEJB`, les lookups, les actions
> explicites, le maître/détail, le core Angular générique, les routes
> `/apj/:resource` et les descriptions regroupées dans les fichiers
> `.meta.ts`. Les ressources et lookups sont déclarés par annotations sur les
> modèles (`@ApjRessource`, `@ApjChamp`, `@ApjLookup`, `@ApjRelation`,
> `@ApjAction`) puis chargés par `ApjRegistre`, qui ne retient que les classes
> annotées des paquets métiers déclarés. Les anciens servlets/services, `apj.resources`,
> les routes `/api/v1/communes`, les anciennes pages Angular et le mock API ont
> été supprimés ; les JSP historiques restent hors périmètre MVP (voir
> `backend/TODO.md`). Les tests frontend passent et les smoke-tests backend ont
> été exécutés sur Tomcat/Oracle ; les points encore ouverts sont signalés au
> fil du document (compléments de couverture des tests, écrans spécialisés et
> Priorité 3).

---

## Point très important — le modèle Java est déjà le service

Dans le backend, il n’y a pas de couche `Service` séparée pour chaque table. Ce n’est pas un manque.

Les classes de `java/commune` étendent `ClassMAPTable` (ou `ClassMere`, `ClassEtat`, etc.) et contiennent déjà :

- les champs de la table ;
- les getters et setters ;
- `controler(...)` : validation avant création ;
- `controlerUpdate(...)` : validation avant modification ;
- `controlerDelete(...)` : validation avant suppression ;
- `createObject(...)`, `updateObject(...)`, `deleteObject(...)` : opérations APJ ;
- les relations maître / détail avec `ClassMere` / `ClassFille`.

Le package `user` contient `UserEJB` et `UserEJBBean`. C’est lui qui orchestre :

- `createObject`, `updateObject`, `deleteObject` ;
- `validerObject`, `annulerObject`, `payerObject`, `changeState`, etc. ;
- les transactions : `commit` et `rollback` ;
- les champs `etat` et `iduser` pour les objets `ClassEtat` / `ClassUser` ;
- les contrôles d’autorisation avec `ActionRole` ;
- les opérations maître / détail : `createObjectMultiple`, `updateObjectMultiple`, `deleteObjectMultiple`.

Donc le refactor serveur ne consiste **pas** à créer des services comme `CommuneService`, `FokotanyService`, etc. avec du SQL ou un service par table. Le vrai travail était de créer la couche HTTP (`ApjServlet`) qui appelle les objets du modèle et `UserEJB`.

Le prototype `CommuneService` côté serveur (`commune/api/CommuneService.java`) faisait du SQL manuel pour les communes et ne suivait pas la logique APJ. Il a été supprimé avec `CommuneServlet` après la migration vers `ApjServlet` + `UserEJB` ; il ne doit pas réapparaître dans la cible.

---

## Classement rapide

| Priorité | Côté | Problème | Solution |
|---|---|---|---|
| 1 | Serveur | L’API ne connaît que les communes | Un seul `ApjServlet` générique |
| 1 | Serveur | L’API n’utilise pas `UserEJB` ni les méthodes du modèle | Appeler `UserEJB` et les objets `ClassMAPTable` |
| 1 | Serveur | Réponses et erreurs spécifiques aux communes | Un format commun pour tous |
| 1 | Serveur | Pas d’actions métier génériques | Actions explicites dans l’API |
| 1 | Angular | Un service API par ressource | `ApjResourceService` générique |
| 1 | Angular | Le core affiche mais ne charge rien | Pages génériques + état de page |
| 1 | Angular | Formulaires trop simples | Formulaires typés + erreurs par champ |
| 1 | Angular | Description répétée et incomplète | Une description par ressource |
| 1 | Angular | Pas d’actions dans l’interface | Barre d’actions générique |
| 2 | Serveur | Listes sans tri ni filtres avancés | Paramètres génériques de recherche |
| 2 | Serveur | Pas de lookup serveur | Endpoint de lookup |
| 2 | Angular | Listes et tableaux incomplets | Tri, taille de page, actions de ligne |
| 2 | Angular | Lookups codés en dur | Service de lookup + cache |
| 2 | Angular | Routes écrites à la main | Routes `/apj/:resource` + liste blanche |
| 2 | Serveur + Angular | Pas de maître / détail | `FormArray` + sauvegarde transactionnelle |
| 2 | Serveur + Angular | Pas de tests automatiques | Tests ciblés du core et de l’API |
| 3 | Serveur + Angular | Métadonnées backend, recettes, anciens JSP/URLs | Plus tard, après le MVP |

---

# Priorité 1 — Très important pour le MVP

## 1. Serveur — L’API ne connaît que les communes

### Constat initial

Au départ, le serveur exposait seulement :

```text
/api/v1/communes
/api/v1/communes/{id}
```

L’ancien `CommuneServlet` (`/api/v1/communes/*`) était un prototype pour les communes. Il s’appuyait sur le `CommuneService` côté serveur (`commune/api/`), qui faisait du SQL manuel, ce qui est contre la façon APJ. Les deux ont été supprimés.

Les autres modèles existent déjà dans `java/commune` :

- `Fokontany`
- `Logement`
- `Personne`
- `Acte`
- etc.

Ils étendent `ClassMAPTable` et contiennent déjà leurs règles :

- `controler` ;
- `controlerUpdate` ;
- `controlerDelete` ;
- parfois `createObject` ou `updateObject`.

Ils ne sont plus servis par des servlets dédiés : tout passe par `ApjRegistre` (à partir des annotations des modèles) et par `UserEJB`.

### Pourquoi c’est un problème

Pour ajouter une nouvelle ressource, il faut recopier :

- un servlet ;
- un service avec du SQL ;
- du JSON ;
- la pagination ;
- les erreurs.

On perd l’avantage du framework Java/APJ : le modèle et `UserEJB` savent déjà faire le CRUD, les transactions et les validations.

### Solution retenue

Un seul servlet générique a été créé :

```text
backend/src/main/java/api/web/ApjServlet.java
/api/v1/apj/*
```

Les classes de l'API sont réparties par responsabilité dans `commune/api/` :
`annotation/` (annotations APJ), `registre/` (registre et définitions),
`service/` (façade REST et `PageResult`), `web/` (servlet et routage HTTP),
`auth/` (session et authentification), `json/` (`RequeteJson`) et `error/`
(`ApiException`). Chaque classe imbriquée a été extraite dans son propre
fichier.

Le choix retenu est de déclarer la configuration dans les modèles eux-mêmes :
`@ApjRessource` sur une classe d'un paquet métier déclaré, `@ApjChamp` sur chaque
champ lisible ou écrivable, `@ApjLookup` pour un lookup, `@ApjRelation` pour une
relation de fiche et `@ApjAction` pour une action explicite. `ApjRegistre`
scanne uniquement les classes annotées (`@ApjRessource` / `@ApjLookup`) du
paquets métiers déclarés pour construire ses définitions. Un champ non annoté est
ignoré : il n'est ni lu ni écrit. Il n'y a donc ni scan aveugle de toutes les
classes/champs, ni propriété `apj.resources`. Les ressources (`communes`,
`fokontany`, `logements`, `actes`) et les lookups effectivement découverts sont
journalisés au démarrage, et un doublon de nom fait échouer le chargement.
Les erreurs de champ sont portées par les modèles avec
`ValidationException(message, champ)` ; le moteur les traduit en
`errors[champ]` sans connaître de nom de champ métier.

Pas besoin de fichier `CommuneResource` par ressource. Un traitement
spécialisé n'existe que pour les besoins génériques concrets (maître/détail,
valeurs nulles, actions) ; aucune classe, table ou SQL ne vient du navigateur.

Pour chaque opération, `ApjServlet` ne fait pas de SQL dans la couche HTTP. Il
passe par `ApjRestService`, les modèles et `UserEJB` :

```java
u.createObject(objet);
u.updateObject(objet);
u.deleteObject(objet);
```

Pour une recherche paginée, il utilise les méthodes de `UserEJB` / `CGenUtil`.

### Et `UserEJB` dans `ApjServlet` ?

Dans les anciens JSP, l’utilisateur connecté est déjà dans la session :

```java
UserEJB u = (UserEJB) request.getSession().getAttribute("u");
```

`ApjServlet` récupère `UserEJB` une fois par requête via `SessionApj`. Un
endpoint JSON (`AuthServlet`) fournit login/logout/session et place le bean en
session pour Angular, comme le JSP.

Si `u` est absent, l'API répond `401` avec `ApiProblem` et ne continue pas. Il
n'y a pas de `new UserEJBBean()` de secours.

Le servlet fait donc :

1. récupérer `UserEJB` depuis la session ;
2. créer l’objet du modèle avec son constructeur vide ;
3. remplir seulement les champs autorisés depuis le JSON (`RequeteJson`) ;
4. appeler `u.createObject`, `u.updateObject`, `u.deleteObject` ;
5. laisser `UserEJB` faire le `commit`, le `rollback`, `etat`, `iduser` et les contrôles.

---

## 2. Serveur — Réponses et erreurs spécifiques aux communes

### Constat initial

Les formats `PageResult`, `ApiProblem` et `ApiException` existaient déjà pour les communes.

Mais ils étaient utilisés dans la partie spécifique aux communes.

Il n’existait pas encore un contrat générique commun à toutes les ressources.

### Pourquoi c’est un problème

Le client Angular générique doit recevoir toujours la même forme :

- liste : `rows`, `page`, `pageSize`, `total` ;
- erreur : `status`, `title`, `detail`, `errors`.

Sinon chaque écran devra traiter les réponses différemment.

### Solution retenue

Un petit utilitaire commun a été créé pour :

- écrire le JSON ;
- écrire une liste paginée ;
- écrire `ApiProblem` ;
- convertir une exception en erreur HTTP propre.

Toutes les routes actives passent par ce même format ; les anciennes routes
dédiées ont été supprimées.

---

## 3. Serveur — Pas d’actions métier génériques

### Constat

La suppression des communes existe déjà, mais il n’y a pas de mécanisme générique pour :

- `valider` ;
- `annuler` ;
- changer un état ;
- lancer une action métier.

### Pourquoi c’est un problème

Les écrans comme les demandes d’acte ne font pas que du CRUD. Ils ont besoin d’actions liées à l’état.

Si on accepte plus tard un nom d’action libre depuis le navigateur, c’est dangereux.

### Solution

Ajouter des actions explicites côté serveur :

```text
POST /api/v1/apj/{resource}/{id}/actions/{action}
```

Au MVP :

- la liste des actions est petite et déclarée dans le serveur ;
- `supprimer` peut rester un `DELETE` ou une action ;
- les actions comme `valider` sont ajoutées une par une ;
- le serveur vérifie la ressource, l’action, l’état et les droits ;
- le servlet appelle les méthodes déjà prévues dans `UserEJB` :
  - `u.validerObject(...)` ;
  - `u.annulerObject(...)` ;
  - `u.payerObject(...)` ;
  - `u.changeState(...)`.

Il ne faut pas réécrire ces règles dans le servlet. Le servlet traduit seulement la requête HTTP vers le modèle et `UserEJB`.

Ne jamais accepter `classe`, `nomtable` ou `acte` comme nom libre venant du navigateur.

---

## 4. Angular — Un service API par ressource

### Constat initial

L’ancien `CommuneService` Angular appelait directement :

```text
/api/v1/communes
```

Les autres DTO existaient dans `commune-api.models.ts`, mais il n’y avait pas de service générique pour toutes les ressources.

### Pourquoi c’était un problème

Pour chaque nouvelle ressource, il fallait recopier :

- les méthodes HTTP ;
- la construction des paramètres ;
- la conversion des erreurs ;
- la pagination.

### Solution retenue

Le service générique existe :

```text
core/apj/services/apj-resource.service.ts
```

Avec des méthodes simples :

- `rechercher(resource, query)` ;
- `obtenir(resource, id)` ;
- `creer(resource, data)` ;
- `modifier(resource, id, data)` ;
- `supprimer(resource, id)` ;
- `obtenirMaitreDetail(resource, id)` et `sauvegarderMaitreDetail(...)`.

L’ancien `CommuneService` Angular et l’ancien endpoint `/api/v1/communes` ont été supprimés.

---

## 5. Angular — Le core affiche mais ne charge rien

### Constat initial

Les composants `core/affichage` étaient des composants d’affichage : ils
recevaient des données et émettaient des événements.

Le chargement HTTP, les erreurs, la pagination et la navigation restaient dans
chaque page métier.

### Pourquoi c’est un problème

Chaque nouvelle liste ou fiche doit recopier :

- le chargement ;
- le signal `loading` ;
- le signal `error` ;
- la protection contre les réponses arrivées dans le désordre ;
- la navigation après sauvegarde.

### Solution retenue

Les pages génériques existent :

- `ApjPageRechercheComponent` ;
- `ApjPageConsulteComponent` ;
- `ApjPageInsertComponent` ;
- `ApjPageInsertMultipleComponent`.

Elles utilisent :

- `ApjResourceService` ;
- `ApjMetaService` ;
- la description de la ressource.

Les pages métier ne gardent que la description et les cas particuliers.

---

## 6. Angular — Formulaires trop simples

### Constat initial

Le formulaire utilisait `ngModel`.

Les valeurs étaient stockées comme du texte :

```ts
Record<string, string>
```

Il y avait une seule erreur globale.

La validation comptait surtout sur le `required` HTML.

### Pourquoi c’est un problème

La création et la modification sont des écrans de base du MVP.

Il faut gérer :

- les nombres ;
- les dates ;
- les booléens ;
- les erreurs par champ ;
- les erreurs venant du serveur.

### Solution retenue

Des formulaires typés sont en place :

- `FormGroup` ;
- une validation par champ ;
- un message d’erreur par champ ;
- transformation de `ApiProblem.errors` vers les champs ;
- envoi d’un objet typé au service.

---

## 7. Angular — Description répétée et incomplète

### Constat initial

Dans les anciennes configurations d'affichage (`commune-affichages.config.ts`),
les champs étaient répétés pour :

- la recherche ;
- les colonnes ;
- le formulaire ;
- la fiche.

Le modèle `ChampAffichage` était trop petit. Il manquait :

- `visible` par écran ;
- `disabled` ;
- `placeholder` ;
- l’aide ;
- les types texte long, case à cocher, booléen ;
- les lookups ;
- les conditions simples.

Et le résultat de recherche s’appelait `PageRecherche<T>`, alors que `PageRecherche` devait être le nom de la description de l’écran.

### Pourquoi c’était un problème

Les champs pouvaient diverger entre les écrans.

Un même champ peut être visible sur la fiche et caché dans le formulaire, sans devoir être redéclaré.

Le nom `PageRecherche<T>` entrait en conflit avec le vrai modèle de page.

### Solution retenue

1. Le résultat de recherche s'appelle `PageResult<T>`.
2. Les modèles existent :
   - `ResourceMeta` ;
   - `ChampMeta` ;
   - `ChampVue` ;
   - `PageRecherche` ;
   - `PageConsulte` ;
   - `PageInsert` ;
   - `Formulaire` ;
   - `ActionMeta`.
3. Chaque champ est déclaré une seule fois dans le fichier `.meta.ts` de la
   ressource (par exemple `commune.meta.ts`).
4. Chaque écran choisit ses champs et ses options dans le même fichier
   (descripteurs `pages` intégrés). Les anciens fichiers `commune.pages.ts` et
   `fokontany.pages.ts` ont été supprimés.

---

## 8. Angular — Pas d’actions dans l’interface

### Constat initial

La fiche avait seulement un bouton « Modifier ».

Le tableau avait seulement des liens.

Il n’y avait pas :

- de bouton Supprimer ;
- de confirmation ;
- d’action `valider` ;
- d’action selon l’état.

Le service Angular `CommuneService.supprimer` existait, mais n’était pas utilisé par un bouton générique.

### Pourquoi c’était un problème

Le MVP doit pouvoir lancer des actions simples et métier depuis les écrans.

### Solution retenue

Les éléments génériques existent :

- `ActionMeta` ;
- `ApjActionService` ;
- `ApjActionBarComponent`.

Actions disponibles :

- supprimer avec confirmation ;
- `valider`, `annuler` pour les ressources qui les déclarent.

Le bouton peut être caché selon l’état ou le rôle, mais le serveur vérifie toujours l’autorisation.

---

# Priorité 2 — Important, peut attendre le premier écran MVP

## 9. Serveur — Listes sans tri ni filtres avancés

### Constat initial

La recherche des communes gérait surtout le nom.

Il manquait :

- `sort` ;
- `order` ;
- filtres date ;
- filtres nombre ;
- choix libre de `pageSize` au-delà de la liste actuelle.

### Pourquoi c’était important

Sans support serveur, Angular ne pouvait pas trier ou filtrer correctement.

### Solution retenue

Les paramètres génériques sont pris en charge :

```text
page, pageSize, sort, order, champ=valeur
```

Le serveur vérifie que les champs utilisés sont annotés `@ApjChamp` et chargés
dans le registre (`ApjRegistre`),
valide les valeurs typées, puis laisse `CGenUtil` / les modèles construire la
recherche, sans SQL libre venant du navigateur. Les tailles de page acceptées
restent `25`, `50`, `100` et `200`.

---

## 10. Serveur — Pas de lookup serveur

### Constat initial

Les listes déroulantes utilisaient des options statiques passées à la main.

Il n’y avait pas d’endpoint pour chercher les valeurs d’une autre ressource.

### Pourquoi c’était important

Les formulaires ont besoin de chercher :

- une commune ;
- un fokontany ;
- un type d’acte ;
- etc.

### Solution retenue

L’endpoint est fusionné dans `ApjServlet` (plus de `LookupServlet` dédié) :

```text
GET /api/v1/apj/lookups/{resource}?q=...&limit=20
```

Réponse simple :

```json
{
  "items": [
    { "value": "FKT001", "label": "Fokontany A" }
  ]
}
```

Les lookups autorisés (`communes`, `fokontany`, `logements`, `personnes`,
`types-actes`) sont déclarés par `@ApjLookup` sur leur modèle et chargés par
`ApjRegistre`.

---

## 11. Angular — Listes et tableaux incomplets

### Constat initial

Le tableau gérait la pagination simple.

Il manquait :

- le tri ;
- le choix de la taille de page ;
- les filtres date et nombre ;
- les boutons d’action dans les lignes ;
- la suppression depuis la liste ;
- la confirmation.

### Pourquoi c’était important

Les agents doivent pouvoir traiter les données sans ouvrir chaque fiche.

### Solution retenue

Les modèles de colonnes et de recherche ont été étendus, et ces fonctions
sont implémentées dans le tableau générique.

---

## 12. Angular — Lookups codés en dur

### Constat initial

Il n’y avait pas de composant de lookup avec recherche serveur.

### Pourquoi c’était important

Les listes de communes, fokontany ou types d’acte peuvent être grandes ou changer.

### Solution retenue

Ces éléments existent :

- `ApjLookupService` ;
- un composant de lookup ;
- un petit délai avant la requête ;
- l’annulation de l’ancienne requête ;
- un cache simple ;
- la gestion `loading` / `error` / vide.

---

## 13. Angular — Routes écrites à la main

### Constat initial

Les routes étaient écrites pour les communes :

```text
/commune/communes
/commune/communes/nouvelle
/commune/communes/:id
/commune/communes/:id/modifier
```

### Pourquoi c’était important

Chaque nouvelle ressource demandait de recopier les routes.

Mais tout rendre générique sans contrôle serait dangereux.

### Solution retenue

Les routes génériques sont les seules routes de gestion :

```text
/apj/:resource
/apj/:resource/nouvelle
/apj/:resource/:id
/apj/:resource/:id/modifier
```

Un guard vérifie que la ressource existe et que l’utilisateur a la capacité
nécessaire. Les routes et pages dupliquées Communes/Fokontany ont été
supprimées. La route d'accueil redirige dynamiquement vers la première
ressource listable, et le menu / les fils d'Ariane utilisent le registre
Angular.

---

## 14. Serveur + Angular — Pas de maître / détail

### Constat initial

Le core Angular n’avait pas de formulaire avec lignes enfants.

Côté serveur, `UserEJBBean` avait déjà les méthodes pour le maître / détail :

- `createObjectMultiple(...)` ;
- `updateObjectMultiple(...)` ;
- `deleteObjectMultiple(...)`.

`Acte` étend déjà `ClassMere` et `ActePersonne` étend `ClassFille`.

Ce qui manquait, c’était une API JSON générique pour recevoir le parent et les lignes enfants et appeler ces méthodes.

### Pourquoi c’était important

Certains écrans réels ont un objet principal avec une liste de détails.

### Solution retenue

Angular :

- `PageInsertMultiple` ;
- `FormArray` / `FormRecord` ;
- ajout et suppression de lignes ;
- payload clair avec lignes ajoutées, modifiées et supprimées ;
- fiche de détail consommant `{ parent, details }`.

Serveur :

- action explicite `save-with-details`, réservée aux ressources maître/détail
  dont la relation enfant est déduite des métadonnées `ClassMere`/`ClassFille` ;
- remplissage des objets `ClassMere` et `ClassFille` depuis le JSON ;
- appel de `UserEJB` pour créer, modifier ou supprimer les lignes ;
- transaction et rollback laissés à `UserEJB` ;
- relation maître/détail déduite des métadonnées `ClassMere`/`ClassFille`, sans
  exposer la ressource enfant comme route publique.

Le pilote `Acte + ActePersonne` est implémenté ; les tests d'intégration de
rollback, de cycle de vie, de droits et de traces ont été exécutés avec succès
sur Tomcat/Oracle.

---

## 15. Serveur + Angular — Pas de tests automatiques

### Constat initial

Il n’y avait pas de tests ciblés autour du core frontend et de l’API générique.

### Pourquoi c’était important

Une erreur dans le core peut casser plusieurs écrans en même temps.

### Solution retenue

Des tests ciblés ont été ajoutés :

- liste et pagination ;
- recherche ;
- champ caché ;
- formulaire et erreurs par champ ;
- suppression avec confirmation ;
- action serveur ;
- guard de route ;
- lookup ;
- maître / détail (services, formulaire et fiche) ;
- `backend/test-api.sh` côté API (smoke-tests).

État d'exécution : le build frontend et les tests du core passent
(`npm test -- --watch=false` : 16/16, vérifié le 27/12/2026) ; les smoke-tests
backend ont été exécutés avec succès sur Tomcat/Oracle (comptes `admin` et
`testrefus`, vérifications `HISTORIQUE`). Il reste à compléter quelques tests
unitaires ciblés (modèles, erreur serveur d'action, retour à la fiche après
modification).

---

# Priorité 3 — Plus tard

Pas nécessaire pour le MVP :

- endpoint de métadonnées complet venant du backend ;
- recettes et onglets pour écrans spéciaux ;
- pont avec les anciens JSP ;
- compatibilité des anciennes URLs ;
- permissions fines par champ ;
- actions en masse, export, cache avancé.

---

## Ce qui est déjà bien

- Les classes `java/commune` existent et étendent `ClassMAPTable`.
- Les règles métier comme `controler`, `controlerUpdate` et `controlerDelete` sont déjà dans les modèles.
- `UserEJB` et `UserEJBBean` existent déjà pour le CRUD, les transactions, les états et le maître / détail.
- Les méthodes `createObject`, `updateObject`, `deleteObject`, `validerObject`, `annulerObject`, etc. existent déjà.
- `ApiProblem` et `ApiException` existent.
- Les composants d’affichage Angular de base sont réutilisables.
- Les signals et la protection contre les réponses HTTP dans le désordre sont déjà utilisés.

Les prototypes `CommuneService` côté serveur (`commune/api/`) et côté Angular
ont été supprimés : ils ne font pas partie de la cible. Le serveur passe par
`ApjServlet` + `ApjRestService` + `UserEJB`, et le client par
`ApjResourceService`.
