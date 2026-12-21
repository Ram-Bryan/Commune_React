# Points à valider avec le backend Java

Liste courte des questions issues du contrat [`commune-v1.openapi.yaml`](commune-v1.openapi.yaml),
à trancher avec la personne qui maintient le backend. Le contrat est une
proposition côté frontend ; les noms de colonnes sont ceux de `sql/4-schema.sql`
et des classes `backend/src/main/java/commune/`.

## Routes et conventions

1. **Préfixe et ressources** : valider les 24 chemins `/api/v1/...` (12 ressources
   en `GET` liste, `POST`, `GET {id}`, `PUT {id}`, `DELETE {id}`), notamment les
   noms pluriels `types-actes`, `types-actes-champs`, `types-actes-necessaires`
   et `actes-personnes`.
2. **Pagination** : enveloppe `{ rows, page, pageSize, total }` avec les
   paramètres `page` (défaut 1) et `pageSize` (25/50/100/200). OK ?
3. **Filtres** : noms des paramètres de requête = noms de colonnes (`nom`,
   `idcommune`, `idfokontany`, `idpersonne`, `idtypeacte`, `etat`, `operation`…),
   recherche partielle sur les textes, égalité sur les ids. OK ?
4. **Tri** : par défaut par `id` (communes : `nom` puis `id`). Faut-il un
   paramètre `sort` dès maintenant ?
5. **Identifiants** : clés texte préfixées (`COM…`, `FOK…`, `LOG…`, `PER…`,
   `RES…`, `MAR…`, `ACT…`, `APE…`, `TCH…`, `TNE…`, `SEX…`) transmises telles
   quelles dans les URL. OK ?

## Champs et règles

6. **`TYPE_ACTE.ID`** : le schéma dit « code stable fourni à la création »
   (`NAISSANCE`, `CIN`…), mais `TypeActe.construirePK()` génère un préfixe
   `TYA`. Le contrat suit le schéma : `id` fourni par le client au `POST`,
   non modifiable au `PUT`. Lequel retient-on ?
7. **`ACTE.ETAT` et `IDUSER`** : gérés par le framework, non acceptés en
   écriture, exposés en lecture (`etat` numérique + `etatlib`). Confirmer que
   la création met `etat = 1` et `iduser` = utilisateur de session.
8. **`PERSONNE.DATEDECES`** : exclue de `PersonneWrite` (règle §5.1 : non
   modifiable à la main, écrite par l'effet d'un acte de décès). Confirmer que
   le backend refuse aussi cette colonne en écriture.
9. **`ACTE.MONTANT`** : accepté en écriture (défaut 0) ; le backend doit-il
   copier `TYPE_ACTE.PRIX` à la création s'il est omis, et figer le tarif ?
10. **`TYPE_ACTE_OPERATION` / `TYPE_ACTE_CHAMP.NOMCHAMP`** : les enums du
    contrat reprennent les `CHECK` du schéma. Toute nouvelle valeur doit être
    ajoutée aux deux endroits.
11. **`COMMUNE.GEOJSON` et `FOKONTANY.GEOJSON`** : exclus des ressources CRUD.
    Les endpoints `/geo/communes`, `/geo/fokontany`, `/geo/logements` seront
    définis dans une seconde passe.

## Erreurs, suppression, sécurité

12. **Format d'erreur** : `application/problem+json` avec
    `{ status, title, detail, errors }` (`errors` indexé par nom de colonne).
    Le backend peut-il produire ce format ?
13. **Codes HTTP** : `400` pour erreur de schéma/paramètre, `409` pour conflit
    d'intégrité (doublon, référence inexistante, suppression d'un enregistrement
    référencé). Le `409` sur `DELETE` est-il réalisable plutôt qu'une erreur
    Oracle brute ?
14. **Suppression** : le contrat expose un `DELETE` physique, refusé en `409`
    si l'enregistrement est référencé. Faut-il au contraire une suppression
    logique via `ETAT` pour `ACTE`/`ACTE_PERSONNE` ?
15. **Authentification** : session `JSESSIONID` du login APJ (`admin`/`test`)
    documentée en `cookieAuth`. Confirmer que l'API REST réutilise cette
    session, ou prévoir un autre mécanisme (token…). Préciser aussi le
    mécanisme CORS ou le proxy Angular côté développement.
16. **`ACTE_PERSONNE`** : le contrat expose la ressource séparément. Faut-il
    aussi un endpoint qui crée l'acte et ses lignes `acte_personne` dans la
    même transaction (mécanisme mère/fille APJ), comme le fera `apresMultiple` ?
