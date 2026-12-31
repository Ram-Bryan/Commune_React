# Projet Commune

Application de gestion d'une commune (état civil et résidents) organisée en deux
parties indépendantes :

- **`frontend/`** — application Angular 21 (standalone, signals, `@if`/`@for`),
  sans dépendance UI supplémentaire ;
- **`backend/`** — application Java/APJ (servlets, Tomcat 9, base Oracle) ;
- **`api/`** — décisions backend validées (voir `api/POINTS-A-VALIDER-BACKEND.md`) ;
- **`sql/`** — instantané Oracle (structure + données) et scripts historiques ;
- **`docs/`** — spécifications du projet et documentation du framework APJ ;
- **`tools/`** — gabarit `new-java.sh` de génération d'un squelette APJ.

## Démarrage rapide

Pour lancer le projet complet sur une machine de développement, suivre les
étapes dans cet ordre. Le guide détaillé (création de la base, migrations,
smoke-tests et dépannage) est dans [`docs/setup.md`](docs/setup.md).

**Prérequis** : Node.js 22 LTS (ou version compatible avec Angular 21) et npm,
JDK 17 ou plus récent, Ant, une base Oracle 11g accessible sur le port `1521`
et Tomcat 9 sur le port `8080`.

1. **Préparer la base Oracle.** Sur une base existante, ne rien rejouer. Pour
   une nouvelle base, restaurer l'instantané (structure SQL + données Data Pump)
   depuis la racine du dépôt :

   ```bash
   ./sql/snapshot/restore-snapshot.sh
   ```

   Détails et options dans [`sql/snapshot/README.md`](sql/snapshot/README.md).
   Les anciens scripts (`sql/archive/1-init.sql`, `sql/archive/2-apj.sql`,
   `sql/archive/4-schema.sql`, `sql/archive/5-seed.sql`,
   `sql/archive/achat-vente/*`, etc.) restent dans le dépôt à titre historique
   et ne sont plus nécessaires pour une installation neuve ; voir
   [`sql/README.md`](sql/README.md).
2. **Configurer la connexion JDBC** dans
   `backend/src/main/resources/apj.properties`.
3. **Déposer les jars backend** dans `backend/lib/` et `backend/lib/provided/`
   (liste dans [`backend/lib/README.md`](backend/lib/README.md)).
4. **Construire et déployer l'API**, avec Tomcat 9 démarré :

   ```bash
   cd backend
   ./build.sh
   ```

   Le WAR est copié dans le dossier `webapps` de Tomcat sous le contexte
   `/commune`. Vérifier que Tomcat répond sur
   `http://localhost:8080/commune/api/v1/apj`.
5. **Lancer le frontend** dans un autre terminal :

   ```bash
   cd frontend
   npm install
   npm start
   ```

6. **Ouvrir** `http://localhost:4200` et se connecter avec le compte de
   démonstration `admin` / `test`.

