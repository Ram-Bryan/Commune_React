# Mise en place et test de l'application Commune

Ce guide décrit le parcours actuellement utilisé : frontend Angular, API REST
Java/APJ, Oracle 11g et Tomcat 9. Les instructions pour importer un ancien dump,
utiliser WildFly ou lancer la migration Cinema ne font pas partie de ce parcours.

## Prérequis

- JDK 17 ou plus récent (le driver `ojdbc17.jar` du backend requiert Java 17+) ;
- Ant ;
- Node.js et npm ;
- Oracle 11g accessible sur le port `1521` ;
- Tomcat 9 accessible sur le port `8080` (le backend utilise `javax.servlet`).

Les jars Java ne sont pas versionnés. Voir [`backend/lib/README.md`](../backend/lib/README.md).
La configuration JDBC locale se trouve dans
`backend/src/main/resources/apj.properties`.

## Démarrer l'environnement existant

Vérifier que le conteneur Oracle existe et est démarré :

```bash
docker ps --filter name=oracle11g
```

S'il existe mais est arrêté, le démarrer avec `docker start oracle11g`. Ne pas
recréer le conteneur ni relancer les scripts de schéma sur une base déjà
initialisée.

Si Tomcat n'est pas déjà lancé, démarrer le Tomcat 9 local dans un terminal :

```bash
export TOMCAT_9_HOME="$HOME/Dev/L3/S5/Tomcat_9"
"$TOMCAT_9_HOME/bin/catalina.sh" run
```

Le serveur écoute sur `http://localhost:8080`. Garder ce terminal ouvert.

## Construire et déployer l'API

Depuis la racine du dépôt :

```bash
cd backend
./build.sh
```

Le script construit `build/dist/commune.war` et le copie dans le dossier
`webapps` du Tomcat détecté. Le nom du WAR crée le contexte `/commune`.
Pour construire le WAR sans le déployer, utiliser `./build.sh --no-deploy`.
Pour déployer vers un autre Tomcat, passer son dossier `webapps` en argument.

L'API REST de la première tranche est disponible sous
`http://localhost:8080/commune/api/v1/communes`.

## Vérifier l'API REST

Lister les communes et rechercher Ivandry :

```bash
curl -i 'http://localhost:8080/commune/api/v1/communes?page=1&pageSize=25'
curl -i 'http://localhost:8080/commune/api/v1/communes?nom=ivandry&page=1&pageSize=25'
```

Pour tester le CRUD, créer une commune temporaire :

```bash
curl -i -X POST 'http://localhost:8080/commune/api/v1/communes' \
  -H 'Content-Type: application/json' \
  --data '{"nom":"Commune test temporaire"}'
```

La réponse attendue est `201` avec un identifiant et un en-tête `Location`.
Remplacer `<ID>` par l'identifiant reçu :

```bash
curl -i 'http://localhost:8080/commune/api/v1/communes/<ID>'
curl -i -X PUT 'http://localhost:8080/commune/api/v1/communes/<ID>' \
  -H 'Content-Type: application/json' \
  --data '{"nom":"Commune test modifiée"}'
curl -i -X DELETE 'http://localhost:8080/commune/api/v1/communes/<ID>'
curl -i 'http://localhost:8080/commune/api/v1/communes/<ID>'
```

Résultats attendus : GET `200`, PUT `200`, DELETE `204`, puis GET `404`.
Les valeurs de `pageSize` acceptées sont `25`, `50`, `100` et `200`. Une
suppression d'une commune référencée doit répondre `409` ; ne pas supprimer les
communes de démonstration pour tester ce cas.

## Démarrer et tester le frontend

Dans un autre terminal :

```bash
cd frontend
npm install
npm start
```

Ouvrir `http://localhost:4200`. Le proxy Angular transmet `/api` à
`http://localhost:8080/commune/api`. Le frontend utilise actuellement le vrai
backend (`USE_MOCK_API = false` dans
`frontend/src/app/core/api/api.config.ts`). Pour travailler sans backend,
basculer temporairement cette valeur à `true`.

## Initialiser une nouvelle base uniquement

Ne suivre cette section que pour une nouvelle base vide. L'exécution de
`4-schema.sql` et `5-seed.sql` n'est pas une procédure de mise à jour et ne doit
pas être répétée sur un schéma déjà initialisé.

Créer le conteneur si nécessaire :

```bash
docker run -d --name oracle11g --restart unless-stopped --shm-size=1g \
  -p 1521:1521 obsmartsoft/orcl.db.11g:latest
```

Depuis la racine du dépôt, copier les scripts dans le conteneur :

```bash
docker cp sql/1-init.sql oracle11g:/tmp/1-init.sql
docker cp sql/2-apj.sql oracle11g:/tmp/2-apj.sql
docker cp sql/4-schema.sql oracle11g:/tmp/4-schema.sql
docker cp sql/5-seed.sql oracle11g:/tmp/5-seed.sql
docker exec -it oracle11g bash
```

Dans le conteneur, configurer l'environnement Oracle et créer le compte de
l'application :

```bash
su - oracle
export ORACLE_HOME=/u01/app/oracle-product/11.2.0/EE
export ORACLE_SID=EE
export PATH="$ORACLE_HOME/bin:$PATH"
sqlplus / as sysdba
```

Dans SQL*Plus, exécuter :

```sql
@/tmp/1-init.sql
EXIT
```

Puis, toujours dans le conteneur, exécuter les scripts APJ, schéma et données
initiales dans cet ordre :

```bash
sqlplus commune
```

SQL*Plus demande le mot de passe.

```sql
@/tmp/2-apj.sql
@/tmp/4-schema.sql
@/tmp/5-seed.sql
EXIT
```

Le mot de passe doit correspondre à celui configuré dans
`backend/src/main/resources/apj.properties`.
