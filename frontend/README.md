# Frontend Angular

Ce dossier contient le frontend Angular indépendant du backend Java.

Pour comprendre la création du workspace et le rôle des fichiers de configuration,
consulte [APPRENDRE-WORKSPACE.md](APPRENDRE-WORKSPACE.md).

## Lancer l’application

Après avoir récupéré le projet, installe ses dépendances une fois :

```bash
npm install
```

Puis démarre le serveur :

```bash
npm start
```

La CLI démarre le serveur de développement. Ouvre l’adresse affichée dans le
terminal (par défaut `http://localhost:4200`). Arrête le serveur avec `Ctrl+C`.

Pour compiler l’application :

```bash
npm run build
```

## Comprendre le workspace

- `angular.json` décrit l’application et ses commandes de build/serve pour Angular CLI.
- `package.json` liste les dépendances et les commandes npm du projet.
- `src/main.ts` démarre Angular dans le navigateur.
- `src/app/app.ts` est le composant racine; `app.config.ts` configure les services globaux et `app.routes.ts` les routes.
- `src/app/core/affichage` contient le moteur générique d’affichage APJ.
- `src/app/features/commune` contient les configurations et écrans propres à Commune.
- `src/app/core/affichage/apj-liste-page.component.ts` assemble les critères de recherche et le tableau paginé.
- `src/app/core/affichage/apj-form-page.component.ts` et `apj-fiche-page.component.ts` assemblent les composants de formulaire et de consultation.
- `src/app/features/commune` configure les routes de liste, création, consultation et modification pour Commune.

Les scripts `npm start` et `npm run build` utilisent la CLI locale du projet.
Ils évitent toute ambiguïté avec une commande système nommée `ng`.

## Choix de versions

Le workspace utilise Angular 21, compatible avec la version Node installée ici.
Angular CLI 22 demandait une version de Node plus récente.

Le backend cible est Java. Les routes Commune sont encore des écrans frontend :
les services HTTP et les formats JSON seront ajoutés quand le contrat REST Java
sera établi.

Le premier brouillon du contrat est dans `../api/commune-v1.openapi.yaml`; ses types
TypeScript sont dans `src/app/features/commune/commune-api.models.ts`. Les routes
et conventions restent à valider avec l’implémentation Java.
