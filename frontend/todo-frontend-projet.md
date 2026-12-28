# Todo frontend du projet — Écrans métier

> État actualisé au 28/12/2026 : le moteur Angular générique et l'API
> `/api/v1/apj/*` sont prêts. Ce document ne décrit que les écrans et
> configurations frontend restants, ainsi que les écarts à corriger pour un
> frontend propre. Le moteur est suivi dans
> [`docs/refractor/todo-moteur.md`](../docs/refractor/todo-moteur.md) et le
> backend dans [`docs/refractor/todo-serveur.md`](../docs/refractor/todo-serveur.md).
> Vérifications récentes : `npm test` (92/92 sur 6 fichiers de spec) et
> `npm run build` OK. Le build signale toujours le dépassement du budget
> initial (674 kB pour 500 kB) et l’usage CommonJS de Leaflet ; ces deux
> avertissements sont non bloquants.
> Le contrat technique (endpoints, champs, types, contraintes, choix, lookups,
> actions et capacités selon l’utilisateur) est chargé depuis
> `GET /api/v1/apj/metadata` par `ApjMetaService` (cache mémoire, vidage à la
> déconnexion, page d’erreur avec « Réessayer »). Les fichiers `*.meta.ts` sont
> des surcharges `ResourceSurcharge` de présentation enregistrées dans
> `APJ_RESOURCES` (`app.config.ts`) ; une ressource sans surcharge utilise le
> fallback générique. Le moteur couvre déjà les champs conditionnels
> (`visibleSi`), la validation conditionnelle, le filtrage du payload
> (`champSoumis`), les helpers maître/détail (`apj-master-detail.ts`),
> l'adaptateur d'endpoints et les guards composites auth → métadonnées →
> capacité.

## Objectif

Couvrir les écrans de [`docs/projet.md`](../docs/projet.md) §7 avec le moteur
générique APJ, sans recréer de logique HTTP dans les pages :

- CRUD de toutes les ressources ;
- saisie d'acte pilotée par les tables `TYPE_ACTE`, `TYPE_ACTE_CHAMP` et
  `TYPE_ACTE_NECESSAIRE` ;
- création et affichage géographiques avec Leaflet ;
- tableau de bord des recettes.

## Ordre de travail

| Ordre | Étape | Sujet |
|---|---|---|
| 1 | Étape 1 | Nettoyer et compléter la base frontend |
| 2 | Étape 2 | CRUD de toutes les ressources |
| 3 | Étape 3 | Saisie d'acte pilotée par les tables `TYPE_ACTE*` |
| 4 | Étape 4 | Géographie et Leaflet |
| 5 | Étape 5 | Tableau de bord |
| 6 | Étape 6 | Tests et recette |

---

## État actuel — écarts à corriger

- **Ressources et coquille (Étape 1 terminée)** : les 12 surcharges
  `ResourceSurcharge` de présentation sont enregistrées dans `APJ_RESOURCES`
  (`app.config.ts`) ; le contrat technique vient de
  `GET /api/v1/apj/metadata` et les routes génériques fonctionnent aussi sans
  surcharge, le menu est groupé par métier avec les
  entrées Carte et Tableau de bord, les routes dédiées `/dashboard`, `/carte`
  et saisie Acte sont déclarées avant les routes génériques, les DTO sont
  organisés par ressource (`features/commune/models`) avec les types dashboard
  dans `features/dashboard/dashboard.models.ts`, et les fiches exploitent
  `_LIB`, `points`, montant/état Acte et `datedeces` en lecture seule.
