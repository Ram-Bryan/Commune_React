# Frontend APJ — métadonnées, surcharges et flux de création

Ce guide décrit le fonctionnement du frontend Angular face à l'API APJ et
montre deux flux complets :

1. **`Animal`** : un CRUD brut, sans aucun fichier de surcharge frontend, avec
   seulement l'ajout de l'entrée de menu (`frontend/src/app/app-menu.ts`) ;
2. **`Facture`** : une surcharge frontend simple avec un champ `idclient`
   alimenté par un lookup vers `personnes`.

Le guide des annotations Java reste dans [`ANNOTATION.md`](ANNOTATION.md). Ici,
on part du principe que les annotations backend sont déjà comprises.

## 1. Qui possède quoi ?

| Sujet | Propriétaire | Où |
|---|---|---|
| Ressources exposées, endpoints, champs, types, contraintes (`obligatoire`, `longueurMax`, `creationSeule`), tri, filtres, lookups, choix, relations, actions, maître-détail | **Backend** | Annotations `@Apj*` + `GET /api/v1/apj/metadata` |
| Capacités effectives (`list`, `read`, `create`, `update`, `delete`) et actions autorisées | **Backend** | Calculées selon l'utilisateur connecté et `ACTIONROLE` |
| Libellés, ordre et mise en page, sections, colonnes, critères, champs masqués, placeholders, aides, formats, callbacks TypeScript | **Frontend** | Surcharges `frontend/src/app/features/commune/*.meta.ts` |
| Validation finale et autorisations réelles | **Backend** | Revérifiées à chaque requête (`400`, `403`) |

Le backend n'envoie **jamais** de JavaScript, de fonction, de libellé, de SQL
ou de mise en page. Le frontend ne reconstruit **jamais** le contrat technique
à partir de fichiers locaux : il le charge depuis les métadonnées.

Deux règles simples en découlent :

- le backend dit **ce qui existe et ce qui est permis** ;
- le frontend dit **comment on l'affiche**.

## 2. Chargement des métadonnées

```text
GET /api/v1/apj/metadata
```

