# Todo du moteur Angular — Priorités 1 et 2

## Objectif

Régler les points de Priorité 1 puis de Priorité 2 du document `MANQUE-MOTEUR.md`.

Pour ce MVP :

- les descriptions restent côté TypeScript ;
- le backend Java dans `java/commune` reste la base ;
- le core Angular devient le moteur commun pour les écrans standards ;
- les endpoints génériques et les actions côté serveur sont décrits dans `todo-serveur.md`.

La Priorité 1 doit être terminée avant de commencer la Priorité 2.

---

## Ordre de travail

| Ordre | Priorité | Étape | Sujet |
|---|---|---|---|
| 0 | 1 | Étape 0 | Poser les noms et les modèles de base |
| 1 | 1 | Étape 1 | Créer la couche générique de données |
| 2 | 1 | Étape 2 | Avoir une seule description par ressource |
| 3 | 1 | Étape 3 | Formulaires typés et validation par champ |
| 4 | 1 | Étape 4 | Actions métier |
| 5 | 1 | Étape 5 | Migrer les communes, nettoyer et tester |
| 6 | 2 | Étape 6 | Listes et tableaux plus complets |
| 7 | 2 | Étape 7 | Listes déroulantes et lookups dynamiques |
| 8 | 2 | Étape 8 | Routes génériques avec liste blanche |
| 9 | 2 | Étape 9 | Maître / détail (`PageInsertMultiple`) |
| 10 | 2 | Étape 10 | Tests du core |

---

## Correspondance avec les manques

| Point de `MANQUE-MOTEUR.md` | Étape |
|---|---|
| P1-6. Renommer `PageRecherche<T>` en `PageResult<T>` | Étape 0 |
| P1-2. Description complète des champs | Étapes 0 et 2 |
| P1-3. Une seule source de configuration | Étape 2 |
| P1-1. Couche générique de chargement | Étape 1 |
| P1-4. Formulaires plus solides | Étape 3 |
| P1-5. Actions métier | Étape 4 |
| Migration + tests du pilote | Étape 5 |
| P2-7. Listes et tableaux plus complets | Étape 6 |
| P2-8. Listes déroulantes et lookups dynamiques | Étape 7 |
| P2-9. Routes génériques avec liste blanche | Étape 8 |
| P2-10. Maître / détail (`PageInsertMultiple`) | Étape 9 |
| P2-11. Tests du core | Étape 10 |

---

# Priorité 1 — Très important pour le MVP

## Étape 0 — Poser les noms et les modèles de base

### À faire

- [x] Créer le dossier `frontend/src/app/core/apj/` avec :
  - [x] `models/`
  - [x] `services/`
  - [x] `components/`
- [x] Renommer le résultat de recherche `PageRecherche<T>` en `PageResult<T>` partout :
  - [x] `affichage.models.ts`
  - [x] `commune-api.models.ts`
  - [x] `commune.service.ts`
  - [x] pages et composants qui l’utilisent
- [x] Créer les modèles de description :
  - [x] `ResourceMeta` : description d’une ressource
  - [x] `ChampMeta` : un champ décrit une seule fois
  - [x] `ChampVue` : options d’un champ pour un écran donné
  - [x] `PageRecherche` : description d’une page de liste
  - [x] `PageConsulte` : description d’une fiche
  - [x] `PageInsert` : description d’un formulaire
  - [x] `Formulaire` : structure du formulaire
  - [x] `ActionMeta` : description d’une action
  - [x] `Colonne` et `Lien` : colonnes et liens du tableau
- [x] Vérifier que `ApiProblem` reste le format d’erreur commun.

### Résultat attendu

Le nom `PageRecherche` est libre pour la description de page. Les modèles de base sont prêts pour les étapes suivantes.

---

## Étape 1 — Créer la couche générique de données

### À faire

- [x] Créer `ApjResourceService` :
  - [x] rechercher une liste paginée ;
  - [x] obtenir une fiche par id ;
  - [x] créer ;
  - [x] modifier ;
  - [x] supprimer.
- [x] Créer `ApjMetaService` :
  - [x] retrouver la description d’une ressource depuis un registre local TypeScript.
- [x] Créer un helper d’état de page (`ApjPageState` ou équivalent) pour :
  - [x] le chargement ;
  - [x] les erreurs ;
  - [x] la pagination ;
  - [x] ignorer les anciennes réponses HTTP.
- [x] Créer les pages génériques :
  - [x] `ApjPageRechercheComponent`
  - [x] `ApjPageConsulteComponent`
  - [x] `ApjPageInsertComponent`