- **CRUD des ressources (Étape 2 terminée)** : les 7 `ResourceMeta`
  (`sexes`, `types-actes`, `types-actes-champs`, `types-actes-necessaires`,
  `personnes`, `residences`, `mariages`) déclarent recherche, colonnes, fiche,
  création/modification, suppression confirmée et lookups ; les libellés
  d'opérations/champs, indicateurs 0/1 et erreurs serveur par champ sont
  formatés via `libelles-format.ts` et le moteur générique. Les erreurs serveur
  maître/détail sont réparties sur le parent, les lignes ajoutées/modifiées et
  les erreurs structurelles/globales ; les erreurs de champ restent visibles
  même sur un contrôle pristine. Les fiches et détails préfèrent le libellé
  initial d'un lookup lorsqu'il est fourni (`initialLabelField`) et appliquent
  `format`. Les lookups backend `sexes` et `actes` sont exposés et consommés :
  `Personne.idsexe` (`sexes`, libellé initial `sexelib`),
  `Residence.idactedebut`, `Mariage.idactedebut`/`idactefin` et
  `Acte.idacteprecedent`/`idactecible` (`actes`). Réserve backend restante :
  `TypeActeChamp` et `TypeActeNecessaire` n'ont pas de champs `_LIB`, les
  listes/fiches affichent donc les identifiants de type d'acte.
- **Saisie d'acte pilotée (Étape 3 terminée)** : l'écran dédié charge les
  pages complètes de `TYPE_ACTE`, `TYPE_ACTE_CHAMP` et `TYPE_ACTE_NECESSAIRE`
  via `rechercherTout` (sans filtre `id` sur `types-actes`, filtré localement),
  adapte les champs spécifiques, les personnes min/max et les dépendances,
  puis conserve le maître/détail `save-with-details`. Les erreurs de chargement
  sont lisibles, les requêtes remplacées sont annulées et les réponses périmées
  ignorées (génération) ; la signature est réinitialisée après échec ou type
  introuvable. La fiche acte expose les actions valider, annuler et supprimer
  selon l'état.
- **Géographie (Étape 4 terminée)** : Leaflet est installé localement et un
  composant carte partagé affiche les polygones et marqueurs issus des
  `points`. La page Carte charge toutes les pages des communes, fokontany et
  logements (`rechercherTout`), conserve les zones sans points dans les listes,
  ignore les coordonnées non finies/invalides, garde les liens de consultation,
  modification et création, et détruit proprement la carte Leaflet à la sortie
  de l'écran. Les fiches géographiques affichent les zones ou positions, et le
  formulaire Logement permet de cliquer/déplacer le marqueur. Le formulaire
  Commune/Fokontany intègre l'éditeur de polygone : clic pour ajouter un
  sommet, glisser pour déplacer, clic sur un sommet pour supprimer, bouton
  « Effacer la limite », préremplissage depuis `points` et émission d'un anneau
  fermé. Le backend accepte `points` en écriture sur Commune/Fokontany
  (validation géométrique et écriture du `Polygon` canonique dans la même
  transaction ; `[]`/`null` effacent, l'absence en modification conserve la
  géométrie), tandis que `geojson` brut et `points` sur les autres ressources
  restent refusés. Les métadonnées déclarent `points` en champ masqué pour
  omettre une valeur vide à la création.
- **Tableau de bord (Étape 5 terminée)** : la période et l’ordre des communes
  sont envoyés au service dédié, qui convertit les erreurs API en `ApiProblem`.
  L’écran présente les totaux et les ventilations par jour, type et commune,
  avec états chargement, vide et erreur. Le graphique journalier affiche les
  sept derniers jours renvoyés par l’API.
- **Alignement visuel sur les maquettes** : le système de couleurs, la coque,
  la navigation, les tableaux, formulaires, la carte, la connexion et le
  tableau de bord suivent maintenant le design system de
  [`frontend/modele/commune_design_system.md`](./modele/commune_design_system.md)
  et ses écrans de référence. Les fonctionnalités non implémentées dans
  l’application (recherche globale, etc.) ne sont pas présentées comme
  actives.
