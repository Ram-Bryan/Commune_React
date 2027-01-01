# Annotations APJ — guide pratique

L'API REST du backend est **générique** : elle lit au démarrage les annotations
des classes des paquets métiers déclarés (`commune`, `referentiel`, `achat`,
`vente`, `stock`), puis expose uniquement ce qui est déclaré.
Le navigateur ne fournit jamais de nom de classe, de table, de colonne SQL ou
d'action libre : il demande une ressource, un champ ou une action déclarés par
annotation.

Les annotations sont dans `api.annotation` :

| Annotation | Cible | Rôle |
|---|---|---|
| `@ApjRessource` | une classe | Expose la classe comme ressource REST (`/api/v1/apj/{nom}`). |
| `@ApjChamp` | un champ | Autorise la lecture, l'écriture, le tri ou le filtrage d'un champ ; déclare aussi un lookup ou des choix statiques. |
| `@ApjLookup` | une classe | Expose un lookup de recherche (`/api/v1/apj/lookups/{nom}`). |
| `@ApjRelation` | une classe | Ajoute une liste d'objets liés au JSON d'une fiche. |
| `@ApjAction` / `@ApjActions` | une classe | Déclare une action métier appelable en `POST`. |

Les énumérations utiles sont dans `api.registre` :
`TypeFiltre` et `TypeAction`.

## Règle de base : rien n'est exposé par défaut

- Une classe sans `@ApjRessource` n'est pas une ressource REST. Elle peut
  toutefois porter un `@ApjLookup`.
- Un champ sans `@ApjChamp` est **complètement ignoré** : ni lu, ni écrit, ni
  filtrable, ni triable.
- Les noms de ressources, lookups, actions et champs sont ceux déclarés dans le
  code. Le client ne peut pas en inventer.
- Les classes exposées doivent être directement dans l'un des paquets métiers
  déclarés et étendre `ClassMAPTable`.

## Déclarer une ressource

```java
@ApjRessource(nom = "communes", lecture = CommuneLib.class)
public class Commune extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 255,
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String nom;
    // ...
}
```

`@ApjRessource` :

| Attribut | Obligatoire | Défaut | Effet |
|---|---|---|---|
| `nom` | oui | — | Nom dans l'URL : `/api/v1/apj/communes`. |
| `lecture` | non | la classe elle-même | Classe utilisée pour les lectures (souvent `XxxLib` pour les libellés des vues). |
| `exposee` | non | `true` | `false` pour une ressource interne, par exemple une ligne enfant réservée au maître-détail. |
| `lectureSeule` | non | `false` | `true` pour interdire les créations, modifications et suppressions génériques. Les actions explicitement déclarées restent disponibles. |
| `champsLectureSupplementaires` | non | `{}` | Champs de lecture qui ne peuvent pas être annotés directement, par exemple `etat` ou `iduser` hérités du framework. |