- [x] Réutiliser les composants d’affichage existants comme base interne :
  - [x] `apj-recherche`
  - [x] `apj-tableau`
  - [x] `apj-fiche`
  - [x] `apj-formulaire`
- [x] Pour le MVP, appeler les endpoints REST du backend via `ApjResourceService`.
- [x] Prévoir un point d’adaptation pour passer aux endpoints génériques `/api/v1/apj/*` décrits dans `todo-serveur.md`.

### Résultat attendu

Une page métier ne gère plus elle-même HTTP, chargement, erreurs, pagination ou ordre des réponses. Elle fournit seulement une description et quelques paramètres.

---

## Étape 2 — Avoir une seule description par ressource

### À faire

- [x] Créer pour les communes :
  - [x] `commune.meta.ts` : les champs définis une seule fois
  - [x] `commune.pages.ts` : les descriptions des écrans liste, fiche et saisie
- [x] Modéliser les champs avec :
  - [x] `visible` par écran ;
  - [x] `disabled` ;
  - [x] `readonly` ;
  - [x] `obligatoire` ;
  - [x] `placeholder` ;
  - [x] `aide` ;
  - [x] `ordre` ;
  - [x] type : texte, nombre, date, email, select, caché, texte long, case à cocher ;
  - [x] options simples ;
  - [x] validation de base ;
  - [x] condition simple et structurée (`champ`, `opérateur`, `valeur`).
- [x] Ne pas créer de langage d’expression avec du texte exécuté comme du code.
- [x] Créer `ApjChampComponent` pour afficher les types de champs.
- [x] Vérifier qu’un même champ peut être :
  - [x] visible sur la fiche ;
  - [x] caché dans le formulaire ;
  - [x] obligatoire seulement dans un écran ;
  - sans être redéclaré dans la ressource.

### Résultat attendu

Chaque champ est déclaré une fois. Chaque écran choisit les champs à afficher et ses petites options. Ajouter une ressource simple ne demande plus de recopier quatre blocs de champs.

---

## Étape 3 — Formulaires typés et validation par champ

### À faire

- [x] Construire un `FormGroup` à partir de la description `Formulaire`.
- [x] Remplacer `ngModel` et `Record<string, string>` par des formulaires typés.
- [ ] Convertir correctement les valeurs :
  - [x] texte ;
  - [x] nombre ;
  - [x] date ;
  - [x] booléen ;
  - [x] `null`.
- [x] Créer `ApjFormulaireComponent` générique à partir des champs décrits.
- [x] Gérer la validation obligatoire et les règles simples.
- [x] Afficher les erreurs sous chaque champ.
- [x] Transformer `ApiProblem.errors` en erreurs par champ.
- [x] Envoyer un objet typé au service, pas un dictionnaire de textes.
- [x] Gérer dans `ApjPageInsertComponent` :
  - [x] le mode création ;
  - [x] le mode modification ;
  - [x] le chargement de la fiche à modifier ;
  - [x] l’enregistrement ;
  - [x] l’annulation ;
  - [x] la navigation après succès via l’événement `sauvegarde`.
- [x] Prévoir une structure compatible avec `FormArray` pour plus tard, sans l’implémenter maintenant.

### Résultat attendu

Les erreurs serveur s’affichent au bon endroit. Les nombres, dates et booléens ne sont plus confondus avec du texte.

---

## Étape 4 — Actions métier

### À faire

- [x] Créer `ActionMeta` :
  - [x] nom ;
  - [x] libellé ;
  - [x] confirmation ;
  - [x] condition d’affichage ;
  - [x] endpoint explicite.
- [x] Créer `ApjActionService` pour appeler une action explicite du backend.
- [x] Créer `ApjActionBarComponent` pour afficher les boutons dans la fiche ou la liste.
- [x] Brancher d’abord l’action simple :
  - [x] supprimer depuis la fiche ;
  - [x] demander une confirmation.
- [x] Prévoir le même mécanisme pour :
  - [x] `valider` ;
  - [x] `annuler` ;
  - [x] toute autre action métier explicite.
- [x] Règles obligatoires :
  - [x] cacher un bouton selon l’état ou le rôle est seulement de l’affichage ;
  - [x] le serveur vérifie toujours l’autorisation ;
  - [x] pas d’appel générique du type « exécute l’action X sur la classe Y » ;
  - [x] après succès, recharger la page ou naviguer vers la liste.

### Résultat attendu

La fiche ne propose plus seulement « Modifier ». Les actions métier passent par un mécanisme commun sans être codées dans chaque écran.

---

## Étape 5 — Migrer les communes, nettoyer et tester

### À faire

