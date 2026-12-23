# Ce qui ne va pas — serveur Java et client Angular

## But du document

Ce document liste simplement les problèmes actuels :

- côté serveur Java ;
- côté client Angular ;
- puis ce qu’il faut faire.

Les points sont classés du plus important au moins important pour le MVP.

---

## Point très important — le modèle Java est déjà le service

Dans le backend actuel, il n’y a pas de couche `Service` séparée pour chaque table. Ce n’est pas un manque.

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

Donc le refactor serveur ne consiste **pas** à créer des services comme `CommuneService`, `FokotanyService`, etc. avec du SQL ou un service par table. Le vrai travail est de créer la couche HTTP (`ApjServlet`) qui appelle les objets du modèle et `UserEJB`.

Le `CommuneService` côté serveur (`commune/api/CommuneService.java`) est juste un test. Il ne doit **pas** exister dans la cible. Il fait du SQL manuel pour les communes et ne suit pas la logique APJ. Il faudra le supprimer après la migration vers `ApjServlet` + `UserEJB`.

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

### Constat

Le serveur expose seulement :

```text
/api/v1/communes
/api/v1/communes/{id}
```

L’API actuelle `CommuneServlet` (`/api/v1/communes/*`) est encore un test pour les communes. Elle s’appuie sur `CommuneService` côté serveur (`commune/api/`), qui est aussi un test et ne doit pas exister dans la cible : il fait du SQL manuel, ce qui est contre la façon APJ. C’est un prototype jetable, pas un exemple à copier pour les autres ressources.

Les autres modèles existent déjà dans `java/commune` :

- `Fokotany`
- `Logement`
- `Personne`
- `Acte`
- etc.

Ils étendent `ClassMAPTable` et contiennent déjà leurs règles :

- `controler` ;
- `controlerUpdate` ;
- `controlerDelete` ;
- parfois `createObject` ou `updateObject`.

Mais ils ne sont pas exposés par une API générique. Et l’API actuelle n’utilise pas `UserEJB`.

### Pourquoi c’est un problème

Pour ajouter une nouvelle ressource, il faut recopier :

- un servlet ;
- un service avec du SQL ;
- du JSON ;
- la pagination ;
- les erreurs.

On perd l’avantage du framework Java/APJ : le modèle et `UserEJB` savent déjà faire le CRUD, les transactions et les validations.

### Solution

Créer un seul servlet générique :

```text
commune/api/ApjServlet.java
/api/v1/apj/*
```

Au MVP, utiliser un fichier de configuration simple :

```properties
apj.resources=*
```

`ApjServlet` cherche les classes dans le paquet `commune` qui :

- étendent `ClassMAPTable` ;
- ne sont pas abstraites ;
- ne sont pas des vues `*Lib` ;
- ont un constructeur vide utilisable.

Il affiche la liste trouvée dans les logs au démarrage.

Plus tard, on remplace dans le fichier :

```properties
apj.resources=communes,fokontany,logements
```

Sans changer le code.

Pas besoin de fichier `CommuneResource` par ressource. Un handler spécial seulement si une ressource a un comportement particulier.

Pour chaque opération, `ApjServlet` ne fait pas de SQL. Il fait simplement :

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

`ApjServlet` doit faire pareil. Il récupère `UserEJB` une fois par requête.

Au MVP, deux cas :

1. **L’application passe par le login JSP existant.**
   `testLogin.jsp` met `u` dans la session. `ApjServlet` récupère le même `u` dans la session.

2. **Angular a besoin d’un login par API.**
   Ajouter plus tard un petit endpoint de login. Cet endpoint appelle `u.testLogin(...)` et met `u` en session, comme le JSP. Ensuite `ApjServlet` réutilise ce `u`.

Si `u` est absent :

- en mode normal : répondre `401` avec `ApiProblem` ;
- en mode développement local seulement : on peut créer un `new UserEJBBean()` de secours. Ce n’est pas une sécurité de production. Il faut le retirer ou le protéger avant le déploiement.

Ne pas créer un `new UserEJBBean()` à chaque opération comme solution finale. On perdrait l’utilisateur connecté, le `iduser`, les rôles et la session.

Le servlet fait donc :

1. récupérer `UserEJB` depuis la session ;
2. créer l’objet du modèle avec son constructeur vide ;
3. remplir seulement les champs autorisés depuis le JSON ;
4. appeler `u.createObject`, `u.updateObject`, `u.deleteObject` ;
5. laisser `UserEJB` faire le `commit`, le `rollback`, `etat`, `iduser` et les contrôles.

---

## 2. Serveur — Réponses et erreurs spécifiques aux communes

### Constat

Les formats `PageResult`, `ApiProblem` et `ApiException` existent déjà pour les communes.

Mais ils sont utilisés dans la partie spécifique aux communes.

Il n’y a pas encore un contrat générique commun à toutes les ressources.

### Pourquoi c’est un problème

Le client Angular générique doit recevoir toujours la même forme :