Une ressource `lectureSeule = true` renvoie `403` sur `POST`, `PUT`, `DELETE`
et `save-with-details`, et expose `capabilities.create/update/delete = false`
dans `GET /api/v1/apj/metadata` (même pour l'administrateur). Le registre
refuse au démarrage une ressource `lectureSeule` qui déclare des champs
`ecriture = true`. Les référentiels, produits, clients, fournisseurs, états et
historiques sont dans ce cas :

```java
@ApjRessource(nom = "produits", lecture = ProduitLib.class, lectureSeule = true)
public class Produit extends ClassMAPTable {
    // champs tous en lecture seule
}
```

La classe `lecture` peut étendre le modèle et ajouter des champs de vue
(`@ApjChamp` sur les champs calculés ou libellés, lecture seule par défaut).
Les champs annotés du modèle sont hérités dans la classe de lecture.

```java
public class LogementLib extends Logement {
    @ApjChamp
    private String fokontanylib;

    @ApjChamp(tri = true, filtre = TypeFiltre.NOMBRE)
    private int nombrepersonnes;
    // ...
}
```

## Déclarer les champs : `@ApjChamp`

```java
@ApjChamp(
        ecriture = true,
        obligatoire = true,
        longueurMax = 255,
        tri = true,
        filtre = TypeFiltre.SELECT)
private String idfokontany;
```

| Attribut | Défaut | Effet |
|---|---|---|
| `lecture` | `true` | Le champ apparaît dans les réponses JSON. |
| `ecriture` | `false` | Le champ est accepté dans le JSON de création/modification. |
| `obligatoire` | `false` | Le champ doit être fourni et non vide à l'écriture. |
| `creationSeule` | `false` | Le champ n'est accepté qu'à la création ; en modification, sa présence est refusée et son absence est ignorée. |
| `longueurMax` | `0` | Longueur maximale d'une chaîne ; `0` = pas de limite. |
| `tri` | `false` | Le champ peut être utilisé dans `?sort=...`. |
| `filtre` | `TypeFiltre.AUCUN` | Type de filtre autorisé dans la query string. |
| `lookup` | `""` | Nom d'un `@ApjLookup` exposé ; le champ est alors un choix alimenté par `/api/v1/apj/lookups/{lookup}`. |
| `choix` | `""` | Nom d'un champ `public static String[]` de la classe modèle contenant les valeurs autorisées (par exemple `OPERATIONS` ou `NOMS_CHAMPS`). |

Le type technique (`string`, `number`, `date`, `boolean`, `geoPoints`) est
déduit automatiquement du type Java du champ (voir [`FRONTEND.md`](FRONTEND.md)).

Exemples de `lookup` et `choix` :

```java
@ApjChamp(
        ecriture = true,
        obligatoire = true,
        filtre = TypeFiltre.SELECT,
        lookup = "communes")
private String idcommune;

@ApjChamp(
        ecriture = true,
        obligatoire = true,
        filtre = TypeFiltre.SELECT,
        choix = "OPERATIONS")
private String operation;

public static final String[] OPERATIONS = {
    "NAISSANCE", "DECES", "MARIAGE", "DIVORCE", "RESIDENCE",
    "CERTIFICATION", "LEGALISATION", "DEMENAGEMENT", "CIN", "AUTRE"
};
```

- Le nom passé à `lookup` doit correspondre à un `@ApjLookup(nom = ...)`
  existant ; le registre vérifie ce lien au démarrage.
- Le champ désigné par `choix` doit être public, statique et de type
  `String[]` ; ses valeurs sont exposées dans `choices` des métadonnées.
  Les libellés lisibles et la traduction restent côté frontend.

Types de filtre disponibles :

| `TypeFiltre` | Usage typique | Type Java attendu |
|---|---|---|
| `TEXTE` | Recherche partielle (nom, libellé). | `String` |
| `SELECT` | Égalité stricte (identifiant, clé étrangère, état). | `String` |
| `NOMBRE` | Égalité numérique. | Type numérique (`int`, `long`, `double`, `BigDecimal`, etc.). |
| `DATE` | Égalité sur une date ISO `aaaa-mm-jj`. | `java.sql.Date` |
| `BOOLEEN` | Filtre `true` ou `false`. | `boolean` ou `Boolean` |
| `AUCUN` | Champ non filtrable. | — |

Un champ numérique **primitif** ne peut pas être `null` en Java, mais sa
sémantique d'écriture dépend de son type :

- `double` primitif (par exemple `longitude` et `latitude` de `Logement`) :
  un champ absent ou un `null` JSON est appliqué comme `0.0`, et les réponses
  exposent `0`.
- `int` primitif (par exemple les colonnes numériques nullables de
  `TypeActe`) : un champ **absent** est ignoré (la valeur par défaut ou la
  valeur chargée est conservée) ; un `null` **explicite** applique le
  sentinelle `0`. Le modèle expose alors `null` via un getter `Integer`
  (`0` → `null`) tout en conservant les valeurs négatives pour que la
  validation les rejette, et son SQL fixe d'insertion/mise à jour écrit
  `NULL` pour le sentinelle `0`.

Exemple d'immutabilité : `TYPE_ACTE.id` est déclaré avec
`ecriture = true, obligatoire = true, creationSeule = true`. En modification,
le fournir produit l'erreur `"Le champ id n'est pas modifiable."` ; l'omettre est
autorisé et ne déclenche pas le contrôle `obligatoire`.

### États des champs dans `RequeteJson`

`RequeteJson` mémorise pour chaque champ un état interne :

| État | Origine | Application au modèle |
|---|---|---|
| `VALEUR` | Champ présent avec une valeur JSON valide. | La valeur typée est écrite. |
| `ABSENT` | Champ omis du JSON. | `null` pour les champs non primitifs ; `int` primitif ignoré ; `double` primitif reçoit `0.0`. Un champ `obligatoire` absent produit une erreur. |
| `NULL_EXPLICITE` | Champ présent avec `null`. | `null` pour les champs non primitifs ; `int` primitif reçoit le sentinelle `0` ; `double` primitif reçoit `0.0`. Un champ `obligatoire` en `null` produit une erreur. |
| `IGNORE` | Champ `creationSeule` absent en modification. | Aucune écriture ; la valeur chargée est conservée et le champ n'est pas restauré à `null`. |

Tout champ inconnu ou non déclaré en écriture est refusé avec une erreur
`400`.

Après une écriture, l'API relit le modèle pour construire la réponse.
`RequeteJson.appliquerChampsNuls(...)` réapplique alors `null` aux seuls champs
**non primitifs** dont l'état est `ABSENT` ou `NULL_EXPLICITE` (jamais `VALEUR`
ni `IGNORE`), car le framework peut convertir certaines valeurs nulles en valeur
par défaut lors de la transformation SQL. Un champ primitif comme `double`
reste à `0` ; pour un `int` nullable, c'est le getter du modèle qui restitue
`null`.