- [x] Migrer les écrans Communes vers le nouveau core :
  - [x] liste ;
  - [x] fiche ;
  - [x] création ;
  - [x] modification ;
  - [x] suppression.
- [x] Supprimer l’ancien code de chargement et les anciennes pages devenues inutiles.
- [x] Garder les bons éléments :
  - [x] `ApiProblem` et la conversion des erreurs ;
  - [x] les styles et composants d’affichage utiles ;
  - [x] les signals ;
  - [x] la protection contre les réponses HTTP dans le désordre.
- [x] Ajouter des tests ciblés :
  - [x] chargement d’une liste ;
  - [x] pagination ;
  - [x] recherche ;
  - [x] champ caché selon l’écran ;
  - [x] formulaire avec erreur par champ ;
  - [x] action Supprimer avec confirmation.

### Résultat attendu

Les écrans Communes utilisent le moteur générique et l’ancien code spécifique est supprimé.

---

## Critères de fin de Priorité 1

- [x] Une ressource est décrite une seule fois.
- [x] Les écrans liste, fiche et formulaire sont génériques.
- [x] Les pages métier ne contiennent plus la logique HTTP, chargement et erreurs.
- [x] Les formulaires sont typés et affichent les erreurs par champ.
- [x] Une action Supprimer fonctionne depuis le core.
- [x] `PageRecherche` n’est plus utilisé pour le résultat de recherche.
- [x] Un deuxième écran simple pourrait être ajouté sans recopier toute la logique de page.

---

## Hors périmètre de la Priorité 1

À ne pas mélanger avec la Priorité 1 :

- [ ] lookups dynamiques ;
- [ ] tri avancé et actions en masse ;
- [ ] `PageInsertMultiple` avec `FormArray` ;
- [ ] routes génériques complètes ;
- [ ] recettes et onglets ;
- [ ] pont `toJson()` et anciennes URLs ;
- [ ] métadonnées backend ;
- [ ] permissions fines et confort avancé.

Ces points restent en Priorité 2 ou 3.

---

# Priorité 2 — Important, peut attendre le premier écran MVP

## Rappel des prérequis

La Priorité 1 doit être terminée avant de commencer :

- les modèles de description existent ;
- la couche générique de chargement existe ;
- les formulaires typés et les actions simples fonctionnent ;
- un écran Communes est migré.

Pour cette priorité, on garde le même principe :

- descriptions TypeScript côté frontend ;
- backend Java dans `java/commune` comme base ;
- pas de fonctionnalités de Priorité 3.

---

## Étape 6 — Listes et tableaux plus complets

### À faire

- [x] Étendre les modèles de colonnes :
  - [x] colonne triable ;
  - [x] format d’affichage ;
  - [x] largeur ou alignement simple ;
  - [x] action de ligne ;
  - [x] colonne masquée selon condition simple.
- [x] Étendre les modèles de recherche :
  - [x] type texte ;
  - [x] type nombre ;
  - [x] type date ;
  - [x] type select ;
  - [x] type booléen ;
  - [x] placeholder et aide simples.
- [x] Ajouter le tri :
  - [x] clic sur l’en-tête de colonne ;
  - [x] indication du sens de tri ;
  - [x] envoi des paramètres `sort` et `order` au service.
- [x] Ajouter le choix de la taille de page :
  - [x] `25`, `50`, `100`, `200` ;
  - [x] conservation de la recherche et du tri.
- [x] Ajouter les actions dans le tableau :
  - [x] bouton d’action par ligne ;
  - [x] action Supprimer avec confirmation ;
  - [x] action personnalisée venant de la description ;
  - [x] recharger la liste après succès.
- [x] Gérer les états dans le tableau :
  - [x] chargement ;
  - [x] vide ;
  - [x] erreur ;
  - [x] bouton désactivé pendant une action.
- [x] Vérifier que le backend accepte `sort`, `order` et `pageSize`.
- [ ] Ajouter et vérifier les filtres date/nombre côté backend.
- [x] Ajouter les filtres autorisés uniquement dans la description de la recherche.

### Résultat attendu

L’agent peut trier, changer la taille de page, filtrer par date ou nombre, et lancer une action depuis la liste sans ouvrir chaque fiche.

---

## Étape 7 — Listes déroulantes et lookups dynamiques

### À faire

- [x] Ajouter dans la description d’un champ un modèle de lookup :
  - [x] ressource source ;
  - [x] champ valeur ;
  - [x] champ libellé ;
  - [x] champs de recherche ;
  - [x] taille minimale de recherche ;
  - [x] limite de résultats.
