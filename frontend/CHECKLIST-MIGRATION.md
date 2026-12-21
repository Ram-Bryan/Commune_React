# Checklist de migration Angular du module Commune

## 1. Préparer l’application Angular

- [x] Créer le workspace Angular dans `frontend/`.
- [x] Configurer le point d’entrée, le build, les styles globaux et le routage.
- [x] Importer le moteur `core/affichage` dans une première page.

## 2. Définir le contrat avec le backend Java

- [x] Rédiger un premier contrat OpenAPI pour les communes : recherche, pagination, détail, création et modification.
- [ ] Valider les routes, le format de pagination, l’authentification et le format d’erreur avec le backend Java.
- [ ] Étendre le contrat OpenAPI aux autres ressources et parcours métier Commune.
- [ ] Définir les formats d’erreur et de validation renvoyés par l’API.
- [ ] Aligner les noms et types des champs Angular sur les DTO Java.

## 3. Relier le frontend à l’API

- [ ] Créer les services HTTP Angular pour les ressources Commune.
- [ ] Connecter les recherches, tableaux paginés et fiches aux routes REST.
- [ ] Connecter les formulaires de création et de modification.
- [ ] Gérer les états de chargement, les erreurs et les réponses de validation.
- [ ] Raccorder l’authentification et la gestion de session attendues par le backend.

## 4. Compléter les écrans Commune

### Déjà configurés en première base

- [x] Créer la route `/commune/communes` qui assemble la recherche et le tableau génériques.
- [x] Ajouter les compositions génériques Angular de formulaire (`PageInsert`) et de fiche (`PageConsulte`).
- [x] Créer les routes de liste, création, consultation et modification des communes côté frontend.
- [x] Communes : recherche, champs de formulaire, colonnes et liens.
- [x] Fokontany : recherche, formulaire avec choix de commune et colonnes.
- [x] Logements : recherche par adresse, formulaire avec choix de fokontany et colonnes.
- [x] Types d’actes : recherche, champs et colonnes.
- [x] Demandes d’actes : filtres et colonnes.

### À décrire et intégrer

- [ ] Brancher les routes Commune aux opérations REST Java pour charger, créer et modifier les données.
- [ ] Personnes et leurs fiches.
- [ ] Naissances et déclaration de naissance.
- [ ] Mariages et déclaration de mariage.
- [ ] Décès et déclaration de décès.
- [ ] Déménagements et changements de résidence.
- [ ] Adresses et rattachement aux logements.
- [ ] Tableau de bord et filtres associés.
- [ ] Impression des actes et des fiches nécessaires.

## 5. Vérifier les parcours

- [ ] Vérifier les règles de saisie côté formulaire et les erreurs renvoyées par Java.
- [ ] Vérifier la pagination et la conservation des critères de recherche.
- [ ] Vérifier les liens entre écrans et les retours après enregistrement.
- [ ] Vérifier l’affichage sur les tailles d’écran utilisées par les agents.
- [ ] Construire l’application Angular et corriger les erreurs de compilation.
- [ ] Parcourir les scénarios Commune avec le backend Java connecté.

## Dépendances à traiter en premier

1. Le workspace Angular est nécessaire pour compiler et lancer le frontend.
2. Le contrat REST Java est nécessaire pour implémenter les services et brancher les écrans.
3. Les écrans métier peuvent ensuite être intégrés progressivement, ressource par ressource.
