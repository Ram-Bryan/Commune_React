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
export TOMCAT_HOME="$HOME/Softwares/Tomcat/tomcat-9"
"$TOMCAT_HOME/bin/catalina.sh" run
```

Le serveur écoute sur `http://localhost:8080`. Garder ce terminal ouvert.

## Construire et déployer l'API

Depuis la racine du dépôt :

```bash
cd backend
./build.sh
```

Le script construit `build/dist/commune.war` et le copie dans le dossier
`webapps` du Tomcat détecté. Il cherche `CATALINA_BASE`, `CATALINA_HOME`,
`TOMCAT_HOME`, `TOMCAT_9_HOME`, puis `$HOME/Softwares/Tomcat/tomcat-9`.
Le nom du WAR crée le contexte `/commune`.
Pour construire le WAR sans le déployer, utiliser `./build.sh --no-deploy`.
Pour déployer vers un autre Tomcat, passer son dossier `webapps` en argument.

L'API REST générique est disponible sous
`http://localhost:8080/commune/api/v1/apj`. Un seul `ApjServlet` sert les
ressources et lookups déclarés par annotations sur les modèles (chargés par
`ApjRegistre`).

## Vérifier l'API REST

Se connecter d'abord pour obtenir un cookie de session et un jeton CSRF :

```bash
export API='http://localhost:8080/commune/api/v1'
COOKIE=$(mktemp)
LOGIN=$(curl -sS -c "$COOKIE" -H 'Content-Type: application/json' \
  -d '{"identifiant":"admin","motdepasse":"test"}' \
  "$API/auth/login")
CSRF=$(python3 -c 'import json,sys; print(json.loads(sys.stdin.read())["csrfToken"])' <<< "$LOGIN")
```

Vérifier le contrat technique chargé par le frontend, lister les communes,
rechercher Ivandry et interroger un lookup :

```bash
curl -i -b "$COOKIE" "$API/apj/metadata"
curl -i -b "$COOKIE" "$API/apj/communes?page=1&pageSize=25"
curl -i -b "$COOKIE" "$API/apj/communes?nom=ivandry&page=1&pageSize=25"
curl -i -b "$COOKIE" "$API/apj/lookups/communes?q=Iv&limit=20"
```

`GET /api/v1/apj/metadata` renvoie `{ resources, lookups }` : ressources,
endpoints, champs, types, contraintes, choix, lookups, relations, maître/détail
et actions, avec les capacités `create`/`update`/`delete` filtrées selon
l'utilisateur connecté. Le contrat complet, le fallback générique et les flux
d'ajout de ressource (avec ou sans surcharge) sont décrits dans
[`docs/FRONTEND.md`](FRONTEND.md) ; les annotations Java elles-mêmes sont dans
[`docs/ANNOTATION.md`](ANNOTATION.md).

Pour tester le CRUD, créer une commune temporaire :

```bash
curl -i -b "$COOKIE" -X POST "$API/apj/communes" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $CSRF" \
  --data '{"nom":"Commune test temporaire"}'
```

La réponse attendue est `201` avec un identifiant et un en-tête `Location`.
Remplacer `<ID>` par l'identifiant reçu :

```bash
curl -i -b "$COOKIE" "$API/apj/communes/<ID>"
curl -i -b "$COOKIE" -X PUT "$API/apj/communes/<ID>" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $CSRF" \
  --data '{"nom":"Commune test modifiée"}'
curl -i -b "$COOKIE" -X DELETE "$API/apj/communes/<ID>" \
  -H "X-CSRF-Token: $CSRF"
curl -i -b "$COOKIE" "$API/apj/communes/<ID>"
```

Résultats attendus : GET `200`, PUT `200`, DELETE `204`, puis GET `404`.
Les valeurs de `pageSize` acceptées sont `25`, `50`, `100` et `200`. Une
suppression d'une commune référencée doit répondre `409` ; ne pas supprimer les
communes de démonstration pour tester ce cas. Les actions explicites
(`valider`, `annuler`) et la sauvegarde maître/détail (`save-with-details`)
sont appelées par `POST` depuis `/api/v1/apj/*`.

## Smoke-tests API sur Tomcat/Oracle

Le script [`backend/test-api.sh`](../backend/test-api.sh) crée et supprime ses
propres données temporaires. Sans variable, il vise le proxy Angular
`http://localhost:4200` et le compte `admin` / `test`. Pour le tester
directement contre Tomcat sur le contexte `/commune` :

```bash
APJ_TEST_BASE_URL=http://localhost:8080/commune \
./backend/test-api.sh
```