- [ ] Créer `ApjLookupService` :
  - [x] rechercher depuis le serveur ;
  - [x] annuler la recherche remplacée quand l’utilisateur tape ;
  - [x] attendre un petit délai avant de lancer la requête ;
  - [x] mettre en cache les résultats simples ;
  - [x] transformer les erreurs en `ApiProblem`.
- [x] Créer le composant générique de lookup :
  - [x] champ texte avec recherche ;
  - [x] liste de résultats ;
  - [x] chargement ;
  - [x] message vide ;
  - [x] message d’erreur ;
  - [x] sélection d’une valeur et affichage du libellé.
- [x] Prévoir le libellé de la valeur déjà sélectionnée en mode modification via `initialLabelField`.
- [x] Utiliser l’endpoint de lookup côté serveur :
  - [x] `GET /api/v1/apj/lookups/{resource}?q=...&limit=...` ;
  - [x] voir `todo-serveur.md`.
- [x] Vérifier la sécurité :
  - [x] la ressource lookup doit être dans la liste blanche ;
  - [x] seuls les champs déclarés rechercheables sont utilisés ;
  - [x] pas de SQL libre venant du navigateur.
- [x] Utiliser un lookup dans au moins un formulaire réel :
  - [x] `idcommune` pour Fokotany ;
  - [x] personnes, communes et types d’actes pour le pilote maître/détail `Acte` ;
  - [x] `idfokontany` pour Logement.

> Le modèle, le service, le composant frontend et l’endpoint serveur sont prêts pour `communes` et
> `fokontany`. Le champ `idcommune` est utilisé dans le formulaire Fokontany ; `idfokontany` est intégré
> au formulaire Logement avec gestion des coordonnées nulles. Les tests serveur sont prévus à l’étape 11 de
> `todo-serveur.md`.

### Résultat attendu

Les listes déroulantes ne sont plus codées en dur. Elles chargent leurs options depuis le serveur et supportent la recherche.

---

## Étape 8 — Routes génériques avec liste blanche

### À faire

- [ ] Définir les routes standard :
  - [x] `/apj/:resource` ;
  - [x] `/apj/:resource/nouvelle` ;
  - [x] `/apj/:resource/:id` ;
  - [x] `/apj/:resource/:id/modifier`.
- [ ] Créer un guard de route :
  - [x] vérifier que `resource` existe dans les descriptions ;
  - [x] vérifier que la ressource est autorisée ;
  - [x] vérifier les capacités nécessaires : lire, créer, modifier, supprimer ;
  - [x] rediriger proprement si la route n’est pas permise.
- [ ] Ajouter dans la description de ressource les capacités :
  - [x] `list` ;
  - [x] `read` ;
  - [x] `create` ;
  - [x] `update` ;
  - [x] `delete`.
- [x] Ajouter un composant générique qui affiche la liste, la fiche ou le formulaire selon la route.
- [x] Masquer les liens de création, de modification et les actions de suppression désactivés.
- [ ] Garder des routes explicites pour les écrans particuliers :
  - [x] les routes explicites communes et Fokontany sont conservées pendant la migration ;
  - [ ] dashboard ;
  - [ ] carte ;
  - [ ] écran avec onglets ou workflow spécial.
- [ ] Gérer les erreurs de route :
  - [x] ressource inconnue ;
  - [x] action non autorisée ;
  - [x] id absent ou invalide.
- [ ] Ne pas supprimer tout de suite les routes communes existantes :
  - [x] les garder le temps de la migration ;
  - [ ] retirer les anciennes routes après validation.
- [x] Vérifier la liste blanche côté serveur :
  - [x] une route cachée côté Angular n’est pas une sécurité ;
  - [x] les ressources serveur sont exposées par des mappings explicites dans `web.xml` ;
  - [x] les lookups ont un registre serveur dédié et rejettent les ressources non déclarées.

### Résultat attendu

Les routes génériques frontend sont en place pour les ressources actuelles. Côté serveur, il n’existe pas de route CRUD dynamique par nom de ressource : les endpoints CRUD sont explicitement mappés et les lookups utilisent une liste blanche. Si un `ApjServlet` dynamique est ajouté, il devra avoir son propre registre serveur (voir `todo-serveur.md`, étape 9).

---

## Étape 9 — Maître / détail (`PageInsertMultiple`)

### À faire

- [ ] Décrire la relation dans `ResourceMeta` :
  - [x] type `masterDetail` ;
  - [x] ressource enfant ;
  - [x] champ de liaison vers le parent ;
  - [x] champs affichés dans les lignes enfants ;
  - [x] nombre minimum ou maximum de lignes si besoin.