- **Tests** : `npm test` couvre le core APJ (services, formulaires, erreurs
  maître/détail, fiches formatées, routes), la saisie Acte, le tableau de bord
  et la carte/éditeur de polygone Leaflet (ajout, déplacement, suppression de
  sommets, fermeture de l'anneau, soumission `points` Commune/Fokontany). La
  recette métier avec backend connecté reste à jouer (voir Étape 6).

---

## Étape 1 — Nettoyer et compléter la base frontend

- [x] Enregistrer dans `app.config.ts` les `ResourceMeta` de toutes les
  ressources exposées par le backend (les 5 existantes + les 7 manquantes).
- [x] Organiser le menu par groupes métier (Géographie, Actes, Personnes et
  familles, Référentiels, Tableau de bord) avec un ordre explicite, et ajouter
  les entrées Carte et Tableau de bord.
- [x] Adapter le fil d'Ariane, la redirection d'accueil et les routes dédiées
  (`/dashboard`, `/carte`, saisie Acte) sans casser `/apj/:resource...`. Le
  guard du moteur accepte déjà `data.apjResource` et `data.apjRequiresId` ; il
  reste à déclarer les routes et le shell (les routes dédiées plus spécifiques
  doivent être déclarées avant les routes génériques).
- [x] Ajouter les types TypeScript manquants (réponse du tableau de bord) et
  clarifier l'organisation des modèles par ressource.
- [x] Compléter les fiches existantes avec les champs utiles déjà fournis par
  l'API (`_LIB`, `points`, montant/état pour Acte, `datedeces` en lecture seule
  pour Personne) sans dupliquer les champs dans les `ResourceMeta`.

## Étape 2 — CRUD de toutes les ressources

Chaque ressource doit avoir sa description unique (`fields`, recherche,
colonnes, fiche, formulaire, actions) et réutiliser le moteur générique. Les
lookups et erreurs serveur (`ApiProblem.errors`) sont déjà gérés par le core.

- [x] `sexes` : CRUD simple (`libelle`), suppression protégée par le serveur.
- [x] `types-actes` : CRUD complet ; `id` obligatoire à la création et non
  modifiable (`editForm`) ; `operation` en liste (`NAISSANCE`, `DECES`, `MARIAGE`,
  `DIVORCE`, `RESIDENCE`, `CERTIFICATION`, `LEGALISATION`, `DEMENAGEMENT`,
  `CIN`, `AUTRE`) ; `prix`, `dureevaliditemois`, `personnesmin` (obligatoire,
  >= 1), `personnesmax`, `ageminimum`, `ciblepossible` (0/1) ; suppression
  protégée.
- [x] `types-actes-champs` : CRUD avec lookup `types-actes` ; `nomchamp` en
  liste (`dateevenement`, `idlogement`, `idacteprecedent`, `idactecible`,
  `designation`) ; `obligatoire` en 0/1 ; rappel d'unicité géré par le serveur.
- [x] `types-actes-necessaires` : CRUD avec lookups `types-actes` pour
  `idtypemere` et `idtyperequis` ; refus serveur (même type, cycle, doublon)
  affichés par champ.