Le script vérifie la session (`401`), les métadonnées (`GET /api/v1/apj/metadata`,
`405` hors `GET`, contrat JSON, capacités et actions filtrées pour
l'administrateur et pour le compte restreint), les ressources inconnues
(`404`), le CRUD des communes, fokontany, logements et actes, les lookups, la
pagination, le format `PageResult` / `ApiProblem`, les champs interdits (`etat`,
`iduser`, `classe`, `nomtable`), les actions `valider` / `annuler`, les erreurs
indexées du maître/détail, le rollback d'une sauvegarde en échec et les
suppressions référencées (`409`). Les identifiants des données de démonstration
ne sont pas modifiés.

Variables utiles :

- `APJ_TEST_USER` / `APJ_TEST_PASSWORD` : compte administrateur à utiliser
  (par défaut `admin` / `test`) ;
- `APJ_TEST_DENIED_USER` / `APJ_TEST_DENIED_PASSWORD` : compte non
  superutilisateur pour le test de refus de rôle (les deux variables doivent
  être définies ensemble) ;
- `APJ_TEST_ORACLE_CONTAINER` : nom du conteneur Oracle (par exemple `oracle`)
  pour activer les vérifications SQL des traces `HISTORIQUE`, le test réussi de
  l'action `valider` et le nettoyage SQL de l'acte validé temporaire. Sans
  cette variable, ces contrôles sont ignorés et le script affiche `SKIP` ;
- `APJ_TEST_ORACLE_HOME`, `APJ_TEST_ORACLE_SID`, `APJ_TEST_ORACLE_USER` et
  `APJ_TEST_ORACLE_PASSWORD` : surcharges de connexion SQL*Plus si nécessaire.

## Fixture de refus de rôle

Le fichier [`sql/fixtures/denied-role.sql`](../sql/fixtures/denied-role.sql)
prépare un compte de test `testrefus` / `testrefus` (identifiant `2000`, rôle
`agent`, rang 2) qui dispose des règles `ACTIONROLE` d'insertion et de
modification sur `LOGEMENT`, mais pas de suppression. Il est idempotent et
limité à ce compte de test : il ne modifie pas les droits du compte
administrateur.

Sur le conteneur Oracle local :

```bash
docker exec -i oracle bash -lc \
  'export ORACLE_HOME=/u01/app/oracle/product/11.2.0/EE; export ORACLE_SID=EE; export PATH="$ORACLE_HOME/bin:$PATH"; sqlplus -s commune/Commune123' \
  < sql/fixtures/denied-role.sql
```

Lancer ensuite les smoke-tests avec le compte refusé et les contrôles SQL :

```bash
APJ_TEST_BASE_URL=http://localhost:8080/commune \
APJ_TEST_ORACLE_CONTAINER=oracle \
APJ_TEST_DENIED_USER=testrefus \
APJ_TEST_DENIED_PASSWORD=testrefus \
./backend/test-api.sh
```

Le test vérifie que `testrefus` peut créer et modifier un logement, que la
suppression de ce logement lui répond `403`, qu'aucune trace de suppression
n'est écrite, puis que l'administrateur peut le supprimer.

## Migrations Oracle

Ne pas rejouer `4-schema.sql` ni `5-seed.sql` sur une base existante. Les
évolutions ordonnées et vérifiées passent par `sql/migrations/` (voir
[`sql/migrations/README.md`](../sql/migrations/README.md)) :

```bash
python3 sql/migrations/migrate.py status
python3 sql/migrations/migrate.py verify
python3 sql/migrations/migrate.py apply
```

`status` lit le journal `APJ_SCHEMA_MIGRATION` sans rien modifier, `verify`
échoue s'il reste une migration en attente ou si un checksum diverge, et
`apply` applique les migrations en attente dans l'ordre. Sur une base déjà
initialisée avant le journal, lancer `apply` une fois : `001_baseline.sql`
vérifie seulement les préconditions du socle existant et enregistre la
baseline, sans modifier les données de démonstration. Le script utilise
SQL*Plus local s'il est présent, sinon `docker exec` dans le conteneur Oracle
`oracle` configurable par `APJ_ORACLE_CONTAINER`.

## Coordonnées de Logement (`double` primitif)

`Logement.longitude` et `Logement.latitude` sont des `double` Java primitifs :
un `double` ne peut pas être `null` et vaut `0` par défaut. Il n'y a plus de
copie locale de `bean/Champ.java` : le mapping standard du framework APJ gère
ces champs numériques dans les recherches et écritures SQL génériques.

L'API applique `0.0` lorsqu'une coordonnée est absente ou vaut `null` dans le
JSON de création ou de modification ; les réponses renvoient `0` et la base
enregistre `0`. Un `NULL` SQL éventuellement relu par le framework devient
`0.0`. Les smoke-tests vérifient les coordonnées à `0` dans les réponses et,
avec les contrôles Oracle optionnels, dans la table `LOGEMENT`.

## Démarrer et tester le frontend

Dans un autre terminal :

```bash
cd frontend
npm install
npm start
```

Ouvrir `http://localhost:4200`. Le proxy Angular transmet `/api` à
`http://localhost:8080/commune/api`. Le frontend utilise directement ce
backend ; il n'y a plus de mock local (`API_BASE_URL` est défini dans
`frontend/src/app/core/api/api.config.ts`).

## Initialiser une nouvelle base uniquement

Ne suivre cette section que pour une nouvelle base vide. L'exécution de
`4-schema.sql` et `5-seed.sql` n'est pas une procédure de mise à jour et ne doit
pas être répétée sur un schéma déjà initialisé.

### Méthode recommandée : instantané complet

Depuis la racine du dépôt, avec le conteneur Oracle `oracle11g` démarré :

```bash
./sql/snapshot/restore-snapshot.sh
```

Le script crée le compte `commune` s'il n'existe pas, importe la structure
(`sql/snapshot/structure.sql`), charge les données avec Oracle Data Pump
(`sql/snapshot/data.dmp`), puis réactive et valide les clés étrangères. Il
refuse d'écraser un schéma déjà peuplé. Les options (`ORACLE_CONTAINER`,
`DB_USER`, `DB_PASSWORD`, etc.) et la régénération de l'instantané sont
documentées dans [`sql/snapshot/README.md`](../sql/snapshot/README.md).

### Ancienne procédure manuelle (historique)

La procédure ci-dessous reste documentée pour référence ; elle n'est plus
nécessaire pour une installation neuve.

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