- [ ] Créer les modèles :
  - [x] `PageInsertMultiple` ;
  - [x] `LigneDetail` ;
  - [x] `PayloadMaîtreDetail`.
- [ ] Créer le composant générique `ApjPageInsertMultipleComponent` :
  - [x] formulaire du parent ;
  - [x] tableau des lignes enfants ;
  - [x] bouton Ajouter une ligne ;
  - [x] bouton Supprimer une ligne ;
  - [x] validation du parent ;
  - [x] validation des lignes enfants ;
  - [x] state loading et erreurs.
- [x] Construire les lignes avec `FormArray` et `FormRecord`.
- [x] Garder des clés temporaires stables pour les nouvelles lignes sans les envoyer au serveur.
- [x] Préparer un payload métier séparant parent, lignes ajoutées, modifiées et supprimées.
- [x] Préparer l’appel frontend à l’action explicite :
  - [x] `save-with-details` ;
  - [ ] voir `todo-serveur.md`.
- [ ] Ne pas envoyer la structure brute du `FormArray` comme contrat API :
  - [x] convertir le formulaire en payload métier clair.
- [x] Préparer le pilote serveur `Acte + ActePersonne` ;
- [ ] Ajouter l’écran Angular pilote maître / détail quand ses listes de lookups sont prêtes.

### Résultat attendu

Le core frontend sait construire et valider le formulaire maître/détail, puis envoyer un payload métier. L’endpoint serveur transactionnel et le premier écran pilote restent à faire (voir l’étape 10 de `todo-serveur.md`).

---

## Étape 10 — Tests du core

### À faire

- [x] Vérifier que le projet a un lanceur de tests frontend.
- [ ] Ajouter des tests unitaires pour les modèles :
  - [ ] construction d’un `ResourceMeta` ;
  - [ ] visibilité d’un champ selon l’écran ;
  - [ ] validation simple ;
  - [ ] colonne triable ;
  - [ ] condition simple.
- [x] Ajouter des tests pour `ApjResourceService` :
  - [x] URL et paramètres de recherche ;
  - [x] pagination et tri ;
  - [x] conversion des erreurs en `ApiProblem` ;
  - [x] création, modification, suppression.
- [x] Ajouter des tests pour les composants génériques :
  - [ ] rendu de la liste ;
  - [ ] recherche et pagination ;
  - [ ] champ caché ;
  - [ ] erreur par champ dans le formulaire ;
  - [ ] action Supprimer avec confirmation ;
  - [ ] lookup avec résultat et erreur ;
  - [x] guard de route avec ressource autorisée ou refusée ;
  - [x] ajout, suppression, modification et validation des lignes enfants.
- [ ] Ajouter des tests pour `ApjActionService` :
  - [ ] succès ;
  - [ ] confirmation annulée ;
  - [ ] erreur serveur.
- [x] Ajouter un test de parcours simple :
  - [x] ouvrir la liste Acte ;
  - [x] rechercher depuis les critères génériques ;
  - [x] ouvrir la fiche ;
  - [x] charger le formulaire maître/détail ;
  - [x] enregistrer une création maître/détail ;
  - [ ] revenir à la liste après modification réelle.
- [x] Lancer les tests avant et après chaque étape.

### Résultat attendu

Le core est protégé par des tests. Un bug dans un composant partagé est détecté avant de casser plusieurs écrans.

---

## Critères de fin de Priorité 2

- [ ] La liste supporte le tri, la taille de page, les filtres date/nombre et les actions de ligne.
- [ ] Les champs lookup chargent leurs options depuis le serveur avec recherche.
- [ ] Les routes génériques `/apj/:resource` existent avec une liste blanche côté Angular et côté serveur.
- [ ] Les écrans spéciaux gardent leurs routes explicites.
- [ ] Un formulaire maître / détail fonctionne avec `FormArray` et une sauvegarde transactionnelle.
- [ ] Les tests du core couvrent liste, formulaire, erreurs, champs cachés, pagination, actions, lookup, routes et maître / détail.
- [ ] Les tests passent.
- [ ] Les routes et endpoints anciens encore utiles sont conservés seulement comme compatibilité temporaire.

---

## Hors périmètre de la Priorité 2

À ne pas mélanger avec ce plan :

- [ ] recettes et onglets d’écrans spéciaux ;
- [ ] pont `toJson()` avec les JSP ;
- [ ] compatibilité des anciennes URLs ;
- [ ] métadonnées complètes venant du backend ;
- [ ] permissions fines par champ ;
- [ ] actions en masse, export, traduction, cache avancé.

Ces points restent en Priorité 3.