À retenir :

- Pour un champ calculé uniquement lisible (libellé de vue), écrire simplement
  `@ApjChamp` : lecture autorisée, écriture refusée.
- Pour un champ modifiable par l'API, ajouter `ecriture = true`.
- Pour un champ technique qui ne doit jamais être écrit par le client (par
  exemple `etat` ou `iduser`), ne pas mettre `ecriture = true` et le déclarer
  éventuellement dans `champsLectureSupplementaires` s'il n'est pas annotable.
- Un champ `id` est généralement en lecture seule (`@ApjChamp`), généré par le
  modèle dans `construirePK(Connection)`. Un code métier stable fourni à la
  création (comme `TYPE_ACTE.id`) utilise `ecriture = true` et
  `creationSeule = true`.

## Déclarer un lookup : `@ApjLookup`

Un lookup sert à remplir une liste de choix ou un champ d'autocomplétion. Il
est exposé sous `GET /api/v1/apj/lookups/{nom}?q=...&limit=...`.

```java
@ApjLookup(nom = "communes", recherche = "nom", libelles = {"nom"}, valeur = "id")
public class Commune extends ClassMAPTable {
    // ...
}
```

| Attribut | Obligatoire | Défaut | Effet |
|---|---|---|---|
| `nom` | oui | — | Nom dans `/api/v1/apj/lookups/{nom}`. |
| `recherche` | oui | — | Champ sur lequel porte le paramètre `q`. |
| `libelles` | oui | — | Champs utilisés pour construire le libellé affiché. |
| `valeur` | non | `"id"` | Champ renvoyé comme valeur sélectionnée. |
| `contexte` | non | `{}` | Noms des paramètres de contexte acceptés par le lookup ; chacun doit correspondre à un champ du modèle. |
| `valeurs` | non | `{}` | Champs du modèle autorisés dans `values` des options JSON. |

Un lookup n'a pas besoin de `@ApjRessource`. On peut le placer sur une classe de
lecture pour chercher un champ calculé, comme `PersonneLib` avec
`recherche = "nomcomplet"` :

```java
@ApjLookup(nom = "personnes", recherche = "nomcomplet",
        libelles = {"nomcomplet", "prenom", "nom"}, valeur = "id")
public class PersonneLib extends Personne {
    // ...
}
```

Le libellé utilise le premier champ de `libelles` s'il est renseigné ; sinon il
assemble les champs suivants dans l'ordre.

Le contexte permet de filtrer des recherches dépendantes, et `valeurs` limite
les champs supplémentaires renvoyés avec chaque option. Le frontend peut
transmettre ces paramètres via `contextFields` et recopier les valeurs choisies
via `copyValues` ; ces données de présentation ne remplacent pas les validations
métier côté serveur.

Les références `@ApjChamp(lookup = "...")` sont contrôlées au démarrage : un
lookup inconnu fait échouer le chargement du registre avec un message explicite.

