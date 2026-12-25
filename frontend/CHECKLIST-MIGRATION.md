# Checklist de migration Angular du module Commune

> Document de suivi (non utilisé par le build). Il décrit l'état réel du
> frontend. Dernière mise à jour : 2026-12-25.

## 1. Préparer l’application Angular

- [x] Créer le workspace Angular dans `frontend/`.
- [x] Configurer le point d’entrée, le build, les styles globaux et le routage.
- [x] Importer le moteur d’affichage générique `core/affichage` (recherche, tableau,
  liste paginée, formulaire, fiche) dans une première page.
- [x] Construire l’application Angular (`npm run build` OK).

## 2. Définir et valider le contrat avec le backend Java

- [x] Rédiger le contrat OpenAPI des 12 ressources CRUD (`../api/commune-v1.openapi.yaml`) :
  communes, fokontany, logements, sexes, personnes, residences, mariages, actes,
  actes-personnes, types-actes, types-actes-champs, types-actes-necessaires.
- [x] Suivre les colonnes du backend (minuscules, sans underscore), colonnes `_LIB`
  en lecture seule, `geojson` exclu des ressources CRUD.
- [x] Proposer un format d’erreur (`ApiProblem`, `application/problem+json`) et les
  codes 400/401/403/404/409.
- [x] Aligner les modèles TypeScript (`features/commune/commune-api.models.ts`) et
  les configs d’affichage (`commune-affichages.config.ts`) sur ces colonnes.
- [x] Rédiger la liste des points à trancher (`../api/POINTS-A-VALIDER-BACKEND.md`).
- [ ] Faire valider le contrat par la personne du backend (routes, pagination,
  filtres, erreurs, authentification, `type_acte.id`, `datedeces`, suppression).
- [ ] Ajuster le contrat après validation.
- [ ] Définir les endpoints hors CRUD : geo (`/geo/...`), tableau de bord,
  actions métier (visa, certification, légalisation…).

## 3. Relier le frontend à l’API

> L'API APJ authentifiée est disponible sous `/api/v1/apj/*`, avec les
> ressources Commune, Fokontany, Logement et Acte. Les routes dédiées
> historiques restent présentes en compatibilité ; le mock est conservé pour
> les tests, tandis que les écrans APJ utilisent l'API réelle.

- [x] Configurer `HttpClient` (`provideHttpClient`) et le format d’erreur `ApiProblem`
  (`core/api/api-error.ts`).
- [x] Créer le service HTTP `CommuneService` (`rechercher`, `obtenir`, `creer`,
  `modifier`, `supprimer`).
- [x] Ajouter l’intercepteur mock temporaire (`core/api/mock-api.interceptor.ts`) :
  données de seed, recherche, pagination, validation, 404, `Location` au 201.
- [x] Brancher recherche, tableau paginé et fiche Commune sur le service HTTP.
- [x] Brancher les formulaires de création et de modification Commune.
- [x] Gérer les états de chargement, les erreurs et les réponses de validation.
- [x] Configurer le proxy de développement Angular (`proxy.conf.json` :
  `/api` → `http://localhost:8080/commune/api`).
- [x] Utiliser `ApjResourceService` pour les ressources décrites dans le registre
  APJ (Commune, Fokontany, Logement, Acte).
- [x] Raccorder l'authentification JSON et la session `JSESSIONID`.
- [x] Brancher les écrans APJ sur le backend réel ; conserver le mock pour les
  tests et les anciens écrans compatibles.
- [ ] Ajouter les services/écrans de CRUD pour les ressources restantes
  (personnes, catalogues, résidences, mariages).

## 4. Écrans du module Commune

### Écrans Commune

- [x] Routes génériques `/apj/commune` pour liste, création, consultation et
  modification des communes.
- [x] Conserver les anciennes routes `/commune/communes` pendant la migration.
- [x] Configs Commune : recherche `nom`, formulaire `nom`, colonnes et fiche `id`/`nom`.
- [x] Brancher les écrans APJ au backend réel ; les smoke-tests couvrent le CRUD
  et les erreurs API ciblées.
- [ ] Vérifier encore le parcours complet des anciennes routes avant retrait.

### Ressources APJ génériques implémentées

- [x] Fokontany : recherche, fiche et formulaire avec lookup Commune.
- [x] Logements : CRUD, coordonnées nullables, compte et liste des occupants
  actuels dans la fiche.
- [x] Actes : liste, fiche et formulaire maître/détail avec participants et
  lookups.
- [ ] Types d'actes : lookup disponible ; écrans de gestion du catalogue, de
  ses champs et des actes nécessaires à créer si requis.
- [ ] Personnes : lookup disponible ; CRUD et fiche personne à créer.
- [ ] Résidences, mariages et sexes : ressources/écrans à définir et créer.

### Parcours métier (après le CRUD et les règles backend)

- [ ] Naissance, décès, mariage/divorce, déménagement, CIN, certification/légalisation.
- [ ] Carte géographique et export GeoJSON.
- [ ] Tableau de bord des recettes et classement des communes.

### Hors périmètre (`projet.md` §1) — à ne pas planifier

- Multi-profils utilisateurs / circuit d’approbation.
- Impression PDF des actes.
- Numéro officiel d’acte.
- `SDO_GEOMETRY`.
- Annulation d’un acte déjà visé.
- Déménagement vers une commune absente de la base.

## 5. Vérifier les parcours

- [ ] Vérifier les règles de saisie côté formulaire et les erreurs renvoyées par l’API.
- [ ] Vérifier la pagination et la conservation des critères de recherche.
- [ ] Vérifier les liens entre écrans et les retours après enregistrement.
- [ ] Vérifier l’affichage sur les tailles d’écran utilisées par les agents.
- [ ] Parcourir les scénarios de `docs/recette.md` avec le backend connecté.

## Prochaines étapes

1. Compléter les parcours de test avec le backend et les scénarios métier.
2. Effectuer une recette utilisateur complète de la recherche (tri serveur,
   filtres typés et lookups; smoke-tests API ciblés déjà réussis).
3. Créer les écrans des ressources métier restantes après définition des règles.
4. Puis traiter les actions métier, la carte/GeoJSON et le tableau de bord.
