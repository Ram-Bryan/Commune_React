# Décisions backend validées

Les 16 points ci-dessous sont les décisions retenues pour l'API REST Commune.
Elles s'appuient sur le schéma et les seeds SQL et les exemples APJ consultés.
Elles valident les règles à suivre et guident l'implémentation du backend Java.

## Routes et conventions

1. **Préfixe et ressources — validé.** Conserver `/api/v1` et les ressources
   REST au pluriel correspondant aux 12 tables métier. Implémenter les routes
   par tranche fonctionnelle, sans exposer automatiquement chaque table.
2. **Pagination — validé.** Utiliser `{ rows, page, pageSize, total }`, avec
   `page` à partir de 1 et les tailles autorisées `25`, `50`, `100` et `200`.
3. **Filtres — validé.** Reprendre les noms de colonnes en minuscules sans
   underscore. Recherche partielle et insensible à la casse pour les noms et
   libellés; égalité pour les identifiants, états et clés étrangères.
4. **Tri — validé.** Utiliser un ordre stable, défini par ressource. Ne pas
   accepter de nom de colonne fourni librement par le client; ajouter un tri
   paramétrable seulement si le besoin est établi et avec une liste blanche.
5. **Identifiants — validé.** Générer côté serveur les IDs séquencés avec les
   préfixes des entités (`COM`, `FOK`, `LOG`, `PER`, `ACT`, `APE`, `RES`, `MAR`,
   etc.). Employer `TAC` pour `TYPE_ACTE_CHAMP` et `TNE` pour
   `TYPE_ACTE_NECESSAIRE`, en accord avec les seeds et les modèles Java. Les
   séquences doivent éviter toute collision avec les IDs déjà seedés, notamment
   `COM001` à `COM005`.

## Champs et règles métier

6. **`TYPE_ACTE.id` — validé.** C'est un code métier stable (`NAISSANCE`,
   `CIN`, `AUTRE`, etc.), fourni à la création et immuable ensuite. C'est
   l'exception aux IDs séquencés.
7. **`ACTE.etat` et `iduser` — validé.** Ne pas les accepter en écriture
   générique. Le serveur fixe l'état initial à `1` et renseigne l'utilisateur
   de la session. Le visa est une action dédiée, autorisée selon les rôles; il
   ne se fait pas par un `PUT`.
8. **`PERSONNE.datedeces` — validé.** Champ en lecture seule dans le CRUD
   générique; seul l'effet métier d'un acte de décès visé peut le renseigner.
9. **`ACTE.montant` — validé.** À la création, copier le tarif du type. Le
   montant peut être modifié tant que l'acte est un brouillon; il est figé au
   visa. Une modification ultérieure du tarif du type ne change pas les actes
   déjà créés.
10. **Enums — validé.** Utiliser strictement les valeurs SQL pour
    `TYPE_ACTE.operation` et `TYPE_ACTE_CHAMP.nomchamp`; garder SQL, backend et
    frontend cohérents.
11. **GeoJSON — validé, contrat d'écriture inclus.** `geojson` brut reste
    exclu du CRUD standard et refusé en écriture. La lecture géographique est
    enrichie côté serveur par `GeoJsonService` sous la forme d'un champ `points`
    (`[{ longitude, latitude }]`) dans les réponses des communes, fokontany et
    logements, sans endpoint `/geo/*` ni `FeatureCollection`. Pour Commune et
    Fokontany, `GeoJsonService` lit le CLOB `GEOJSON` par requête fixe
    paramétrée et extrait les anneaux extérieurs des `Polygon`/`MultiPolygon` ;
    une géométrie absente ou invalide donne `points: []`. Pour Logement,
    `points` est construit depuis `longitude` et `latitude`.
    En écriture, `points` est accepté (`POST`/`PUT`) sur `communes` et
    `fokontany` uniquement : chaque coordonnée doit être numérique finie et
    bornée (`longitude ±180`, `latitude ±90`), l'anneau doit être fermé avec au
    moins trois points distincts, puis est canonicalisé en `Polygon` GeoJSON et
    écrit dans le CLOB sur la même transaction. En modification, l'absence de
    `points` conserve la géométrie, `[]` ou `null` l'efface ; `points` sur les
    autres ressources (dont Logement) et `geojson` brut sont refusés avec une
    erreur `400` indexée sur le champ concerné.

