# Projet Commune

Application de gestion d'une commune (état civil et résidents) organisée en deux
parties indépendantes :

- **`frontend/`** — application Angular 21 (standalone, signals, `@if`/`@for`),
  sans dépendance UI supplémentaire ;
- **`backend/`** — application Java/APJ (servlets, Tomcat/WildFly, base Oracle) ;
- **`api/`** — contrat OpenAPI partagé et points à valider avec le backend ;
- **`sql/`** — scripts Oracle (initialisation, schéma, jeu de données) ;
- **`docs/`** — spécifications du projet et documentation du framework APJ ;
- **`tools/`** — gabarit `new-java.sh` de génération d'un squelette APJ.

## Frontend Angular

```bash
cd frontend
npm install
npm start
```

L'application est servie sur `http://localhost:4200`. En développement, le proxy
Angular (`frontend/proxy.conf.json`) envoie `/api` vers `http://localhost:8088`.

Le front utilise un **mock local** tant que l'API REST n'est pas disponible :
`USE_MOCK_API = true` dans
`frontend/src/app/core/api/api.config.ts`. Pour brancher le vrai backend, passer
ce drapeau à `false`.

Le contrat de référence est `api/commune-v1.openapi.yaml` ; les questions
ouvertes côté backend sont dans `api/POINTS-A-VALIDER-BACKEND.md`.

## Backend Java

Prérequis : JDK, Ant, un conteneur Servlet sur le port `8088` (Tomcat 9 ou
WildFly) et une base Oracle accessible.

1. Créer la base et exécuter les scripts dans l'ordre :
   `sql/1-init.sql`, `sql/2-apj.sql`, `sql/4-schema.sql`, `sql/5-seed.sql`.
2. Configurer la connexion dans `backend/src/main/resources/apj.properties`.
3. Déposer les jars dans `backend/lib/` et `backend/lib/provided/`
   (voir `backend/lib/README.md`).
4. Construire le WAR :

   ```bash
   cd backend
   ./build.sh
   ```

   Le WAR est produit dans `backend/build/dist/commune.war`.
5. Pour déployer directement :

   ```bash
   ./build.sh /chemin/vers/tomcat/webapps
   ```

   ou `DEPLOY_DIR=/chemin/vers/webapps ./build.sh`.

Le build utilise le JDK de `JAVA_HOME` (ou celui du `PATH`) : compiler et
exécuter le backend avec le même JDK et un driver Oracle compatible.

## Structure

```text
backend/
├── build.xml / build.sh
├── lib/                       # jars locaux (non versionnés)
└── src/
    ├── main/java/             # commune.*, user.* (+ commune/api à venir)
    ├── main/resources/        # apj.properties
    └── main/webapp/           # WEB-INF/web.xml (+ JSP héritées)
frontend/
├── src/app/                   # core/affichage, core/api, features/commune
├── angular.json / proxy.conf.json
└── CHECKLIST-MIGRATION.md
api/
├── commune-v1.openapi.yaml
└── POINTS-A-VALIDER-BACKEND.md
sql/
docs/
tools/
```
