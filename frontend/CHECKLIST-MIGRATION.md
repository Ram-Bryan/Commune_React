# Checklist de migration Angular du module Commune

> Document de suivi (non utilisé par le build). Il décrit l'état réel du
> frontend. Dernière mise à jour : 2026-12-21.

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

> Première tranche REST implémentée côté backend pour `communes`
> (`GET/POST/PUT/DELETE /api/v1/communes`). Les autres ressources n’ont pas
> encore d’endpoint : la tranche Commune est branchée sur le vrai backend
> (`USE_MOCK_API = false` dans `src/app/core/api/api.config.ts`), le mock local
> reste disponible en passant ce drapeau à `true`.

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
- [ ] Créer les services HTTP des autres ressources (fokontany, logements,
  types d’actes, actes…).
- [ ] Raccorder l’authentification et la gestion de session (`JSESSIONID` ou autre).
- [ ] Désactiver `USE_MOCK_API` quand les endpoints réels sont disponibles et
  valider avec le backend.

## 4. Écrans du module Commune

### Écrans Commune (branchés sur le service HTTP + mock)

- [x] Route `/commune/communes` qui assemble la recherche et le tableau génériques.
- [x] Routes de création, consultation et modification des communes.
- [x] Configs Commune : recherche `nom`, formulaire `nom`, colonnes et fiche `id`/`nom`.
- [x] Brancher ces écrans au service HTTP Commune (recherche, pagination, création,
  modification, consultation, erreurs 404/400/409).
- [ ] Tester ces écrans avec le backend réel (après désactivation du mock).

### Configurations prêtes, écrans à créer

Seules les configurations déclaratives existent dans `commune-affichages.config.ts`
(aucune route ni composant dédié pour ces ressources).

- [x] Fokontany : config alignée (`id`, `idcommune`, `nom`, `communelib`).
- [x] Logements : config alignée (`idfokontany`, `nom`, `latitude`, `longitude`, `nombrepersonnes`).
- [x] Types d’actes : config alignée (`nom`, `operation`, `prix`).
- [x] Actes : filtres et colonnes alignés (`idtypeacte`, `iddemandeur`, `dateacte`, `etat`/`etatlib`).
- [ ] Créer les routes et écrans Fokontany.
- [ ] Créer les routes et écrans Logements.
- [ ] Créer les routes et écrans Types d’actes (et champs / actes nécessaires).
- [ ] Créer les routes et écrans Actes (et actes-personnes).
- [ ] Personnes et fiche personne (config à écrire).
- [ ] Résidences, mariages, sexes (configs à écrire).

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

1. Faire valider le contrat et les questions par la personne du backend.
2. Implémenter les endpoints REST `/api/v1/...` côté backend.
3. Tester la tranche Commune avec le vrai backend (passer `USE_MOCK_API` à `false`).
4. Généraliser aux autres ressources (services, routes, composants) à partir des configs.
5. Puis règles métier, carte/geo et tableau de bord.
