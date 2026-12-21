# Apprendre à créer et configurer le workspace Angular

Ce guide explique comment le workspace de `frontend/` a été créé et comment
modifier ses configurations.

## 1. Vérifier les prérequis

```bash
node --version
npm --version
```

Node exécute les outils JavaScript; npm télécharge les bibliothèques du projet.
Angular CLI utilise Node pour générer le workspace, compiler et démarrer l’application.

Dans cet environnement, Angular 21 est utilisé : Node est en version `22.22.1`,
tandis que la version 22 de la CLI demande une version Node légèrement supérieure.

## 2. Générer un workspace neuf

Depuis la racine du dépôt, pour un dossier `frontend/` encore vide :

```bash
npx --yes @angular/cli@21 new commune --directory frontend --routing --style css --skip-tests --skip-git --defaults
```

`npx` télécharge et lance la CLI sans installation globale. `new commune` demande
la création d’un workspace et d’une application initiale appelée `commune`.

Options utilisées :

- `--directory frontend` place le workspace dans ce dossier.
- `--routing` crée le point de configuration des routes.
- `--style css` choisit CSS pour les styles.
- `--skip-tests` ne génère pas de fichiers de test pour cette étape.
- `--skip-git` évite de créer un dépôt Git imbriqué.
- `--defaults` accepte les autres choix par défaut sans poser de questions.

Le dossier `frontend/` contenait déjà les composants APJ et la checklist. Pour
ne pas les écraser, la génération a été faite dans un dossier temporaire, puis
les fichiers du workspace ont été copiés en conservant les fichiers existants.

## 3. Installer les dépendances

Depuis `frontend/` :

```bash
npm install
```

Cette commande lit `package.json`, télécharge les bibliothèques et écrit
`package-lock.json`. Le lockfile conserve les versions exactes installées afin
que les autres développeurs retrouvent le même arbre de dépendances avec `npm ci`.

## 4. Comprendre les fichiers générés

### Configuration du workspace et de TypeScript

- `angular.json` : projets Angular du workspace, chemins de sources, assets,
  styles et commandes `build` et `serve`.
- `package.json` : scripts npm et plages de versions des dépendances.
- `package-lock.json` : versions résolues précisément par npm.
- `tsconfig.json` : options TypeScript communes, dont le mode strict.
- `tsconfig.app.json` : fichiers TypeScript inclus dans l’application compilée.

### Démarrage et application

- `src/main.ts` appelle `bootstrapApplication` pour démarrer le composant racine.
- `src/app/app.ts` définit le composant racine.
- `src/app/app.config.ts` configure les fournisseurs globaux, dont le routeur.
- `src/app/app.routes.ts` associe les URL aux pages Angular.
- `src/index.html` est la page HTML chargée par le navigateur; Angular y insère
  l’application.
- `src/styles.css` contient les styles globaux.

### Organisation du code métier

- `src/app/core/affichage` : composants et modèles génériques du moteur APJ.
- `src/app/features/commune` : écrans, routes, modèles de page et services propres
  au module Commune.

Le `core` fournit des briques réutilisables; une feature les assemble pour ses pages.

## 5. Démarrer, compiler et apprendre par essais

```bash
npm start
```

Cette commande lance le serveur de développement Angular. Le navigateur recharge
la page après les changements de code.

```bash
npm run build
```

Cette commande compile l’application pour vérifier les imports, les templates et
les types. Le résultat de production va dans `dist/commune/`.

Pour apprendre le routage, ajoute une route dans `app.routes.ts`, crée ensuite une
page Angular sous `features/commune`, puis relie son chemin à cette page. Pour
apprendre la configuration du build, observe les chemins `browser`, `tsConfig`,
`assets` et `styles` sous `projects.commune.architect.build.options` dans
`angular.json`.

La première feature montre déjà ce découpage : `communes-page.component.ts`
assemble recherche et tableau, tandis que `commune-form-page.component.ts` et
`commune-detail-page.component.ts` réutilisent les conteneurs de `core/affichage`.
Les URLs sont définies dans `app.routes.ts`. Les opérations de lecture et écriture
attendent toujours le contrat REST du backend Java.