- Authentifié obligatoire (session + CSRF comme le reste de l'API) ; sans
  session : `401`.
- Seule la méthode `GET` est acceptée ; les autres méthodes renvoient `405`
  avec `Allow: GET`.
- `ApjMetaService` charge cet endpoint **une seule fois après la connexion**,
  partage la requête concurrente, garde le résultat en cache mémoire et vide
  ce cache à la déconnexion.
- En cas d'échec, l'application affiche la page d'erreur avec un bouton
  « Réessayer » : il n'y a aucun fallback silencieux.
- Les guards `apjProtectedGuard` et `apjProtectedResourceGuard` imposent
  l'ordre : **authentification → chargement des métadonnées → vérification de
  capacité**. Aucun appel `/apj/metadata` n'est émis avant l'authentification.

Conséquence pratique : après avoir ajouté ou modifié une ressource côté
backend (nouvelles annotations, nouveau lookup, nouvelle capacité), **se
reconnecter** ou **recharger complètement la page** pour refaire l'appel
`GET /api/v1/apj/metadata` et vider l'ancien cache.

## 3. Contrat JSON

Réponse de `GET /api/v1/apj/metadata` :

```json
{
  "resources": {
    "communes": {
      "name": "communes",
      "endpoint": "/apj/communes",
      "exposed": true,
      "capabilities": {
        "list": true,
        "read": true,
        "create": true,
        "update": true,
        "delete": true
      },
      "fields": [
        {
          "name": "id",
          "type": "string",
          "readable": true,
          "writable": false,
          "required": false,
          "creationOnly": false,
          "maxLength": 0,
          "sortable": true,
          "filter": "none",
          "virtual": false,
          "lookup": null,
          "choices": null
        },
        {
          "name": "nom",
          "type": "string",
          "readable": true,
          "writable": true,
          "required": true,
          "creationOnly": false,
          "maxLength": 255,
          "sortable": true,
          "filter": "text",
          "virtual": false,
          "lookup": null,
          "choices": null
        }
      ],
      "actions": [],
      "masterDetail": null,
      "relations": []
    }
  },
  "lookups": {
    "personnes": {
      "name": "personnes",
      "valueField": "id",
      "labelField": "nomcomplet",
      "searchFields": ["nomcomplet"]
    }
  }
}
```

Forme fixe, sans propriété libre :

| Élément | Propriétés |
|---|---|
| Racine | `resources` (objet indexé par nom), `lookups` (objet indexé par nom). |
| Ressource | `name`, `endpoint` (`/apj/{nom}`), `exposed`, `capabilities`, `fields`, `actions`, `masterDetail`, `relations`. |
| Capacités | `list`, `read`, `create`, `update`, `delete` (booléens). |
| Champ | `name`, `type`, `readable`, `writable`, `required`, `creationOnly`, `maxLength`, `sortable`, `filter`, `virtual`, `lookup`, `choices`. |
| Action | `name` (segment d'URL), `type` (`valider` ou `annuler`). |
| Maître-détail | `null` ou `{ detailResource, parentLinkField }`. |
| Relation | `{ name, fields, linkField }` (sans SQL ni `apresWhere`). |
| Lookup | `name`, `valueField`, `labelField`, `searchFields`. |

Types exposés :

| Type Java du champ | `type` JSON | Rendu générique |
|---|---|---|
| `String`, `char`, `Character` | `string` | texte, ou `select` si `lookup`/`choices` |
| `int`, `Integer`, `long`, `double`, `float`, `BigDecimal`, etc. | `number` | nombre |
| `java.sql.Date`, `Timestamp`, `java.util.Date` | `date` | date |
| `boolean`, `Boolean` | `boolean` | case à cocher |
| Champ virtuel `points` | `geoPoints` | champ géographique dédié |

Filtres exposés :

| `TypeFiltre` | `filter` JSON |
|---|---|
| `AUCUN` | `none` |
| `TEXTE` | `text` |
| `SELECT` | `select` |
| `NOMBRE` | `number` |
| `DATE` | `date` |
| `BOOLEEN` | `booleen` |

Règles importantes :

- **Toutes** les ressources déclarées sont présentes dans `resources`, y
  compris `acte-personne` (`exposed: false`, toutes les capacités à `false`,
  aucune action).
- Les champs sont les champs annotés de la classe de lecture puis du modèle,
  suivis des `champsLectureSupplementaires`, puis de `points` en fin de liste
  pour `communes`, `fokontany` et `logements`.
- `lookup` contient le nom d'un lookup présent dans `lookups`, ou `null`.
- `choices` contient le tableau statique déclaré par `choix`, ou `null`.
- Aucun libellé, aucune section, aucun ordre de formulaire et aucun callback ne
  figurent dans les métadonnées.

### Capacités et autorisations

| Élément | Règle backend |
|---|---|
| `capabilities.list`, `capabilities.read` | `true` si `exposee`, sinon `false`. |
| `capabilities.create` | `exposee && !lectureSeule && estAutorise("insert", modele)`. |
| `capabilities.update` | `exposee && !lectureSeule && estAutorise("update", modele)`. |
| `capabilities.delete` | `exposee && !lectureSeule && estAutorise("delete", modele)`. |
| Action `TypeAction.VALIDER` | Présente seulement si `exposee && estAutorise("validate", modele)`, `type: "valider"`. |
| Action `TypeAction.ANNULER` | Présente seulement si `exposee && estAutorise("update", modele)`, `type: "annuler"`. |

`UserEJBBean.estAutorise(action, modele)` s'appuie sur les règles `ACTIONROLE`
chargées à la connexion. Une session sans utilisateur chargé ou sans règle
`ActionRole` (cas de l'administrateur) laisse l'action autorisée. Dès qu'il
existe des règles, une action sans règle correspondante est refusée et toute
exception produit `false`. Un refus provoque un `403`
(`application/problem+json`) ; le frontend n'utilise ses capacités que pour
l'affichage, le backend revérifie systématiquement.

La suppression (`DELETE /api/v1/apj/{resource}/{id}`) n'est pas une
`@ApjAction` : le frontend la déduit de `capabilities.delete` et de la
surcharge éventuelle de la page.

Une ressource annotée `@ApjRessource(lectureSeule = true)` n'accepte ni
création, ni modification, ni suppression génériques : `POST`/`PUT`/`DELETE`
renvoient `403` et les capacités `create`/`update`/`delete` valent `false`, même
pour l'administrateur. Les actions explicitement déclarées (par exemple
`valider`/`annuler` sur `stock-engage`) restent disponibles.

## 4. Fallback générique : une ressource sans surcharge

À partir des seules métadonnées, le frontend expose déjà toutes les routes
génériques de `app.routes.ts` :

| Vue | Route |
|---|---|
| Liste / recherche | `/apj/:resource` |
| Création | `/apj/:resource/nouvelle` |
| Fiche | `/apj/:resource/:id` |
| Modification | `/apj/:resource/:id/modifier` |

Sans surcharge, `ApjMetaService` construit automatiquement :

- **liste** : colonnes = champs `readable && !virtual` dans l'ordre déclaré ;
  colonnes triables selon `sortable` ; critères = champs `readable` avec
  `filter !== 'none'` ; pagination par défaut `25` ; liens « Consulter » et
  « Modifier » ; bouton de création si `capabilities.create` est vrai ;
- **fiche** : champs `readable` dans l'ordre déclaré ; titre = libellé de la
  ressource ; liens retour et modification ;
- **création** : formulaire avec les champs `writable` dans l'ordre déclaré ;
- **modification** : mêmes champs, sauf `creationOnly` qui devient lecture
  seule et n'est pas soumis ;
- **suppression** : action « Supprimer » ajoutée si `capabilities.delete` est
  vrai et si la fiche n'a pas de surcharge d'actions ;
- **libellés** : humanisés depuis les noms techniques (`animals` →
  `Animals`, `date_naissance` → `Date Naissance`) ;
- **lookups** : un champ avec `lookup` est rendu par `ApjLookupComponent`
  (formulaire et critère de recherche). La saisie appelle
  `GET /api/v1/apj/lookups/{lookup}?q=...&limit=...` avec par défaut
  `minChars = 2`, `limit = 20` et un délai `debounceMs = 250` ms. Seule la
  valeur (`valueField`) est soumise ; le libellé sélectionné reste à l'écran.
  Une surcharge peut ajouter `contextFields` (paramètre HTTP → champ du
  formulaire), transmis à la recherche et inclus dans la clé de cache, ainsi
  que `copyValues` (champ du formulaire → propriété de `option.values`) pour
  préremplir des champs liés à l'option sélectionnée. En maître/détail, les
  recherches de ligne reçoivent les valeurs du formulaire parent et de la ligne.

Le titre de création générique est par exemple `Nouveau animals` et le titre
de fiche `Animals` : ce sont des fallbacks volontairement neutres, que seule
une surcharge permet d'améliorer.

## 5. Surcharges frontend et DTO

Le backend possède le contrat technique ; le frontend possède la présentation.

- Une surcharge est un objet `ResourceSurcharge` dans
  `frontend/src/app/features/commune/*.meta.ts` (par exemple
  `commune.meta.ts`, `sexe.meta.ts`).
- Elle est enregistrée dans le tableau `APJ_RESOURCES` de
  `frontend/src/app/app.config.ts`, injecté via `APJ_RESOURCE_REGISTRY` dans
  `ApjMetaService`.
- Les DTO TypeScript dans
  `frontend/src/app/features/commune/models/*.model.ts` sont **optionnels** :
  ils servent au typage des surcharges et des écrans dédiés. Il n'y a pas de
  dossier `modele/` pour les modèles de données ; `frontend/modele/` contient
  des maquettes de design. Un DTO partagé est exporté depuis
  `models/index.ts`.
- On ne modifie pas les composants génériques (`apj-page-recherche`,
  `apj-page-consulte`, `apj-page-insert`, etc.) pour personnaliser une
  ressource : la surcharge est la seule configuration à ajouter. Un écran
  réellement spécial (comme `acte-saisie`) reste un composant dédié déclaré
  avant les routes génériques ; il lit le contrat via
  `metadata.obtenir('actes')`.

Une surcharge peut définir :

- `label` de la ressource ;
- `fields` : `label`, `type` d'affichage, `placeholder`, `helpText`,
  `options`, `choiceLabels` (libellés des choix backend), `lookup` (présentation :
  `minChars`, `limit`, `debounceMs`, `initialLabelField`), `validations`
  (`min`, `max`, `minLength`, `maxLength`, `email`, `pattern`), `generation`
  (calcul TypeScript d'un champ), `format` (affichage d'une valeur) ;
- `pages.recherche`, `pages.consulte`, `pages.insert`, `pages.insertMultiple`
  (titres, critères, colonnes, liens, actions, ordre/visibilité des champs,
  sections, `createHref`, etc.) ;
- `masterDetail` (`minRows`, `maxRows`).

Règles de fusion :

- **Priorité des libellés** : libellé de page (`ChampVue.label`, par exemple
  `pages.consulte.fields[].label`) > libellé de la surcharge de ressource
  (`fields[].label`) > libellé humanisé depuis le nom technique.
- Une ressource sans surcharge reste entièrement fonctionnelle grâce au
  fallback générique.
- `required`, `creationOnly`, `maxLength`, `readable` et `writable` restent
  ceux des métadonnées backend : une surcharge ne peut pas retirer une
  contrainte `required` ou `maxLength` (ces règles de surcharge sont filtrées
  à la fusion).
- Une page peut tout surcharger ou ne rien surcharger ; chaque clé absente
  reprend le fallback générique.
- Pour afficher l'action de suppression sur une fiche surchargée, la surcharge
  `pages.consulte.actions` doit déclarer une action de nom `supprimer`
  (`method: 'DELETE'`) ; elle n'est affichée que si `capabilities.delete` est
  vrai. Dès qu'une surcharge d'actions est fournie, l'action générique
  « Supprimer » n'est plus ajoutée automatiquement.
- Les callbacks (`format`, `calculer`, `href`, `items`) sont du TypeScript
  exécuté dans le navigateur ; le backend n'en envoie jamais.

## 6. Flux 1 — `Animal` : CRUD brut sans surcharge

Objectif : obtenir un CRUD complet en HTTP et dans Angular **sans écrire de
fichier de surcharge, de DTO ou de composant frontend**. Le nom de ressource
choisi est `animals` (table `ANIMAL`). Le nom est libre : `nom = "animal"`
donnerait `/api/v1/apj/animal` et `/apj/animal`.

### 6.1. Base de données

Pour une base neuve, ajouter au schéma (instantané
`sql/snapshot/structure.sql`, référence historique `sql/archive/4-schema.sql`) ;
pour une base existante, appliquer la modification en base puis régénérer
l'instantané :

```sql
CREATE TABLE ANIMAL (
  id   VARCHAR2(50)  PRIMARY KEY,
  nom  VARCHAR2(255) NOT NULL
);

CREATE SEQUENCE SEQ_ANIMAL START WITH 1 INCREMENT BY 1 NOCACHE;

CREATE OR REPLACE FUNCTION getseq_animal RETURN NUMBER IS
  v_seq NUMBER;
BEGIN
  SELECT SEQ_ANIMAL.NEXTVAL INTO v_seq FROM DUAL;
  RETURN v_seq;
END;
/
```

`ClassMAPTable` attend une clé primaire `id` texte générée par une fonction de
séquence passée à `preparePk`. Le préfixe (`ANI`) et la fonction
(`getseq_animal`) sont ceux utilisés par `construirePK`.

### 6.2. Backend Java : `commune/Animal.java`

Créer `backend/src/main/java/commune/Animal.java`. Le fichier doit être dans
les paquets métiers déclarés (`commune`, `referentiel`, `achat`, `vente`,
`stock`) :

```java
package commune;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "animals")
public class Animal extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 255,
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String nom;

    public Animal() throws Exception {
        this.setNomTable("animal");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("ANI", "getseq_animal");
        this.setId(makePK(c));
    }

    @Override
    public String getTuppleID() {
        return id;
    }

    @Override
    public String getAttributIDName() {
        return "id";
    }

    @Override
    public String[] getMotCles() {
        return new String[]{};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }
}
```

Points clés :

- `@ApjChamp(tri = true)` sur `id` sans `ecriture = true` : l'identifiant est
  lisible et triable, mais jamais écrit par le client (généré par
  `construirePK`) ;
- `nom` est écrit, obligatoire, limité à 255 caractères, triable et filtrable
  en texte ;
- aucun `@ApjLookup`, `@ApjRelation`, `@ApjAction`, aucune classe `AnimalLib`
  et aucune méthode `controler` ne sont nécessaires pour un CRUD brut. On
  ajoute `controler` (avec `ValidationException(message, champ)`) uniquement
  pour une règle métier supplémentaire.

Compiler et déployer :

```bash
cd backend
./build.sh
```

Le registre (`ApjRegistre`) scanne les classes annotées au démarrage. Une
déclaration incohérente (lookup inconnu, choix non statique, etc.) fait échouer
le déploiement avec un message dans le journal Tomcat.

### 6.3. Ce que le backend expose automatiquement

Après reconnexion, `GET /api/v1/apj/metadata` contient une entrée `animals`
(les capacités ci-dessous sont celles de l'administrateur ; un compte restreint
peut avoir `create`/`update`/`delete` à `false`) :

```json
{
  "resources": {
    "animals": {
      "name": "animals",
      "endpoint": "/apj/animals",
      "exposed": true,
      "capabilities": {
        "list": true, "read": true, "create": true, "update": true, "delete": true
      },
      "fields": [
        {
          "name": "id", "type": "string",
          "readable": true, "writable": false,
          "required": false, "creationOnly": false, "maxLength": 0,
          "sortable": true, "filter": "none",
          "virtual": false, "lookup": null, "choices": null
        },
        {
          "name": "nom", "type": "string",
          "readable": true, "writable": true,
          "required": true, "creationOnly": false, "maxLength": 255,
          "sortable": true, "filter": "text",
          "virtual": false, "lookup": null, "choices": null
        }
      ],
      "actions": [],
      "masterDetail": null,
      "relations": []
    }
  },
  "lookups": {}
}
```

`lookups` contient en réalité tous les lookups du projet ; `animals` n'en
déclare aucun. Aucun code du servlet, du registre ou du routeur n'a été
modifié.

Les routes HTTP génériques existent alors immédiatement :

| Action | Requête | Réponse |
|---|---|---|
| Lister | `GET /api/v1/apj/animals?page=1&pageSize=25` | `200`, `PageResult` |
| Rechercher | `GET /api/v1/apj/animals?nom=re&page=1&pageSize=25` | `200`, filtre texte |
| Lire | `GET /api/v1/apj/animals/{id}` | `200` ou `404` |
| Créer | `POST /api/v1/apj/animals` avec `{"nom":"Rex"}` + `X-CSRF-Token` | `201`, `Location` |
| Modifier | `PUT /api/v1/apj/animals/{id}` avec `{"nom":"Rex 2"}` + `X-CSRF-Token` | `200` |
| Supprimer | `DELETE /api/v1/apj/animals/{id}` + `X-CSRF-Token` | `204` |

Un corps sans `nom`, avec un `nom` trop long ou avec un champ inconnu renvoie
`400` (`application/problem+json`, erreurs indexées par champ). Sans règle
`ACTIONROLE` l'autorisant, `POST`/`PUT`/`DELETE` renvoient `403`.

### 6.4. Frontend : rien à créer pour le CRUD brut

Aucun fichier Angular n'est nécessaire pour obtenir les écrans :

- `/apj/animals` charge les métadonnées et génère la liste (colonnes `Id`,
  `Nom` triables, critère de recherche `Nom`, bouton de création, liens
  Consulter/Modifier) ;
- `/apj/animals/nouvelle` génère le formulaire avec le seul champ `Nom`
  (obligatoire, 255 caractères) ;
- `/apj/animals/{id}` affiche la fiche `Id`/`Nom` et l'action `Supprimer` si
  `capabilities.delete` est vrai ;
- `/apj/animals/{id}/modifier` réutilise le formulaire éditable ;
- les libellés par défaut sont humanisés : ressource `Animals`, champs `Id` et
  `Nom` ; le titre de création est « Nouveau animals » et la fiche « Animals ».

### 6.5. Ajouter l'entrée de menu

Le menu latéral est une configuration statique (`MENU_GROUPES` dans
`frontend/src/app/app-menu.ts`), complétée à l'exécution par les métadonnées :
une entrée `{ resource: '...' }` n'apparaît que si la ressource existe, que
`capabilities.list` vaut `true` et que la page de recherche est disponible.

Ajouter par exemple `animals` dans le groupe « Référentiels » :

```ts
{
  label: 'Référentiels',
  items: [
    { resource: 'sexes' },
    { resource: 'types-actes' },
    { resource: 'types-actes-champs' },
    { resource: 'types-actes-necessaires' },
    { resource: 'animals' },
  ],
},
```

Options utiles de l'entrée de menu :

```ts
{ resource: 'animals' }                       // libellé = titre de la recherche ou libellé ressource
{ resource: 'animals', label: 'Animaux' }     // libellé spécifique au menu
```

Ce n'est **pas** une surcharge de ressource : sans cette ligne, les écrans
`/apj/animals` restent accessibles par URL directe, mais rien n'apparaît dans
le menu. L'ajout modifie un fichier statique Angular : il faut recompiler /
redémarrer le frontend (`npm start` en développement, `npm run build` pour un
build de production), puis se reconnecter ou recharger complètement la page
pour recharger les métadonnées backend mises en cache.

### 6.6. Enchaînement complet

1. SQL appliqué (table `ANIMAL` + `SEQ_ANIMAL` + `getseq_animal`).
2. `backend/src/main/java/commune/Animal.java` créé.
3. `./build.sh` dans `backend/` → WAR redéployé.
4. Entrée `{ resource: 'animals' }` ajoutée dans `frontend/src/app/app-menu.ts`.
5. Frontend rechargé ou recompilé, puis utilisateur reconnecté pour recharger
   `/api/v1/apj/metadata`.
6. Menu → `Animals` → liste → `Nouvelle entrée` → formulaire `Nom` → fiche
   `Id`/`Nom` → modification / suppression selon les capacités.

Si plus tard on veut de meilleurs libellés ou une mise en page dédiée, on
ajoute une surcharge `animal.meta.ts` enregistrée dans `APJ_RESOURCES`, sur le
même modèle que l'exemple `Facture` ci-dessous.

## 7. Flux 2 — `Facture` : surcharge + lookup `idclient` → `personnes`

Objectif : un CRUD `factures` avec un champ `idclient` qui pointe vers
`PERSONNE`, saisi via un lookup d'autocomplétion vers les personnes, et une
surcharge frontend simple pour les libellés, critères, colonnes et actions.

Le lookup `personnes` **existe déjà** dans le backend : il est déclaré sur
`PersonneLib` (`backend/src/main/java/commune/PersonneLib.java`) :

```java
@ApjLookup(
        nom = "personnes",
        recherche = "nomcomplet",
        libelles = {"nomcomplet", "prenom", "nom"},
        valeur = "id")
public class PersonneLib extends Personne { ... }
```

Il ne faut donc **pas** redéclarer `@ApjLookup(nom = "personnes")` sur
`Facture` (le registre refuse les lookups dupliqués au démarrage). Le modèle
`Facture` référence simplement ce lookup par `@ApjChamp(..., lookup = "personnes")`.

### 7.1. Base de données

Table + séquence + fonction, dans l'instantané de structure
(`sql/snapshot/structure.sql`, référence historique `sql/archive/4-schema.sql`)
ou appliquées en base existante puis exportées :

```sql
CREATE TABLE FACTURE (
  id        VARCHAR2(50)   PRIMARY KEY,
  idclient  VARCHAR2(50)   NOT NULL REFERENCES PERSONNE(id),
  montant   NUMBER(12,2)   NOT NULL,
  CONSTRAINT FACTURE_MONTANT_CK CHECK (montant >= 0)
);

CREATE SEQUENCE SEQ_FACTURE START WITH 1 INCREMENT BY 1 NOCACHE;

CREATE OR REPLACE FUNCTION getseq_facture RETURN NUMBER IS
  v_seq NUMBER;
BEGIN
  SELECT SEQ_FACTURE.NEXTVAL INTO v_seq FROM DUAL;
  RETURN v_seq;
END;
/
```

`MONTANT` est numérique ; côté Java on peut utiliser `double` (comme les
autres montants du projet) ou `BigDecimal`. L'exemple ci-dessous reste simple
avec `double` et une validation métier dans `controler`.

### 7.2. Backend Java : `commune/Facture.java`

Créer `backend/src/main/java/commune/Facture.java` :

```java
package commune;

import bean.ClassMAPTable;
import bean.ValidationException;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "factures")
public class Facture extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 50,
            tri = true,
            filtre = TypeFiltre.SELECT,
            lookup = "personnes")
    private String idclient;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            tri = true,
            filtre = TypeFiltre.NOMBRE)
    private double montant;

    public Facture() throws Exception {
        this.setNomTable("facture");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("FAC", "getseq_facture");
        this.setId(makePK(c));
    }

    @Override
    public String getTuppleID() {
        return id;
    }

    @Override
    public String getAttributIDName() {
        return "id";
    }

    @Override
    public String[] getMotCles() {
        return new String[]{};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdclient() {
        return idclient;
    }

    public void setIdclient(String idclient) {
        this.idclient = idclient;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (montant < 0) {
            throw new ValidationException(
                    "Le montant de la facture ne peut pas être négatif.", "montant");
        }
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }
}
```

Points clés :

- `idclient` est écrit avec `lookup = "personnes"`, filtré en `SELECT`
  (égalité stricte sur l'identifiant), et obligatoire ; la clé étrangère SQL
  vérifie en plus que la personne existe ;
- `montant` est écrit, obligatoire et filtrable en nombre ; le contrôle
  métier renvoie une erreur `400` indexée `montant` si la valeur est négative ;
- `id` reste en lecture seule et généré par `construirePK` avec le préfixe
  `FAC` ;
- aucun `FactureLib` n'est nécessaire pour cet exemple simple.

Compiler et déployer (`cd backend && ./build.sh`), puis se reconnecter pour
recharger les métadonnées.

### 7.3. Métadonnées attendues

`GET /api/v1/apj/metadata` contient alors une ressource `factures` :

```json
{
  "resources": {
    "factures": {
      "name": "factures",
      "endpoint": "/apj/factures",
      "exposed": true,
      "capabilities": {
        "list": true, "read": true, "create": true, "update": true, "delete": true
      },
      "fields": [
        {
          "name": "id", "type": "string",
          "readable": true, "writable": false,
          "required": false, "creationOnly": false, "maxLength": 0,
          "sortable": true, "filter": "none",
          "virtual": false, "lookup": null, "choices": null
        },
        {
          "name": "idclient", "type": "string",
          "readable": true, "writable": true,
          "required": true, "creationOnly": false, "maxLength": 50,
          "sortable": true, "filter": "select",
          "virtual": false, "lookup": "personnes", "choices": null
        },
        {
          "name": "montant", "type": "number",
          "readable": true, "writable": true,
          "required": true, "creationOnly": false, "maxLength": 0,
          "sortable": true, "filter": "number",
          "virtual": false, "lookup": null, "choices": null
        }
      ],
      "actions": [],
      "masterDetail": null,
      "relations": []
    }
  },
  "lookups": {
    "personnes": {
      "name": "personnes",
      "valueField": "id",
      "labelField": "nomcomplet",
      "searchFields": ["nomcomplet"]
    }
  }
}
```

`lookups` contient aussi tous les autres lookups existants du projet. Sans
surcharge, `/apj/factures` fonctionnerait déjà : le champ `idclient` serait
rendu par le composant lookup générique et le formulaire soumettrait
`{"idclient": "PER...", "montant": 1000}`.

### 7.4. Surcharge frontend : `facture.meta.ts`

Créer `frontend/src/app/features/commune/facture.meta.ts`. On y règle
uniquement la présentation : libellés, placeholder, aide, critères, colonnes,
titre de fiche, action de suppression et titres de formulaire.

```ts
import { ResourceSurcharge } from '../../core/apj/models';
import { FactureDto } from './models';

export const factureSurcharge: ResourceSurcharge<FactureDto> = {
  name: 'factures',
  label: 'Facture',
  fields: [
    {
      name: 'id',
      label: 'Identifiant',
      helpText: 'Identifiant généré par le serveur.',
    },
    {
      name: 'idclient',
      label: 'Client',
      placeholder: 'Rechercher une personne…',
      helpText: 'Rechercher par nom complet, puis sélectionner la personne.',
      lookup: {
        minChars: 2,
        limit: 20,
      },
    },
    {
      name: 'montant',
      label: 'Montant',
      placeholder: '0',
      helpText: 'Montant de la facture en ariary.',
    },
  ],
  pages: {
    recherche: {
      title: 'Factures',
      criteria: [
        { name: 'idclient', order: 1 },
        { name: 'montant', order: 2 },
      ],
      columns: [
        { key: 'id', sortable: true },
        { key: 'idclient', label: 'Client (identifiant)', sortable: true },
        { key: 'montant', sortable: true, align: 'right' },
      ],
      pageSize: 25,
      createHref: '/apj/factures/nouvelle',
      createLabel: 'Créer une facture',
    },
    consulte: {
      title: (facture) => `Facture ${facture.id}`,
      fields: [
        { name: 'id', order: 1 },
        { name: 'idclient', label: 'Client (identifiant)', order: 2 },
        { name: 'montant', order: 3 },
      ],
      returnHref: '/apj/factures',
      editHref: (facture) =>
        `/apj/factures/${encodeURIComponent(facture.id)}/modifier`,
      actions: [
        {
          name: 'supprimer',
          label: 'Supprimer',
          method: 'DELETE',
          confirmation: 'Supprimer définitivement cette facture ?',
          tone: 'danger',
        },
      ],
    },
    insert: {
      title: 'Nouvelle facture',
      editTitle: 'Modifier la facture',
      form: {
        fields: [
          { name: 'idclient', order: 1 },
          { name: 'montant', order: 2 },
        ],
      },
      submitLabel: 'Enregistrer la facture',
    },
  },
};
```

Remarques sur cette surcharge :

- `fields[].lookup` ne remplace pas le lookup backend : il ajoute seulement
  des options de présentation (`minChars`, `limit`, `debounceMs`,
  `initialLabelField`). La ressource, le champ valeur, le champ libellé et les
  champs de recherche viennent de `@ApjLookup(nom = "personnes")` via les
  métadonnées.
- Dans la liste et la fiche, `idclient` affiche l'identifiant de la personne
  tant qu'aucun champ libellé (`idclientlib`) n'est exposé. Si on souhaite
  afficher le nom complet en liste/fiche, ajouter une classe `FactureLib`
  exposant `idclientlib` en lecture seule et mettre
  `initialLabelField: 'idclientlib'` dans `lookup` (le composant privilégie ce
  libellé dans `valeurAffichageChamp`). Pour cet exemple simple, on garde
  l'identifiant et le libellé est visible pendant la sélection dans le lookup.
- `pages.consulte.actions` doit déclarer `supprimer` pour que le bouton de
  suppression surchargé apparaisse ; il n'est rendu que si
  `capabilities.delete === true`.
- Les contraintes `required` (`idclient`, `montant`) et `maxLength` (`50`)
  viennent toujours du backend : elles ne sont pas redéclarées dans la
  surcharge.

### 7.5. DTO TypeScript optionnel

Créer `frontend/src/app/features/commune/models/facture.model.ts` :

```ts
import type { PageResult } from '../../../core/affichage/affichage.models';

export interface FactureDto {
  id: string;
  idclient: string;
  montant: number;
}

export interface FactureWrite {
  idclient: string;
  montant: number;
}

export type FacturePageResponse = PageResult<FactureDto>;
```

Puis l'exporter dans
`frontend/src/app/features/commune/models/index.ts` :

```ts
export * from './facture.model';
```

Ce DTO n'est pas obligatoire pour le fonctionnement : il type la surcharge et
d'éventuels écrans dédiés. Pour un exemple minimal, on peut aussi le laisser
local à `facture.meta.ts`.

### 7.6. Enregistrer la surcharge

Dans `frontend/src/app/app.config.ts`, importer la surcharge et l'ajouter à
`APJ_RESOURCES` :

```ts
import { factureSurcharge } from './features/commune/facture.meta';

export const APJ_RESOURCES = [
  // ...
  factureSurcharge,
] as const;
```

### 7.7. Ajouter l'entrée de menu

Dans `frontend/src/app/app-menu.ts`, ajouter `{ resource: 'factures' }` dans
un groupe existant ou dans un nouveau groupe :

```ts
{
  label: 'Facturation',
  items: [{ resource: 'factures' }],
},
```

L'entrée n'apparaît que si `factures` est présent dans les métadonnées avec
`capabilities.list === true`. Le libellé du menu reprend le titre de la page
de recherche (`Factures`) faute de `label` explicite dans l'entrée.

Recompiler / redémarrer le frontend, puis se reconnecter ou recharger
complètement la page pour recharger `/api/v1/apj/metadata` (nouvelle ressource
`factures` et cache vidé).

### 7.8. Fonctionnement du lookup à l'écran

1. **Formulaire de création/modification** : `ApjFormFieldComponent` voit que
   le champ `idclient` porte un `lookup` (construit depuis les métadonnées
   backend + la surcharge) et rend `ApjLookupComponent`.
2. **Saisie** : à partir de `minChars = 2`, après un délai de `250` ms, le
   composant appelle :

   ```text
   GET /api/v1/apj/lookups/personnes?q=Rak&limit=20
   ```

   Le backend interroge `PersonneLib` sur `nomcomplet` et renvoie des options
   `{ "value": "PER...", "label": "Rakoto Jean" }`.
3. **Sélection** : le champ `idclient` reçoit la valeur `PER...` ; le libellé
   `Rakoto Jean` reste affiché dans le champ de recherche.
4. **Soumission** : `POST /api/v1/apj/factures` envoie `idclient` (identifiant)
   et `montant`. Le backend valide les champs obligatoires, la longueur, le
   contrôle `controler` et la clé étrangère.
5. **Critère de recherche** : dans `/apj/factures`, le critère `idclient`
   utilise aussi `ApjLookupComponent` (les critères sont construits depuis les
   métadonnées du champ). La requête liste transmet l'identifiant choisi en
   filtre `SELECT` exact.
6. **Fiche** : en l'absence de `idclientlib`, la fiche affiche l'identifiant
   `PER...` ; avec `initialLabelField` et un champ libellé exposé, elle
   afficherait le nom complet.

### 7.9. Enchaînement complet

1. SQL `FACTURE` + `SEQ_FACTURE` + `getseq_facture`.
2. `backend/src/main/java/commune/Facture.java`.
3. `./build.sh` dans `backend/`.
4. `frontend/src/app/features/commune/models/facture.model.ts` (optionnel) +
   export dans `models/index.ts`.
5. `frontend/src/app/features/commune/facture.meta.ts`.
6. Ajout de `factureSurcharge` dans `APJ_RESOURCES` (`app.config.ts`).
7. Ajout de `{ resource: 'factures' }` dans `MENU_GROUPES` (`app-menu.ts`).
8. Frontend recompilé/rechargé, utilisateur reconnecté pour recharger les
   métadonnées.
9. Menu `Factures` → `Créer une facture` → lookup `Client` (taper au moins 2
   caractères, choisir une personne) + montant → enregistrer → fiche / liste /
   modification / suppression selon les capacités.

## 8. Aide-mémoire : ajouter une ressource

1. **Backend** : SQL (table, séquence, fonction si nécessaire), modèle dans
   `backend/src/main/java/commune/` étendant `ClassMAPTable`, `@ApjRessource`,
   `@ApjChamp` sur chaque champ, `@ApjLookup` si la ressource alimente un
   lookup, `@ApjRelation`/`@ApjAction` si besoin, validations dans
   `controler...` avec `ValidationException(message, champ)`.
2. **Build backend** : `cd backend && ./build.sh` ; vérifier le journal Tomcat.
3. **Contrat** : après reconnexion ou rechargement complet, vérifier
   `GET /api/v1/apj/metadata` et l'endpoint `/api/v1/apj/{nom}`.
4. **CRUD brut** : rien à créer côté Angular en dehors de l'entrée éventuelle
   `{ resource: '{nom}' }` dans `MENU_GROUPES` (`app-menu.ts`).
5. **Présentation** (optionnelle) : `*.meta.ts` dans
   `frontend/src/app/features/commune/` + DTO dans `models/*.model.ts` si
   utile, puis enregistrement dans `APJ_RESOURCES` (`app.config.ts`).
6. **Recharger** le frontend (build/redémarrage) et se reconnecter pour vider
   le cache mémoire des métadonnées.