Exemples du projet :

```java
@ApjLookup(nom = "sexes", recherche = "libelle", libelles = {"libelle"}, valeur = "id")
public class Sexe extends ClassMAPTable { /* ... */ }

@ApjLookup(
        nom = "actes",
        recherche = "typeactelib",
        libelles = {"designation", "typeactelib", "communelib", "demandeurlib"},
        valeur = "id")
public class ActeLib extends Acte { /* ... */ }
```

## Déclarer une relation : `@ApjRelation`

Une relation ajoute une liste d'objets liés dans le JSON d'une fiche (par
exemple les occupants d'un logement).

```java
@ApjRelation(
        nom = "occupants",
        modele = ResidenceActuelleLib.class,
        champsLecture = {"idpersonne", "nom", "prenom", "personne"},
        liaison = "idlogement",
        apresWhere = " ORDER BY LOWER(nom), LOWER(prenom), idpersonne")
public class Logement extends ClassMAPTable {
    // ...
}
```

| Attribut | Obligatoire | Défaut | Effet |
|---|---|---|---|
| `nom` | oui | — | Propriété JSON ajoutée à la fiche. |
| `modele` | oui | — | Classe des lignes liées (souvent une classe `Lib`). |
| `champsLecture` | oui | — | Champs renvoyés pour chaque ligne liée. |
| `liaison` | oui | — | Champ du modèle lié qui contient l'identifiant du parent. |
| `apresWhere` | non | `""` | Suffixe SQL fixe (tri, condition) ajouté côté serveur. |

Résultat de `GET /api/v1/apj/logements/{id}` :

```json
{
  "id": "LOG001",
  "idfokontany": "FOK001",
  "nom": "Trano A",
  "occupants": [
    { "idpersonne": "PER001", "nom": "Rakoto", "prenom": "Jean", "personne": "Rakoto Jean" }
  ]
}
```

Deux précautions :

- `apresWhere` est une chaîne SQL de confiance écrite dans le code serveur ;
  elle ne doit jamais venir de l'utilisateur.
- Une seule `@ApjRelation` est lue par classe actuellement.

## Déclarer des actions : `@ApjAction`

Les actions sont des opérations métier explicites, appelées en `POST` :

```text
POST /api/v1/apj/{ressource}/{id}/actions/{nom}
```

```java
@ApjRessource(nom = "actes", lecture = ActeLib.class,
        champsLectureSupplementaires = {"etat", "iduser"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class Acte extends ClassMere {
    // ...
}
```

| Attribut | Effet |
|---|---|
| `nom` | Segment d'URL de l'action ; doit être unique pour la ressource. |
| `type` | Comportement APJ utilisé : `TypeAction.VALIDER`, `TypeAction.ANNULER` ou `TypeAction.ENREGISTRER`. |
| `publiee` | Défaut `true`. `false` retire l'action de `GET /api/v1/apj/metadata` (usage d'un écran dédié) ; l'endpoint explicite reste appelable. |

