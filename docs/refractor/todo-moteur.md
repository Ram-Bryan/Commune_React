# Todo du moteur Angular — Priorités 1 et 2

> État actualisé au 28/12/2026 : le core APJ est générique et relié à l'API
> `/api/v1/apj/*`. Le contrat technique vient du backend :
> `GET /api/v1/apj/metadata` est chargé une fois après connexion par
> `ApjMetaService`, mis en cache mémoire et vidé à la déconnexion ; une erreur
> de chargement mène à la page `/apj/erreur` avec « Réessayer », sans fallback
> silencieux. Les guards composites séquencent authentification → métadonnées
> → capacité sur `/apj/:resource...`.
> Le frontend ne garde que la présentation : les surcharges `*.meta.ts`
> (`ResourceSurcharge`) sont enregistrées dans `APJ_RESOURCES`
> (`app.config.ts`) et fusionnées avec les métadonnées backend. Une ressource
> sans surcharge dispose quand même du CRUD générique, des libellés humanisés
> et d'une mise en page déduite du backend. Les routes `/apj/:resource` sont
> les routes de gestion standard ; le menu et les fils d'Ariane viennent des
> métadonnées, de `MENU_GROUPES` et des surcharges. Les lookups, les actions,
> le formulaire maître / détail, la liste liée de la fiche Logement, les champs
> conditionnels (`visibleSi`), l'écran de saisie Acte, la carte Leaflet et le
> tableau de bord sont implémentés. Les anciennes pages, routes, le moteur mort
> et le mock API ont été supprimés. Le build Angular et les tests passent
> (`npm test` : 92/92 sur 6 fichiers, vérifié le 28/12/2026 ; `npm run build`
> OK, avec les avertissements non bloquants de budget et de CommonJS Leaflet).
>
> Ce document couvre le moteur Angular générique et la migration des écrans
> standards. Le suivi détaillé des écrans métier frontend se trouve dans
> [`frontend/todo-frontend-projet.md`](../../frontend/todo-frontend-projet.md) et
> celui du backend dans [`todo-serveur.md`](todo-serveur.md).

## Objectif

Régler les points de Priorité 1 puis de Priorité 2 du document
[`MANQUE-MOTEUR.md`](../archive/refractor/MANQUE-MOTEUR.md) (archivé).

Pour ce MVP :

- le contrat technique vient du backend (`GET /api/v1/apj/metadata`) ; les
  surcharges de présentation restent en TypeScript côté frontend ;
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
  - [x] services et composants qui l’utilisent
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
  - [x] supprimer ;
  - [x] obtenir et sauvegarder un maître / détail (`obtenirMaitreDetail`, `sauvegarderMaitreDetail`).
- [x] Créer `ApjMetaService` :
  - [x] retrouver la description d’une ressource en fusionnant les métadonnées backend avec les surcharges locales TypeScript ;
  - [x] lister les ressources listables pour le menu et la route d’accueil ;
  - [x] charger `GET /api/v1/apj/metadata` une seule fois après authentification, mettre en cache mémoire et vider à la déconnexion.
- [x] Créer un helper d’état de page (`ApjPageState`) pour :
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
- [x] Brancher le point d’adaptation sur les endpoints génériques `/api/v1/apj/*`.
- [x] Supprimer l’intercepteur mock et le drapeau `USE_MOCK_API`.

### Résultat attendu

Une page métier ne gère plus elle-même HTTP, chargement, erreurs, pagination ou ordre des réponses. Elle fournit seulement une description et quelques paramètres.

---

## Étape 2 — Avoir une seule description par ressource

> Depuis la refonte du 28/12/2026, les champs techniques et contraintes
> (`required`, `creationOnly`, `maxLength`, `sortable`, `filter`, `lookup`,
> `choices`, capacités) viennent de `GET /api/v1/apj/metadata`. Les fichiers
> `*.meta.ts` sont devenus des surcharges `ResourceSurcharge` de présentation
> (libellés, mise en page, placeholders, aides, formats, callbacks) ; ils sont
> listés ci-dessous pour l'historique de l'étape.