- liste : `rows`, `page`, `pageSize`, `total` ;
- erreur : `status`, `title`, `detail`, `errors`.

Sinon chaque écran devra traiter les réponses différemment.

### Solution

Créer un petit utilitaire commun pour :

- écrire le JSON ;
- écrire une liste paginée ;
- écrire `ApiProblem` ;
- convertir une exception en erreur HTTP propre.

Toutes les routes de `ApjServlet` utilisent ce même format.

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

### Constat

Le `CommuneService` Angular appelle directement :

```text
/api/v1/communes
```

Les autres DTO existent dans `commune-api.models.ts`, mais il n’y a pas de service générique pour toutes les ressources.

### Pourquoi c’est un problème

Pour chaque nouvelle ressource, il faudra recopier :

- les méthodes HTTP ;
- la construction des paramètres ;
- la conversion des erreurs ;
- la pagination.

### Solution

Créer un service générique :

```text
core/apj/services/apj-resource.service.ts
```

Avec des méthodes simples :

- `rechercher(resource, query)` ;
- `obtenir(resource, id)` ;
- `creer(resource, data)` ;
- `modifier(resource, id, data)` ;
- `supprimer(resource, id)`.

Plus tard, le `CommuneService` Angular peut être supprimé ou gardé seulement pour des actions très spécifiques.

---

## 5. Angular — Le core affiche mais ne charge rien

### Constat

Les composants `core/affichage` sont des composants d’affichage.

Ils reçoivent des données et émettent des événements.

Mais le chargement HTTP, les erreurs, la pagination et la navigation sont encore dans chaque page métier.

### Pourquoi c’est un problème

Chaque nouvelle liste ou fiche doit recopier :

- le chargement ;
- le signal `loading` ;
- le signal `error` ;
- la protection contre les réponses arrivées dans le désordre ;
- la navigation après sauvegarde.

### Solution

Créer des pages génériques :

- `ApjPageRechercheComponent` ;
- `ApjPageConsulteComponent` ;
- `ApjPageInsertComponent`.

Elles utilisent :

- `ApjResourceService` ;
- `ApjMetaService` ;
- la description de la ressource.

Les pages métier ne gardent que la description et les cas particuliers.

---

## 6. Angular — Formulaires trop simples

### Constat

Le formulaire actuel utilise `ngModel`.

Les valeurs sont stockées comme du texte :

```ts
Record<string, string>
```

Il y a une seule erreur globale.

La validation compte surtout sur le `required` HTML.

### Pourquoi c’est un problème

La création et la modification sont des écrans de base du MVP.

Il faut gérer :

- les nombres ;
- les dates ;
- les booléens ;
- les erreurs par champ ;
- les erreurs venant du serveur.

### Solution

Utiliser des formulaires typés :

- `FormGroup` ;
- une validation par champ ;
- un message d’erreur par champ ;
- transformation de `ApiProblem.errors` vers les champs ;
- envoi d’un objet typé au service.

---

## 7. Angular — Description répétée et incomplète

### Constat

Dans `commune-affichages.config.ts`, les champs sont répétés pour :

- la recherche ;
- les colonnes ;
- le formulaire ;
- la fiche.

Le modèle `ChampAffichage` est trop petit. Il manque :

- `visible` par écran ;
- `disabled` ;
- `placeholder` ;
- l’aide ;
- les types texte long, case à cocher, booléen ;
- les lookups ;
- les conditions simples.

Et le résultat de recherche s’appelle `PageRecherche<T>`, alors que `PageRecherche` doit être le nom de la description de l’écran.

### Pourquoi c’est un problème

Les champs peuvent diverger entre les écrans.

Un même champ peut être visible sur la fiche et caché dans le formulaire, sans devoir être redéclaré.

Le nom `PageRecherche<T>` va entrer en conflit avec le vrai modèle de page.

### Solution

1. Renommer le résultat en `PageResult<T>`.
2. Créer les modèles :
   - `ResourceMeta` ;
   - `ChampMeta` ;
   - `ChampVue` ;
   - `PageRecherche` ;
   - `PageConsulte` ;
   - `PageInsert` ;
   - `Formulaire` ;
   - `ActionMeta`.
3. Déclarer chaque champ une seule fois dans `commune.meta.ts`.
4. Chaque écran choisit ses champs et ses options dans `commune.pages.ts`.

---

## 8. Angular — Pas d’actions dans l’interface

### Constat

La fiche a seulement un bouton « Modifier ».

Le tableau a seulement des liens.

Il n’y a pas :

- de bouton Supprimer ;
- de confirmation ;
- d’action `valider` ;
- d’action selon l’état.

Le service Angular `CommuneService.supprimer` existe, mais il n’est pas utilisé par un bouton générique.

### Pourquoi c’est un problème

Le MVP doit pouvoir lancer des actions simples et métier depuis les écrans.

### Solution

Créer :

- `ActionMeta` ;
- `ApjActionService` ;
- `ApjActionBarComponent`.

Actions de départ :