Une action non déclarée est refusée. Le type d'action s'appuie sur le cycle de
vie APJ (`ClassEtat`, `UserEJB`) et vérifie les droits de l'utilisateur connecté ;
on n'écrit pas de SQL métier dans le servlet. `@ApjActions` sert seulement à
regrouper plusieurs `@ApjAction` (l'annotation `@ApjAction` est répétable).

Pour `TypeAction.ANNULER`, un objet validé (`etat >= 11`) n'est annulable que si
le modèle redéfinit `annulerObject(String, Connection)` pour gérer lui-même les
conséquences métier (par exemple `MvtStock`, qui crée un mouvement inverse et
restaure le lot via `mvtsrc`). Un modèle qui hérite seulement de
`ClassEtat.annulerObject` ne peut annuler qu'un brouillon ; l'API renvoie une
erreur de validation sur `etat` sinon. Cette détection est automatique : il n'y
a pas d'annotation supplémentaire à poser sur l'action.

### Action avec corps JSON : `TypeAction.ENREGISTRER`

`TypeAction.ENREGISTRER` déclare une action d'enregistrement qui reçoit un corps
JSON et peut créer ou modifier plusieurs objets dans une même transaction. Le
modèle doit implémenter `api.action.ActionAvecCorps` (le registre refuse le
démarrage sinon) :

```java
@ApjAction(nom = "enregistrer", type = TypeAction.ENREGISTRER, publiee = false)
public class TypeActe extends ClassMAPTable implements ActionAvecCorps {
    @Override
    public JsonObject executerAction(String id, JsonObject corps, Connection c)
            throws Exception { /* validations + écritures + réponse */ }

    @Override
    public String idResultat(JsonObject reponse) { return getId(); }
}
```

L'endpoint accepte deux formes :

- `POST /api/v1/apj/{ressource}/actions/{nom}` : création ; le servlet instancie
  un modèle neuf, vérifie le droit `insert`, exécute `executerAction(null, corps,
  connection)`, valide la transaction puis répond `201` avec un en-tête
  `Location` vers `/api/v1/apj/{ressource}/{idResultat}` ;
- `POST /api/v1/apj/{ressource}/{id}/actions/{nom}` : modification ; le servlet
  charge l'existant, vérifie le droit `update`, passe le modèle chargé à
  `executerAction(id, corps, connection)` et répond `200`.

Le modèle reçoit l'utilisateur connecté (`setUserEJBBean`) et une connexion
unique : toute exception annule l'ensemble des écritures (rollback global). Le
modèle peut lever `ApiException.validation(errors)` ou des `ValidationException`
(que le modèle convertit en clés indexées) pour renvoyer `400` avec
`application/problem+json` et des erreurs par champ, par exemple
`parent.nom`, `champs[0].nomchamp` ou `necessaires[1].idtyperequis`. Les règles
métier restent dans les modèles ; `ApjServlet` se contente du routage, de la
transaction et des en-têtes.

Une action `ENREGISTRER` n'est jamais publiée dans `/metadata` avec le filtre
actuel : seules les actions `VALIDER` et `ANNULER` publiées y figurent. Les
surcharges frontend appellent ces actions explicites avec
`ApjResourceService.executerAction(resource, nom, corps, id)`. Exemple
d'agrégat : `TypeActe.executerAction` (`POST /api/v1/apj/types-actes/actions/enregistrer`
ou `.../types-actes/{id}/actions/enregistrer`) valide et enregistre le parent
`types-actes` ainsi que ses collections `champs` (`nomchamp`, `obligatoire`) et
`necessaires` (`idtyperequis`) ; en modification, les enfants existants sont
remplacés intégralement dans la même transaction.

## Maître-détail

Le maître-détail n'a pas d'annotation dédiée : il utilise les classes APJ
`ClassMere` / `ClassFille`.

- Le modèle parent étend `ClassMere` et déclare dans son constructeur :
  `setNomClasseFille("commune.ActePersonne")` et `setLiaisonFille("idacte")`.
- Le modèle enfant étend `ClassFille` et déclare :
  `setNomClasseMere("commune.Acte")` et `setLiaisonMere("idacte")`.
- L'enfant est déclaré comme ressource interne :
  `@ApjRessource(nom = "acte-personne", exposee = false)`.
- Ses champs sont annotés `@ApjChamp` ; ses champs modifiables utilisent
  `ecriture = true`, `obligatoire`, `longueurMax`, etc.

L'API expose alors :

- `GET /api/v1/apj/{parent}/{id}` → `{ "parent": {...}, "details": [...] }` ;
- `POST /api/v1/apj/{parent}/actions/save-with-details` pour créer ;
- `POST /api/v1/apj/{parent}/{id}/actions/save-with-details` pour modifier.

## Enrichissement et écriture géographiques `points`

`geojson` brut n'est pas exposé comme champ CRUD : toute tentative d'écriture
est refusée (erreur indexée `geojson`). En lecture, `GeoJsonService.ajouterPoints(...)`
enrichit les réponses de `Commune`, `Fokontany` et `Logement` (et de leurs
classes `_Lib` héritées) sur la liste, la fiche, la création, la modification,
les actions et `save-with-details` :

```json
{
  "id": "COM001",
  "nom": "Commune A",
  "points": [
    { "longitude": 47.5, "latitude": -18.9 }
  ]
}
```