### À faire

- [x] Créer pour les communes `commune.meta.ts` : les champs et les
  descriptions des écrans (liste, fiche, saisie) sont regroupés dans ce fichier.
  Il n'y a plus de fichier `commune.pages.ts` séparé.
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
- [x] Permettre à une fiche générique d'afficher des listes liées configurables
  (ex. occupants actuels du Logement).
- [x] Aligner les noms de ressources frontend avec le registre serveur pour
  les écrans existants (`communes`, `fokontany`, `logements`, `actes`,
  `acte-personne`). Les autres ressources backend (`sexes`, `personnes`,
  `residences`, `mariages`, `types-actes`, `types-actes-champs`,
  `types-actes-necessaires`) sont déjà exposées et typées dans
  `commune-api.models.ts`, mais leurs `ResourceMeta` et écrans restent à créer.

### Résultat attendu

Chaque champ est déclaré une fois. Chaque écran choisit les champs à afficher et ses petites options. Ajouter une ressource simple ne demande plus de recopier quatre blocs de champs.

---

## Étape 3 — Formulaires typés et validation par champ

### À faire

- [x] Construire un `FormGroup` à partir de la description `Formulaire`.
- [x] Remplacer `ngModel` et `Record<string, string>` par des formulaires typés.
- [x] Convertir correctement les valeurs :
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
- [x] Utiliser `FormArray` / `FormRecord` pour les lignes du maître / détail.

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
  - [x] toute autre action métier explicitement déclarée côté serveur.
- [x] Règles obligatoires :
  - [x] cacher un bouton selon l’état ou le rôle est seulement de l’affichage ;
  - [x] le serveur vérifie toujours l’autorisation ;
  - [x] pas d’appel générique du type « exécute l’action X sur la classe Y » ;
  - [x] après succès, recharger la fiche ou la liste.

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
- [x] Supprimer l’ancien code de chargement, les anciennes pages et les
  configurations héritées (`features/commune` ne garde que les descriptions
  `.meta.ts` et `commune-api.models.ts`).
- [x] Supprimer `core/affichage/moteur/`, devenu inutilisé.
- [x] Supprimer les routes et redirections spécifiques aux communes ; la route
  d’accueil choisit dynamiquement la première ressource listable.
- [x] Garder les bons éléments :
  - [x] `ApiProblem` et la conversion des erreurs ;
  - [x] les styles et composants d’affichage utiles ;
  - [x] les signals ;
  - [x] la protection contre les réponses HTTP dans le désordre.
- [x] Ajouter des tests ciblés dans `apj-core.spec.ts` :
  - [x] chargement d’une liste ;
  - [x] pagination ;
  - [x] recherche ;
  - [x] champ caché selon l’écran ;
  - [x] formulaire avec erreur par champ ;
  - [x] action Supprimer avec confirmation.
- [x] Exécuter les tests du core après les dernières modifications :
  `npm test` passe (33/33 à cette étape ; 92/92 sur 6 fichiers après la refonte
  métadonnées, vérifié le 28/12/2026).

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
- [x] Un deuxième écran simple peut être ajouté sans recopier toute la logique de page.

---

## Hors périmètre initial de la Priorité 1 — état actuel

À ne pas mélanger avec la Priorité 1 :