## Erreurs, suppression et sécurité

12. **Format d'erreur — validé.** Retourner `application/problem+json`, avec
    des erreurs de validation structurées par champ.
13. **Codes HTTP — validé.** Utiliser `400` pour une entrée invalide, `404`
    pour une ressource absente et `409` pour une contrainte référentielle, un
    doublon soumis à une contrainte ou un état métier incompatible. Ne pas
    considérer `COMMUNE.nom` comme unique : le schéma ne l'impose pas.
14. **Suppression — validé.** Supprimer physiquement un acte uniquement au
    brouillon, avec ses participants dans la même transaction. Un acte visé
    est immuable et non supprimable. Pour les autres ressources, refuser la
    suppression si elles sont encore référencées; ne pas interpréter `etat`
    comme une suppression logique générique.
15. **Authentification — validé.** Utiliser une session HTTP et le cookie
    `JSESSIONID`, comme le flux web APJ. Exiger une session pour les routes
    métier et vérifier les rôles côté serveur pour les écritures et actions.
    L'API REST doit relier explicitement sa session à l'identité APJ; le code
    EJB/JSP historique n'est pas à réutiliser aveuglément comme servlet REST.
16. **`ACTE_PERSONNE` — validé.** La création d'un acte reçoit ses personnes
    concernées et crée l'acte et ses liens dans une seule transaction. Une
    modification de l'ensemble des participants sur un brouillon est également
    atomique. Toute erreur annule toutes les écritures de l'opération.

## Frontière entre REST et APJ

Le contrat REST définit le transport; il ne remplace pas l'architecture APJ.
Les servlets REST doivent se limiter au routage HTTP, à la lecture JSON et à
la traduction des réponses/erreurs. Les invariants et effets métier restent
dans les modèles APJ; la façade APJ conserve les contrôles d'accès, l'utilisateur
courant et la gestion des transactions. Une opération mère/filles ou un visa
doit réutiliser les méthodes APJ et la même connexion, pas réimplémenter ces
règles en SQL dans le servlet.

Le CRUD générique, les opérations maître-détail et les actions passent par
`ApjRestService`, les modèles et `UserEJB`. Les ressources sont déclarées par
annotations (voir `docs/ANNOTATION.md`) ; aucune requête JDBC dédiée ne doit être
réintroduite pour une ressource.

## Appui des exemples APJ et statut

Les exemples `ClassMere` (notamment les réservations avec leurs lignes filles)
appuient la validation conjointe d'un objet et de ses enfants. Les modules qui
appliquent des effets au visa montrent que ceux-ci doivent partager la connexion
et la transaction de l'action. Le flux web APJ place le bean utilisateur dans
la session HTTP; `CreateObject` initialise `etat` et `iduser` et
`UserEJBBean` vérifie les droits et encadre les écritures par une transaction.

Ces pratiques éclairent les décisions. L'API REST APJ générique est implémentée
pour les ressources validées : communes, fokontany, logements, actes,
catalogues de référence (`sexes`, `types-actes`, `types-actes-champs`,
`types-actes-necessaires`), personnes, résidences et mariages. Les réponses
géographiques sont enrichies de `points` et acceptent `points` en écriture sur
`communes`/`fokontany`. Les lookups `sexes` et `actes` sont exposés, et
`Acte.idacteprecedent`/`idactecible` sont écrivables. Le tableau de bord est
exposé par `GET /api/v1/apj/dashboard` et les JSP/assets hérités ont été
retirés. Le contrat technique complet est exposé par
`GET /api/v1/apj/metadata` (authentifié, `GET` seul) avec capacités et actions
filtrées selon `ACTIONROLE` ; le frontend le charge une fois et le fusionne
avec ses surcharges de présentation. Les smoke-tests `backend/test-api.sh`
couvrent aussi l'écriture GeoJSON, les lookups et les métadonnées ; ils ont été
rejoués avec succès sur Tomcat/Oracle. Les éléments exclus (recettes et écrans
spéciaux, pont/URLs JSP, permissions par champ, actions en masse, export et
cache avancé) restent hors périmètre et sont récapitulés dans `backend/TODO.md`.