- [x] `personnes` : CRUD ; `idsexe` via le lookup backend `sexes` (libellé
  initial `sexelib`), lookups `idpere`/`idmere` (personnes) ; champs de lecture
  `nomcomplet`, `sexelib`, `statutlib`, logement/commune issus de
  `PersonneLib` ; `datedeces` en lecture seule (écrite par l'acte de décès).
- [x] `residences` : CRUD ; lookups personne et logement ; dates de début/fin ;
  `idactedebut` via le lookup `actes` ; fiche avec libellés
  personne/logement/fokontany/commune.
- [x] `mariages` : CRUD ; lookups des deux conjoints ; `idactedebut` et
  `idactefin` via le lookup `actes` ; dates ; fiche lisible.
- [x] Vérifier pour chaque ressource : recherche paginée, tri, fiche, création,
  modification, suppression confirmée, messages d'erreur par champ, et aucune
  logique HTTP dans un composant métier.

## Étape 3 — Saisie d'acte pilotée par les tables `TYPE_ACTE*`

### Architecture retenue — Option B

L'écran de saisie Acte est un **écran dédié** qui orchestre les tables de
configuration (`TYPE_ACTE`, `TYPE_ACTE_CHAMP`, `TYPE_ACTE_NECESSAIRE`) et
compose les briques génériques du moteur. Il ne faut **pas** créer un composant
par type ou par opération d'acte, ni ajouter pour l'instant un framework de
formulaire dynamique au core (Option A différée jusqu'à un second besoin réel).

- Le moteur reste la seule source des widgets et de la mécanique de formulaire :
  réutiliser `ApjFormFieldComponent`, `ApjChampComponent`, `ApjLookupComponent`,
  `ApjFormulaireComponent`, `ApjPageInsertMultipleComponent` si pertinent,
  `apj-form-helpers`, `SuiviGenerations`, `ApjPageState`, `ApjResourceService`
  et `apj-master-detail` (`construirePayloadMaitreDetail`,
  `creerSnapshotsLignes`, `verifierReponseMaitreDetail`,
  `sauvegarderMaitreDetail`).
- Ne faire aucun `HttpClient` direct dans l'écran Acte : passer par
  `ApjResourceService` / `ApjLookupService` et la configuration `ResourceMeta`.
- `TYPE_ACTE_CHAMP.nomchamp` désigne un champ déclaré dans `acte.meta.ts`
  (`ChampMeta`). La configuration du type décide quels champs sont affichés et
  obligatoires ; les champs masqués sont exclus du payload via
  `champSoumis` / les helpers maître/détail.
- Garder la liste et la fiche Acte sur les routes génériques
  `/apj/:resource...` (enrichies via `acte.meta.ts` : champs, colonnes,
  actions). Pour la saisie dédiée, déclarer les routes
  `/apj/actes/nouvelle` et `/apj/actes/:id/modifier` avant les routes
  génériques, avec le guard du moteur :
  - nouvelle : `data: { apjResource: 'actes', apjCapability: 'create' }` ;
  - modification : `data: { apjResource: 'actes', apjCapability: 'update', apjRequiresId: true }`.
- Les règles métier (préconditions, actes requis, effets du visa) restent
  exclusivement côté serveur ; l'écran ne fait que le préremplissage, les
  contrôles visuels et l'affichage des erreurs `ApiProblem.errors`.

### Travail à faire

- [x] Charger la configuration du type d'acte sélectionné :
  - `TYPE_ACTE` : libellé, `operation`, `prix`, `personnesmin`,
    `personnesmax`, `ageminimum`, `ciblepossible` ;
  - `TYPE_ACTE_CHAMP` (`types-actes-champs` filtré par `idtypeacte`) : champs
    spécifiques configurés et `obligatoire` (0/1) ;
  - `TYPE_ACTE_NECESSAIRE` (`types-actes-necessaires` filtré par `idtypemere`) :
    actes requis, affichés à l'agent ; le serveur garde le contrôle et la
    création des actes requis.
- [x] Déclarer les routes dédiées de saisie Acte avec le guard du moteur et
  brancher l'écran dédié (sans casser les routes génériques liste/fiche).
- [x] Construire le formulaire à partir de la configuration du type :
  - n'afficher que les champs spécifiques configurés ; rendre obligatoires ceux
    marqués `obligatoire = 1` ; masquer et nettoyer les autres ;
  - adapter le nombre de lignes « personnes concernées » à `personnesmin` /
    `personnesmax` (une ligne vide au départ, lignes vides ignorées, ajout
    bloqué au maximum) ;
  - gérer les champs communs et spécifiques : `dateevenement`,
    `idlogement` (lookup), `idacteprecedent` et `idactecible` (lookup actes),
    `designation` ;
  - préremplir et contrôler selon `operation` (conjoint pour mariage/divorce,
    parents pour naissance, famille pour déménagement, alerte divorce) et
    afficher tarif/âge/commune ;
  - conserver la désignation générée modifiable et le payload maître/détail
    `save-with-details` ; le serveur reste la seule autorité sur les règles.
- [x] Compléter la fiche acte : tous les champs utiles, personnes concernées,
  libellés, état, montant, actes liés/requis ; actions explicites `valider`
  (si l'acte est créé), `annuler` et `supprimer` selon les conditions, avec
  rechargement après succès.
- [x] Ajouter des tests : champs visibles/obligatoires selon le type,
  personnes min/max, actes nécessaires, payload, actions et erreurs serveur.

## Étape 4 — Géographie et Leaflet

> **Contrat backend disponible** : `geojson` brut reste exclu du CRUD générique,
> mais `points` est accepté en écriture sur `communes` et `fokontany`
> uniquement. Le serveur valide les coordonnées (nombres finis bornés), exige
> un anneau fermé d'au moins trois points distincts et écrit un `Polygon`
> GeoJSON canonique dans la même transaction ; `[]` ou `null` effacent la
> géométrie et l'absence de `points` en modification la conserve. Les erreurs
> sont indexées sous `points`.

- [x] Ajouter Leaflet 1.9.4 localement (pas de CDN), ses styles/icônes et
  l'attribution « © OpenStreetMap contributors ».
- [x] Créer un composant carte réutilisable : communes d'abord, clic pour
  afficher les fokontany, logements en marqueurs ; dessiner à partir de
  `points` en `[latitude, longitude]`, ne rien dessiner si `points` est vide ou
  invalide.
- [x] Logement : sélection du point sur carte dans le formulaire (clic ou
  déplacement du marqueur) pour renseigner `longitude`/`latitude`, et
  inversement ; afficher `points` sur la fiche ; attention au sentinelle `0`
  du backend (pas de marqueur à `0,0` considéré comme une position valide).
- [x] Commune et Fokontany : dessin/édition de polygone dans le formulaire,
  conversion vers des coordonnées `[longitude, latitude]` fermées ; préremplir
  depuis `points` (seuls les anneaux extérieurs sont lus) et enregistrer via le
  champ masqué `points` du contrat backend.
- [x] Ajouter la carte à la navigation (page dédiée ou carte des communes) et
  l'utiliser sur la fiche Personne pour la résidence actuelle.

## Étape 5 — Tableau de bord

- [x] Ajouter les types de la réponse `GET /api/v1/apj/dashboard` :
  `libelle` (nullable), `du`, `au`, `totalActes`, `totalMontant`,
  `montantMoyen`, `parJour` (`jour`, `nb`, `montant`), `parType`
  (`idtypeacte`, `libelle`, `nb`, `montant`), `parCommune` (`idcommune`,
  `communelib`, `libelle`, `nb`, `montant`).
- [x] Ajouter un service qui appelle `GET /api/v1/apj/dashboard` avec `du` et
  `au` ISO obligatoires et `ordre` (`ASC`/`DESC`), en convertissant les erreurs
  en `ApiProblem` (400 avec erreurs `du`, `au`, `ordre`).
- [x] Créer la route protégée `/dashboard`, l'entrée de menu et le fil
  d'Ariane correspondants.
- [x] Construire l'écran : sélection de période, tri des communes, cartes des
  totaux (actes, montant, moyenne), détail par jour, par type et classement des
  communes, avec états chargement, vide et erreur.
- [x] Ajouter les tests du service et de l'écran.

## Étape 6 — Tests et recette

- [x] Compléter les tests frontend des nouveaux écrans (métadonnées, acte
  dynamique, carte, éditeur de polygone, soumission `points`) et faire passer
  `npm test` (92/92 sur 6 fichiers) et `npm run build` (avertissements
  budgétaires/CommonJS non bloquants).
- [ ] Rejouer les scénarios de [`docs/recette.md`](../docs/recette.md) avec le
  backend connecté, y compris les erreurs de validation et les liens entre
  écrans.
- [ ] Vérifier l'affichage mobile/agent, la pagination, la conservation des
  critères de recherche et les retours après enregistrement.
- [ ] Vérifier qu'aucune règle métier n'existe uniquement côté Angular : le
  serveur garde toujours les contrôles et les autorisations.

## Hors périmètre

Voir [`docs/projet.md`](../docs/projet.md) §1 et les sections « Hors périmètre »
de `todo-moteur.md` / `todo-serveur.md` : multi-profils et circuit
d'approbation, impression PDF, numéro officiel d'acte, `SDO_GEOMETRY`,
annulation d'un acte déjà visé, permissions fines, actions en masse et export.
Les métadonnées backend (`GET /api/v1/apj/metadata`), le fallback générique et
les surcharges de présentation associées sont implémentés et documentés dans
[`docs/FRONTEND.md`](../docs/FRONTEND.md).