- [x] lookups dynamiques (implémentés à l'étape 7) ;
- [ ] tri avancé et actions en masse ;
- [x] `PageInsertMultiple` avec `FormArray` (implémenté à l'étape 9) ;
- [x] routes génériques avec liste blanche (implémentées à l'étape 8) ;
- [ ] recettes et onglets ;
- [ ] pont `toJson()` et anciennes URLs ;
- [x] métadonnées backend (livrées : `GET /api/v1/apj/metadata`, surcharges `ResourceSurcharge` côté frontend) ;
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

- contrat technique chargé depuis les métadonnées backend, surcharges de présentation TypeScript côté frontend ;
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
- [x] Vérifier la pagination et la limitation serveur de `pageSize`.
- [x] Implémenter et tester le tri serveur `sort` / `order` avec liste blanche.
- [x] Ajouter les filtres typés date/nombre/select côté backend et relier les
  lookups dynamiques aux critères de recherche.
- [x] Rejeter les colonnes de tri, filtres et valeurs typées invalides.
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
- [x] Créer `ApjLookupService` :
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
  - [x] `idcommune` pour Fokontany ;
  - [x] personnes, communes et types d’actes pour le pilote maître/détail `Acte` ;
  - [x] `idfokontany` pour Logement.

> Le modèle, le service, le composant frontend et l’endpoint serveur sont prêts
> pour les lookups déclarés dans la liste blanche (communes, fokontany,
> logements, personnes et types d’actes). Ils sont utilisés par les formulaires
> Fokontany, Acte et Logement. Les smoke-tests API couvrent le contrat et ont
> été exécutés avec succès sur Tomcat/Oracle (voir étape 11 de
> `todo-serveur.md`).

### Résultat attendu

Les listes déroulantes ne sont plus codées en dur. Elles chargent leurs options depuis le serveur et supportent la recherche.

---

## Étape 8 — Routes génériques avec liste blanche

### À faire

- [x] Définir les routes standard :
  - [x] `/apj/:resource` ;
  - [x] `/apj/:resource/nouvelle` ;
  - [x] `/apj/:resource/:id` ;
  - [x] `/apj/:resource/:id/modifier`.
- [x] Créer un guard de route :
  - [x] vérifier que `resource` existe dans les descriptions ;
  - [x] vérifier que la ressource est autorisée ;
  - [x] vérifier les capacités nécessaires : lire, créer, modifier, supprimer ;
  - [x] rediriger proprement si la route n’est pas permise.
- [x] Ajouter dans la description de ressource les capacités :
  - [x] `list` ;
  - [x] `read` ;
  - [x] `create` ;
  - [x] `update` ;
  - [x] `delete`.
- [x] Ajouter un composant générique qui affiche la liste, la fiche ou le formulaire selon la route.
- [x] Masquer les liens de création, de modification et les actions de suppression désactivés.
- [x] Retirer les routes explicites Communes et Fokontany devenues
  redondantes ; il ne reste que les routes génériques et `/login` /
  `/apj/erreur`.
- [x] Alimenter le menu et les fils d’Ariane depuis le registre des
  ressources listables.
- [ ] dashboard (`GET /api/v1/apj/dashboard` prêt côté backend), carte
  (enrichissement `points` prêt sur communes/fokontany/logements) et autres
  écrans spécialisés (à construire si requis).
- [x] Gérer les erreurs de route :
  - [x] ressource inconnue ;
  - [x] action non autorisée ;
  - [x] id absent ou invalide.
- [x] Vérifier la liste blanche côté serveur :
  - [x] une route cachée côté Angular n’est pas une sécurité ;
  - [x] les ressources serveur sont exposées par les annotations des modèles
    (`@ApjRessource`, `@ApjChamp`, `@ApjLookup`, `@ApjRelation`, `@ApjAction`)
    chargées par `ApjRegistre` dans un seul `ApjServlet` ;
  - [x] les lookups sont déclarés par `@ApjLookup` et le serveur rejette les
    ressources non déclarées.
- [x] Charger `GET /api/v1/apj/metadata` après authentification via
  `ApjMetaService` (requête unique, cache mémoire, vidage à la déconnexion) et
  afficher `/apj/erreur` avec « Réessayer » en cas d’échec.
- [x] Fusionner le contrat backend avec les surcharges `ResourceSurcharge`
  (`APJ_RESOURCES`) et générer le fallback générique quand une ressource n’a
  aucune surcharge : libellés humanisés, colonnes/critères/champs/formulaires
  déduits des métadonnées.
- [x] Vérifier les capacités `list`/`read`/`create`/`update`/`delete` dans les
  guards (`apjProtectedGuard`, `apjProtectedResourceGuard`) après chargement
  des métadonnées ; le backend revérifie chaque requête.

### Résultat attendu

Les routes génériques frontend et `/api/v1/apj/{resource}` sont en place.
Angular et le serveur utilisent chacun une liste blanche, sans routes
spécifiques dupliquées.

---

## Étape 9 — Maître / détail (`PageInsertMultiple`)

### À faire

- [x] Décrire la relation dans `ResourceMeta` :
  - [x] type `masterDetail` ;
  - [x] ressource enfant ;
  - [x] champ de liaison vers le parent ;
  - [x] champs affichés dans les lignes enfants ;
  - [x] nombre minimum ou maximum de lignes si besoin.
- [x] Créer les modèles :
  - [x] `PageInsertMultiple` ;
  - [x] `LigneDetail` ;
  - [x] `PayloadMaitreDetail` ;
  - [x] `ReponseMaitreDetail` (`{ parent, details }`).
- [x] Créer le composant générique `ApjPageInsertMultipleComponent` :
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
  - [x] endpoint serveur transactionnel couvert par les smoke-tests ciblés.
- [x] Ne pas envoyer la structure brute du `FormArray` comme contrat API :
  - [x] convertir le formulaire en payload métier clair.
- [x] Implémenter le pilote serveur et l’écran Angular `Acte + ActePersonne` avec ses lookups.
- [x] Faire consommer `{ parent, details }` par la fiche générique et afficher
  les lignes détail selon les métadonnées de la ressource enfant.

### Résultat attendu

Le core frontend sait construire et valider le formulaire maître/détail, puis
envoyer un payload métier. Le pilote transactionnel Acte/ActePersonne est
implémenté et testé côté API ; côté frontend, les tests d’erreur d’action et de
retour à la fiche après modification réelle sont couverts dans
`apj-core.spec.ts`.

Les helpers réutilisables sont exposés dans
`frontend/src/app/core/apj/components/apj-master-detail.ts`
(`empreinteValeurs`, `creerSnapshotLigne`, `creerSnapshotsLignes`,
`construirePayloadMaitreDetail`, `verifierReponseMaitreDetail`) et dans
`apj-form-helpers.ts` (`champSoumis`, `validateursControleChamp`,
`rafraichirValidateursChamp`, `construireFormRecord`). Ils permettront à
l’écran Acte dédié (Option B) de composer le moteur sans dupliquer la logique
maître/détail ni le filtrage des champs conditionnels.

---

## Étape 10 — Tests du core

### À faire

- [x] Vérifier que le projet a un lanceur de tests frontend.
- [x] Ajouter des tests unitaires ciblés pour les modèles :
  - [x] visibilité d’un champ selon l’écran ;
  - [x] validation simple ;
  - [x] colonne triable et condition simple.
- [x] Ajouter des tests pour `ApjResourceService` :
  - [x] URL et paramètres de recherche ;
  - [x] pagination et tri ;
  - [x] conversion des erreurs en `ApiProblem` ;
  - [x] création, modification, suppression ;
  - [x] chargement maître / détail `{ parent, details }`.
- [x] Ajouter des tests pour les composants génériques :
  - [x] rendu de la liste, recherche et pagination ;
  - [x] champ caché et erreur par champ dans le formulaire ;
  - [x] action avec confirmation ;
  - [x] lookup avec résultat, annulation et erreur ;
  - [x] guard de route avec ressource autorisée ou refusée ;
  - [x] ajout, suppression, modification et validation des lignes enfants ;
  - [x] rendu de la fiche maître / détail.
- [x] Ajouter des tests pour `ApjActionService` :
  - [x] succès et confirmation annulée ;
  - [x] erreur serveur.
- [x] Ajouter un test de parcours simple :
  - [x] ouvrir la liste Acte ;
  - [x] rechercher depuis les critères génériques ;
  - [x] ouvrir la fiche ;
  - [x] charger le formulaire maître/détail ;
  - [x] enregistrer une création maître/détail ;
  - [x] vérifier le retour à la fiche après modification réelle.
- [x] Lancer les tests avant et après chaque étape :
  - [x] `npm run build` passe ;
  - [x] `npm test` passe (92/92 tests sur 6 fichiers, vérifié le 28/12/2026).

### Résultat attendu

Le core est protégé par des tests. Un bug dans un composant partagé est détecté avant de casser plusieurs écrans.

---

## Critères de fin de Priorité 2

- [x] La liste supporte le tri serveur, la taille de page, les filtres typés
  déclarés et les actions de ligne.
- [x] Les champs lookup utilisés chargent leurs options depuis le serveur avec recherche.
- [x] Les routes génériques `/apj/:resource` existent avec une liste blanche côté Angular et côté serveur.
- [x] Les routes et pages dupliquées ont été supprimées ; les écrans
  spécialisés futurs pourront avoir des routes explicites si nécessaire.
- [x] Un formulaire maître / détail fonctionne avec `FormArray` et une sauvegarde transactionnelle.
- [x] Compléter la couverture des tests du core, notamment les erreurs d’action et le parcours de modification.
- [x] Les tests frontend actuels passent (`npm test` : 92/92 sur 6 fichiers,
  vérifié le 28/12/2026).
- [x] Le build frontend (`npm run build`) passe après le nettoyage.
- [x] Les routes et endpoints anciens encore utiles ont été retirés du
  frontend et du backend.

---

## Hors périmètre de la Priorité 2

À ne pas mélanger avec ce plan :

- [ ] recettes et onglets d’écrans spéciaux ;
- [ ] pont `toJson()` avec les JSP ;
- [ ] compatibilité des anciennes URLs ;
- [x] métadonnées complètes venant du backend (livrées le 28/12/2026 :
  `GET /api/v1/apj/metadata`, capacités/actions filtrées par rôle, fusion avec
  les surcharges frontend ; voir `docs/FRONTEND.md`) ;
- [ ] permissions fines par champ ;
- [ ] actions en masse, export, traduction, cache avancé.

Ces points restent en Priorité 3.

---

## Après le moteur — écrans métier

Le moteur générique porte les écrans standards ; le suivi détaillé est dans
[`frontend/todo-frontend-projet.md`](../../frontend/todo-frontend-projet.md)
(architecture Option B de l’écran Acte dédié, sans framework de schéma
dynamique dans le core). État au 28/12/2026 :

- [x] Surcharges `ResourceSurcharge` et écrans génériques pour `communes`,
  `fokontany`, `logements`, `actes`, `acte-personne`, `personnes`,
  `residences`, `mariages`, `sexes`, `types-actes`, `types-actes-champs` et
  `types-actes-necessaires`, enregistrées dans `APJ_RESOURCES` ;
- [x] saisie d'acte dynamique pilotée par `TYPE_ACTE`, `TYPE_ACTE_CHAMP` et
  `TYPE_ACTE_NECESSAIRE`, avec les actions `valider` / `annuler` ;
- [x] fiche/affichage des `points` et création géographique avec Leaflet
  (y compris l'écriture `points` pour Commune/Fokontany) ;
- [x] écran du tableau de bord consommant `GET /api/v1/apj/dashboard` ;
- [ ] recette métier complète avec backend connecté et parcours spécialisés
  restants (voir `docs/recette.md` et l'Étape 6 de
  `frontend/todo-frontend-projet.md`).