- supprimer avec confirmation ;
- puis `valider`, `annuler`, etc.

Le bouton peut être caché selon l’état ou le rôle, mais le serveur vérifie toujours l’autorisation.

---

# Priorité 2 — Important, peut attendre le premier écran MVP

## 9. Serveur — Listes sans tri ni filtres avancés

### Constat

La recherche des communes gère surtout le nom.

Il manque :

- `sort` ;
- `order` ;
- filtres date ;
- filtres nombre ;
- choix libre de `pageSize` au-delà de la liste actuelle.

### Pourquoi c’est important

Sans support serveur, Angular ne peut pas trier ou filtrer correctement.

### Solution

Ajouter des paramètres génériques :

```text
page, pageSize, sort, order, champ=valeur
```

Le serveur vérifie que les champs utilisés sont autorisés, puis construit une requête SQL paramétrée.

---

## 10. Serveur — Pas de lookup serveur

### Constat

Les listes déroulantes utilisent des options statiques passées à la main.

Il n’y a pas d’endpoint pour chercher les valeurs d’une autre ressource.

### Pourquoi c’est important

Les formulaires ont besoin de chercher :

- une commune ;
- un fokontany ;
- un type d’acte ;
- etc.

### Solution

Ajouter :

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

---

## 11. Angular — Listes et tableaux incomplets

### Constat

Le tableau actuel gère la pagination simple.

Il manque :

- le tri ;
- le choix de la taille de page ;
- les filtres date et nombre ;
- les boutons d’action dans les lignes ;
- la suppression depuis la liste ;
- la confirmation.

### Pourquoi c’est important

Les agents doivent pouvoir traiter les données sans ouvrir chaque fiche.

### Solution

Étendre les modèles de colonnes et de recherche, puis ajouter ces fonctions dans le tableau générique.

---

## 12. Angular — Lookups codés en dur

### Constat

Il n’y a pas de composant de lookup avec recherche serveur.

### Pourquoi c’est important

Les listes de communes, fokontany ou types d’acte peuvent être grandes ou changer.

### Solution

Créer :

- `ApjLookupService` ;
- un composant de lookup ;
- un petit délai avant la requête ;
- l’annulation de l’ancienne requête ;
- un cache simple ;
- la gestion `loading` / `error` / vide.

---

## 13. Angular — Routes écrites à la main

### Constat

Les routes sont écrites pour les communes :

```text
/commune/communes
/commune/communes/nouvelle
/commune/communes/:id
/commune/communes/:id/modifier
```

### Pourquoi c’est important

Chaque nouvelle ressource demande de recopier les routes.

Mais tout rendre générique sans contrôle serait dangereux.

### Solution

Créer des routes génériques :

```text
/apj/:resource
/apj/:resource/nouvelle
/apj/:resource/:id
/apj/:resource/:id/modifier
```

Avec un guard qui vérifie que la ressource existe et que l’utilisateur a la capacité nécessaire.

Garder des routes explicites pour les écrans particuliers.

---

## 14. Serveur + Angular — Pas de maître / détail

### Constat

Le core Angular n’a pas de formulaire avec lignes enfants.

Côté serveur, `UserEJBBean` a déjà les méthodes pour le maître / détail :

- `createObjectMultiple(...)` ;
- `updateObjectMultiple(...)` ;
- `deleteObjectMultiple(...)`.

`Acte` étend déjà `ClassMere` et `ActePersonne` étend `ClassFille`.

Ce qui manque, c’est une API JSON générique pour recevoir le parent et les lignes enfants et appeler ces méthodes.

### Pourquoi c’est important

Certains écrans réels ont un objet principal avec une liste de détails.

### Solution

Angular :

- `PageInsertMultiple` ;
- `FormArray` ;
- ajout et suppression de lignes ;
- payload clair avec lignes ajoutées, modifiées et supprimées.

Serveur :

- action explicite `save-with-details` ;
- remplir les objets `ClassMere` et `ClassFille` depuis le JSON ;
- appeler `UserEJB` pour créer, modifier ou supprimer les lignes ;
- laisser `UserEJB` faire la transaction et le rollback ;
- ne pas réécrire la logique de transaction dans le servlet.

---

## 15. Serveur + Angular — Pas de tests automatiques

### Constat

Il n’y a pas de tests ciblés autour du core frontend et de l’API générique.

### Pourquoi c’est important

Une erreur dans le core peut casser plusieurs écrans en même temps.

### Solution

Ajouter des tests simples :

- liste et pagination ;
- recherche ;
- champ caché ;
- formulaire et erreurs par champ ;
- suppression avec confirmation ;
- action serveur ;
- guard de route ;
- lookup ;
- transaction maître / détail.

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

À supprimer côté serveur : `CommuneService` dans `commune/api/` est juste un test. Il ne fait pas partie de la cible. Après la migration vers `ApjServlet` + `UserEJB`, on le supprime.

À ne pas confondre avec `CommuneService` côté Angular, qui est le service HTTP du client et qui sera remplacé par `ApjResourceService`.