- `Commune` et `Fokontany` lisent `GEOJSON` par requête fixe paramétrée sur la
  même connexion que l'opération en cours. Seuls les anneaux extérieurs des
  `Polygon` et `MultiPolygon` sont renvoyés ; les anneaux intérieurs sont
  ignorés. Un GeoJSON absent, vide ou invalide produit `points: []`.
- `Logement` construit toujours un point depuis `longitude` et `latitude`
  (y compris lorsque les deux valent `0`).
- Il n'existe pas d'endpoint `/api/v1/geo/*` ni de réponse `FeatureCollection`.
  Le client convertit chaque point en `[latitude, longitude]` pour Leaflet.

### Écriture sur Commune et Fokontany

`points` est accepté en écriture (`POST` et `PUT`) sur `communes` et
`fokontany` uniquement. Le servlet retire `points` du corps avant
`RequeteJson` (le champ n'est pas déclaré dans `@ApjChamp`), puis
`GeoJsonService.versGeoJson(...)` valide la liste et la canonicalise en
`Polygon` GeoJSON :

```json
{
  "points": [
    { "longitude": 47.1, "latitude": -19.1 },
    { "longitude": 47.2, "latitude": -19.1 },
    { "longitude": 47.2, "latitude": -19.2 },
    { "longitude": 47.1, "latitude": -19.1 }
  ]
}
```

- Chaque point est un objet `{ longitude, latitude }` avec deux nombres finis :
  longitude dans `[-180, 180]`, latitude dans `[-90, 90]`.
- L'anneau doit être fermé (dernier point identique au premier) et comporter au
  moins trois points distincts. Toute violation renvoie `400` avec
  `errors.points`.
- La géométrie canonique est écrite dans le CLOB `GEOJSON` par
  `GeoJsonService.ecrireGeometrie(...)` sur la **même connexion et transaction**
  que la création/modification.
- En modification, l'absence de `points` conserve la géométrie existante ;
  `"points": []` ou `"points": null` l'efface.
- Sur les autres ressources (y compris `Logement`), `points` reste un champ
  inconnu refusé par `RequeteJson` (erreur `400` indexée `points`).

## Route spécialisée du tableau de bord

Le tableau de bord est une route explicite reconnue avant la recherche d'une
ressource :

```text
GET /api/v1/apj/dashboard?du=2024-01-01&au=2024-12-31&ordre=DESC
```

- Authentification identique au reste de l'API ; toute méthode autre que `GET`
  renvoie `405` avec l'en-tête `Allow: GET`.
- Paramètres validés **avant** l'ouverture de la connexion :
  - `du` et `au` sont obligatoires, au format ISO `aaaa-mm-jj`, avec
    `du <= au` (sinon erreur sur `au`) ;
  - `ordre` est optionnel, normalisé en majuscules, limité à `ASC` ou `DESC`
    (défaut `DESC`) ;
  - tout paramètre inconnu ou répété est refusé.
- Les erreurs sont renvoyées en `application/problem+json` avec `400` et des
  messages indexés par champ (`du`, `au`, `ordre`, ou le nom du paramètre
  inconnu).
- La réponse est sérialisée manuellement à partir de
  `DashboardLib.charger(connection, du, au, ordre)` et contient `libelle`
  (non initialisé, donc `null`), `du`, `au` (dates ISO), `totalActes`,
  `totalMontant`, `montantMoyen`, `parJour` (`jour`, `nb`, `montant`),
  `parType` (`idtypeacte`, `libelle`, `nb`, `montant`) et `parCommune`
  (`idcommune`, `communelib`, `libelle`, `nb`, `montant`). Aucun endpoint de
  rapport séparé n'est prévu pour l'instant.

## Contrat technique et frontend

Les annotations décrites dans ce guide alimentent `GET /api/v1/apj/metadata`,
le contrat technique consommé par le frontend Angular : ressources, endpoints,
champs, types, contraintes, lookups, choix, relations, actions et capacités
effectives selon l'utilisateur. Le backend ne transmet aucun libellé, aucune
mise en page et aucun callback JavaScript : la présentation reste dans les
surcharges frontend `*.meta.ts`.

Le détail du contrat JSON, du fallback générique, des surcharges et des deux
flux de création complets (`Animal` sans surcharge avec entrée de menu, puis
`Facture` avec surcharge et lookup `idclient` vers `personnes`) est documenté
dans [`FRONTEND.md`](FRONTEND.md).

## Valider les données

Les annotations décrivent ce qui est exposé, mais les **règles métier restent
dans les modèles APJ** (`controler`, `controlerUpdate`, `controlerDelete`,
`createObject`, `updateObject`, etc.).

Pour signaler une erreur sur un champ précis, lever une `ValidationException`
avec le nom du champ :

```java
@Override
public void controler(Connection c) throws Exception {
    if (idfokontany == null || idfokontany.trim().isEmpty()) {
        throw new ValidationException(
                "Le fokontany est obligatoire.", "idfokontany");
    }
    if (longitude < -180 || longitude > 180) {
        throw new ValidationException(
                "La longitude doit être comprise entre -180 et 180.", "longitude");
    }
}
```

`longitude` est un `double` primitif : il vaut `0` par défaut et n'a donc pas
besoin d'un contrôle `!= null`. Un `null` JSON ou un champ absent est appliqué
comme `0.0` à l'écriture.

L'API renvoie alors une erreur `application/problem+json` avec
`errors: { "longitude": ["..."] }`. Les types simples (entier, date, longueur
maximale, champ obligatoire) sont aussi contrôlés génériquement à partir de
`@ApjChamp`.

Pour le maître-détail, les erreurs de ligne sont indexées sur l'ordre du
tableau envoyé : `lignesAjoutees[i].champ` ou `lignesModifiees[i].champ` pour
une validation métier, et `lignesAjoutees[i]`, `lignesModifiees[i]` ou
`lignesSupprimees[i]` pour une erreur structurelle (ligne non objet, ligne
étrangère au parent ou identifiant supprimé invalide).

## Ce qui est vérifié au démarrage

Le registre (`ApjRegistre`) construit les définitions au chargement de
l'application et échoue explicitement si une déclaration est incohérente :
ressource ou lookup dupliqué, nom vide, classe qui n'étend pas `ClassMAPTable`,
champ de lecture supplémentaire introuvable, `@ApjChamp(lookup = ...)` vers un
lookup inconnu, `@ApjChamp(choix = ...)` vers un champ absent, non statique ou
qui n'est pas un `String[]`, type Java non pris en charge, relation mal
déclarée, action sans nom, ressource `lectureSeule = true` exposant un champ
`ecriture = true`, ou classe fille non annotée `@ApjRessource`. En cas
d'erreur, consulter le journal Tomcat : le message indique la ressource ou la
classe en cause.

## Ajouter une nouvelle ressource : récapitulatif

1. Créer ou compléter le modèle dans `backend/src/main/java/commune/` en
   étendant `ClassMAPTable` (ou `ClassMere`/`ClassFille`).
2. Ajouter `@ApjRessource(nom = "...")` et, si nécessaire, une classe `XxxLib`
   pour les champs de lecture venant d'une vue. Pour une ressource sans écriture
   générique, ajouter `lectureSeule = true` (et aucun champ `ecriture = true`).
3. Annoter chaque champ accessible avec `@ApjChamp` et régler `ecriture`,
   `obligatoire`, `creationSeule`, `longueurMax`, `tri`, `filtre`, `lookup`,
   `choix`.
4. Ajouter `@ApjLookup` sur le modèle ou la classe `Lib` si la ressource doit
   alimenter une liste de choix.
5. Ajouter `@ApjRelation` pour les listes liées et `@ApjAction` pour les actions
   métier explicites.
6. Écrire les validations dans les méthodes APJ (`controler...`) avec
   `ValidationException(message, champ)`.
7. Recompiler et redéployer (`backend/build.sh`) ; vérifier le journal Tomcat
   au démarrage, puis tester `/api/v1/apj/{nom}` et
   `GET /api/v1/apj/metadata`.
8. Côté frontend, le CRUD brut fonctionne sans aucun fichier grâce aux routes
   génériques et aux métadonnées. Ajouter éventuellement une entrée dans
   `MENU_GROUPES` (`app-menu.ts`), une surcharge `*.meta.ts` enregistrée dans
   `APJ_RESOURCES` (`app.config.ts`), et un DTO TypeScript seulement si un
   typage est utile. Voir [`FRONTEND.md`](FRONTEND.md).
