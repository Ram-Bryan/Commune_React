# Projet Commune

Application de gestion d'une commune (état civil et résidents) organisée en deux
parties indépendantes :

- **`frontend/`** — application Angular 21 (standalone, signals, `@if`/`@for`),
  sans dépendance UI supplémentaire ;
- **`backend/`** — application Java/APJ (servlets, Tomcat 9, base Oracle) ;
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
Angular (`frontend/proxy.conf.json`) envoie `/api` vers
`http://localhost:8080/commune/api` (Tomcat 9 local, contexte `/commune`).

Le front utilise actuellement l'API REST réelle (`USE_MOCK_API = false` dans
`frontend/src/app/core/api/api.config.ts`). Le mock local reste disponible en
passant ce drapeau à `true`.

Le contrat de référence est `api/commune-v1.openapi.yaml` ; les questions
ouvertes côté backend sont dans `api/POINTS-A-VALIDER-BACKEND.md`.

## Backend Java

Prérequis : JDK 17 ou plus récent (driver `ojdbc17`), Ant, une base Oracle
accessible et Tomcat 9 sur le port `8080`. Tomcat 9 est le conteneur testé ;
WildFly n'est pas couvert par le parcours de mise en place actuel.

1. Pour une nouvelle base uniquement, exécuter les scripts dans l'ordre :
   `sql/1-init.sql`, `sql/2-apj.sql`, `sql/4-schema.sql`, `sql/5-seed.sql`.
   Ne pas les rejouer sur une base déjà initialisée.
2. Configurer la connexion dans `backend/src/main/resources/apj.properties`.
3. Déposer les jars dans `backend/lib/` et `backend/lib/provided/`
   (voir `backend/lib/README.md`).
4. Construire et déployer le WAR dans le Tomcat 9 local
   (`$HOME/Dev/L3/S5/Tomcat_9/webapps`) :

   ```bash
   cd backend
   ./build.sh
   ```

   Sans argument, le script utilise `$CATALINA_HOME/webapps`,
   `$TOMCAT_HOME/webapps`, `$TOMCAT_9_HOME/webapps` puis
   `$HOME/Dev/L3/S5/Tomcat_9/webapps`. Le WAR est produit dans
   `backend/build/dist/commune.war` puis copié dans `webapps/commune.war`.
5. Pour choisir un autre dossier ou construire sans déployer :

   ```bash
   ./build.sh /chemin/vers/tomcat/webapps
   ./build.sh --no-deploy
   ```

Le build utilise le JDK de `JAVA_HOME` (ou celui du `PATH`) : compiler et
exécuter le backend avec le même JDK et un driver Oracle compatible.

## Structure

```text
backend/
├── build.xml / build.sh
├── lib/                       # jars locaux (non versionnés)
└── src/
    ├── main/java/             # commune.*, user.*, commune.api (REST communes)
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
