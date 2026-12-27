# Annotations APJ — guide pratique

L'API REST du backend est **générique** : elle lit les annotations des classes
du paquet `commune` au démarrage, puis expose uniquement ce qui est déclaré.
Le navigateur ne fournit jamais de nom de classe, de table, de colonne SQL ou
d'action libre : il demande une ressource, un champ ou une action déclarés par
annotation.

Les annotations sont dans `commune.api.annotation` :

| Annotation | Cible | Rôle |
|---|---|---|
| `@ApjRessource` | une classe | Expose la classe comme ressource REST (`/api/v1/apj/{nom}`). |
| `@ApjChamp` | un champ | Autorise la lecture, l'écriture, le tri ou le filtrage d'un champ. |
| `@ApjLookup` | une classe | Expose un lookup de recherche (`/api/v1/apj/lookups/{nom}`). |
| `@ApjRelation` | une classe | Ajoute une liste d'objets liés au JSON d'une fiche. |
| `@ApjAction` / `@ApjActions` | une classe | Déclare une action métier appelable en `POST`. |

Les énumérations utiles sont dans `commune.api.registre` :
`TypeFiltre` et `TypeAction`.

## Règle de base : rien n'est exposé par défaut

- Une classe sans `@ApjRessource` n'est pas une ressource REST. Elle peut
  toutefois porter un `@ApjLookup`.
- Un champ sans `@ApjChamp` est **complètement ignoré** : ni lu, ni écrit, ni
  filtrable, ni triable.
- Les noms de ressources, lookups, actions et champs sont ceux déclarés dans le
  code. Le client ne peut pas en inventer.
- Les classes exposées doivent être dans le paquet `commune` (pas dans un
  sous-paquet) et étendre `ClassMAPTable`.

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
| `champsLectureSupplementaires` | non | `{}` | Champs de lecture qui ne peuvent pas être annotés directement, par exemple `etat` ou `iduser` hérités du framework. |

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
| `longueurMax` | `0` | Longueur maximale d'une chaîne ; `0` = pas de limite. |
| `tri` | `false` | Le champ peut être utilisé dans `?sort=...`. |
| `filtre` | `TypeFiltre.AUCUN` | Type de filtre autorisé dans la query string. |

Types de filtre disponibles :

| `TypeFiltre` | Usage typique | Type Java attendu |
|---|---|---|
| `TEXTE` | Recherche partielle (nom, libellé). | `String` |
| `SELECT` | Égalité stricte (identifiant, clé étrangère, état). | `String` |
| `NOMBRE` | Égalité numérique. | Type numérique (`int`, `long`, `double`, `BigDecimal`, etc.). |
| `DATE` | Égalité sur une date ISO `aaaa-mm-jj`. | `java.sql.Date` |
| `BOOLEEN` | Filtre `true` ou `false`. | `boolean` ou `Boolean` |
| `AUCUN` | Champ non filtrable. | — |

Un champ numérique **primitif** comme `double` (par exemple `longitude` et
`latitude` de `Logement`) ne peut pas être `null` : sa valeur par défaut est
`0`. Un `null` JSON ou un champ absent à l'écriture est donc appliqué comme
`0.0`, et les réponses exposent `0`.

À retenir :

- Pour un champ calculé uniquement lisible (libellé de vue), écrire simplement
  `@ApjChamp` : lecture autorisée, écriture refusée.
- Pour un champ modifiable par l'API, ajouter `ecriture = true`.
- Pour un champ technique qui ne doit jamais être écrit par le client (par
  exemple `etat` ou `iduser`), ne pas mettre `ecriture = true` et le déclarer
  éventuellement dans `champsLectureSupplementaires` s'il n'est pas annotable.
- Un champ `id` est généralement en lecture seule (`@ApjChamp`), généré par le
  modèle dans `construirePK(Connection)`.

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
| `type` | Comportement APJ utilisé : `TypeAction.VALIDER` ou `TypeAction.ANNULER`. |

Une action non déclarée est refusée. Le type d'action s'appuie sur le cycle de
vie APJ (`ClassEtat`, `UserEJB`) et vérifie les droits de l'utilisateur connecté ;
on n'écrit pas de SQL métier dans le servlet. `@ApjActions` sert seulement à
regrouper plusieurs `@ApjAction` (l'annotation `@ApjAction` est répétable).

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
champ de lecture supplémentaire introuvable, relation mal déclarée, action sans
nom, ou classe fille non annotée `@ApjRessource`. En cas d'erreur, consulter le
journal Tomcat : le message indique la ressource ou la classe en cause.

## Ajouter une nouvelle ressource : récapitulatif

1. Créer ou compléter le modèle dans `backend/src/main/java/commune/` en
   étendant `ClassMAPTable` (ou `ClassMere`/`ClassFille`).
2. Ajouter `@ApjRessource(nom = "...")` et, si nécessaire, une classe `XxxLib`
   pour les champs de lecture venant d'une vue.
3. Annoter chaque champ accessible avec `@ApjChamp` et régler `ecriture`,
   `obligatoire`, `longueurMax`, `tri` et `filtre`.
4. Ajouter `@ApjLookup` sur le modèle ou la classe `Lib` si la ressource doit
   alimenter une liste de choix.
5. Ajouter `@ApjRelation` pour les listes liées et `@ApjAction` pour les actions
   métier explicites.
6. Écrire les validations dans les méthodes APJ (`controler...`) avec
   `ValidationException(message, champ)`.
7. Recompiler et redéployer (`backend/build.sh`) ; vérifier le journal Tomcat
   au démarrage, puis tester `/api/v1/apj/{nom}`.