Le frontend envoie `/api` vers `http://localhost:8080/commune/api` via le proxy
Angular. Les commandes de vérification de l'API (`curl`, smoke-tests) sont
détaillées dans [`docs/setup.md`](docs/setup.md#vérifier-lapi-rest).

## Frontend Angular

```bash
cd frontend
npm install
npm start
```

L'application est servie sur `http://localhost:4200`. En développement, le proxy
Angular (`frontend/proxy.conf.json`) envoie `/api` vers
`http://localhost:8080/commune/api` (Tomcat 9 local, contexte `/commune`).

Le front utilise directement l'API REST du backend. Le préfixe est défini dans
`frontend/src/app/core/api/api.config.ts`. Après connexion, il charge une seule
fois le contrat technique des ressources via `GET /api/v1/apj/metadata`
(endpoints, champs, types, contraintes, choix, lookups, actions et capacités
selon l'utilisateur), le garde en cache mémoire et le vide à la déconnexion.
La présentation (libellés, mise en page, formats, callbacks) reste dans les
surcharges `frontend/src/app/features/commune/*.meta.ts` enregistrées dans
`APJ_RESOURCES` (`app.config.ts`) ; une ressource sans surcharge utilise
automatiquement le CRUD générique.

Les décisions backend sont consignées dans `api/POINTS-A-VALIDER-BACKEND.md`.
Le guide pratique des annotations Java est dans
[`docs/ANNOTATION.md`](docs/ANNOTATION.md). Le fonctionnement du frontend
(contrat de métadonnées, fallback générique, surcharges et flux de création
complets `Animal` sans surcharge et `Facture` avec lookup) est documenté dans
[`docs/FRONTEND.md`](docs/FRONTEND.md).

## Backend Java

Prérequis : JDK 17 ou plus récent (driver `ojdbc17`), Ant, une base Oracle
accessible et Tomcat 9 sur le port `8080`. Tomcat 9 est le conteneur testé ;
WildFly n'est pas couvert par le parcours de mise en place actuel.

1. Pour une nouvelle base uniquement, restaurer l'instantané avec
   `./sql/snapshot/restore-snapshot.sh` : `sql/snapshot/structure.sql` recrée la
   structure et `sql/snapshot/data.dmp` charge les données via Oracle Data Pump
   (voir [`sql/snapshot/README.md`](sql/snapshot/README.md)). Ne pas rejouer les
   scripts historiques sur une base déjà initialisée.
2. Configurer la connexion dans `backend/src/main/resources/apj.properties`.
3. Déposer les jars dans `backend/lib/` et `backend/lib/provided/`
   (voir `backend/lib/README.md`).
4. Construire et déployer le WAR dans le Tomcat 9 local
   (`$HOME/Softwares/Tomcat/tomcat-9/webapps`) :

   ```bash
   cd backend
   ./build.sh
   ```

   Sans argument, le script utilise `$CATALINA_BASE/webapps`,
   `$CATALINA_HOME/webapps`, `$TOMCAT_HOME/webapps`,
   `$TOMCAT_9_HOME/webapps`, `$HOME/Softwares/Tomcat/tomcat-9/webapps` puis
   `$HOME/Dev/L3/S5/Tomcat_9/webapps`. Le WAR est produit dans
   `backend/build/dist/commune.war` puis copié dans `webapps/commune.war`.
5. Pour choisir un autre dossier ou construire sans déployer :

   ```bash
   ./build.sh /chemin/vers/tomcat/webapps
   ./build.sh --no-deploy
   ```

Le build utilise le JDK de `JAVA_HOME` (ou celui du `PATH`) : compiler et
exécuter le backend avec le même JDK et un driver Oracle compatible.

Le parcours complet de mise en place, les smoke-tests API, la fixture de refus
de rôle, les évolutions de la base Oracle et le comportement des coordonnées
`double` primitives de `Logement` (`0` par défaut) sont détaillés dans
[`docs/setup.md`](docs/setup.md). En résumé, sur Tomcat/Oracle local :

```bash
# Régénérer l'instantané après une évolution de schéma ou de données
./sql/snapshot/export-snapshot.sh

# Smoke-tests avec contrôles SQL et compte de refus de rôle
APJ_TEST_BASE_URL=http://localhost:8080/commune \
APJ_TEST_ORACLE_CONTAINER=oracle \
APJ_TEST_DENIED_USER=testrefus \
APJ_TEST_DENIED_PASSWORD=testrefus \
./backend/test-api.sh
```

Les évolutions de schéma ou de données sont appliquées sur la base cible puis
intégrées à l'instantané (`sql/snapshot/`). Ne pas rejouer les scripts
historiques `sql/archive/4-schema.sql` ni `sql/archive/5-seed.sql` sur une base
existante. La fixture
[`sql/fixtures/denied-role.sql`](sql/fixtures/denied-role.sql) crée le compte
de test `testrefus` (rôle `agent`, insertion/modification `LOGEMENT`, sans
suppression) et reste limitée à ce compte.

## Structure

```text
backend/
├── build.xml / build.sh
├── lib/                       # jars locaux (non versionnés)
└── src/
    ├── main/java/             # modules métier + api/ (infrastructure REST APJ)
    ├── main/resources/        # apj.properties
    └── main/webapp/           # WEB-INF/web.xml
frontend/
├── src/app/                   # core/affichage, core/api, features/commune
├── angular.json / proxy.conf.json
└── todo-frontend-projet.md
api/
└── POINTS-A-VALIDER-BACKEND.md
sql/
docs/                        # specs, framework APJ, guide des annotations
tools/
```
