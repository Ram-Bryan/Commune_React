# Squelette APJ Java (jar-based) — quoi remplir

Ce guide accompagne `tools/new-java.sh`. Le script crée l'arborescence avec des **fichiers vides** : tu les remplis manuellement.

## Utilisation

```bash
./tools/new-java.sh mon-projet
```

Crée `./mon-projet/` (à la racine du dépôt) avec la structure APJ minimale.

---

## Principe

- `apj-core.jar` fournit le framework (`bean.*`, `affichage.*`, `utilitaire.*`, `historique.*`, `utilisateur.*`). **Ne recode pas** ces classes.
- Ton projet contient seulement : config, SQL, entités métier, couche `user`, JSP.
- Les noms de packages APJ sont fixes (`bean`, `utilitaire`, `historique`, `affichage`, `user`, `utilisateur`) : ne les renomme pas.

---

## Fichiers à remplir (par priorité)

### 1. Base / build (obligatoire)

| Fichier | Quoi mettre |
|---|---|
| `pom.xml` (ou build.xml) | Dépendances : `apj-core.jar`, driver Oracle/Postgres, `servlet-api`/`jsp-api` en `provided`. Packaging `war`. |
| `lib/.put-apj-core-jar-here` | (marqueur) Remplace par / dépose `apj-core.jar` dans `lib/` (et/ou `src/main/webapp/WEB-INF/lib/`). |
| `src/main/webapp/WEB-INF/web.xml` | `web-app` minimal, `welcome-file` = `index.jsp`, `session-timeout`. |
| `src/main/resources/apj.properties` | Config DB (nom exact requis par `PropertiesLoader`) : `apj.connection.driver`, `apj.connection.url`, `apj.connection.user`, `apj.connection.password` (ou `apj.datasource`). |
| `.gitignore` | `target/`, `*.class`, `*.war`, fichiers IDE, jars locaux si besoin. |

### 2. SQL (obligatoire, à exécuter en base)

| Fichier | Quoi mettre |
|---|---|
| `sql/00-apj-core.sql` | Tables techniques APJ : `UTILISATEUR`, `HISTORIQUE`, `ACTIONROLE`, `ROLES`, `MENUDYNAMIQUE`, `USERMENU` (voir `apj-core-ddl.sql` du framework). |
| `sql/01-apj-sequences.sql` | Séquences/fonctions APJ (`getSeqHistorique`, etc.). |
| `sql/02-metier.sql` | Tes tables métier + leurs séquences (`GETSEQ_CLIENT`, ...). |

> Sans `HISTORIQUE` et `UTILISATEUR`, l'insertion/login APJ échoue.

### 3. Couche user / session (obligatoire)

| Fichier | Quoi mettre |
|---|---|
| `src/main/java/user/UserEJB.java` | Interface du service (extends contrat APJ attendu par tes pages) : `getUser()`, `createObject`, `updateObject`, `deleteObject`, `validerObject`, `getData`, `testLogin`, ... |
| `src/main/java/user/UserEJBBean.java` | Implémentation : ouvre connexion (`UtilDB`), `setAutoCommit(false)`, appelle Create/Update/ValiderObject, `commit/rollback/close`. Stocke `MapUtilisateur` connecté. |
| `src/main/java/user/CreateObject.java` | `createObject(...)` : met `etat=1`/`iduser` si `ClassEtat`/`ClassUser`, puis `o.createObject(u, c)`. |
| `src/main/java/user/UpdateObject.java` | `updateObject(...)` : met `iduser`, puis `o.updateObject(u, c)`. |
| `src/main/java/user/ValiderObject.java` | `validerObject(...)` : recharge l'objet, contrôle état/droits, appelle `viser(...)` ou `updateEtat`. |

### 4. Pages noyau web (obligatoire)

| Fichier | Quoi mettre |
|---|---|
| `src/main/webapp/index.jsp` | Formulaire de login (POST vers `pages/testLogin.jsp`, champs `identifiant`, `passe`). |
| `src/main/webapp/pages/security-login.jsp` | Garde : si `session.getAttribute("u") == null` -> redirect `index.jsp` + `return`. |
| `src/main/webapp/pages/testLogin.jsp` | `new UserEJBBean()`, `testLogin(...)`, `session.setAttribute("u", u)`, `session.setAttribute("lien","module.jsp")`, redirect vers `module.jsp?but=...`. |
| `src/main/webapp/pages/module.jsp` | Dispatcher/layout : lit `but`, inclut `security-login.jsp`, inclut header/menu/footer, puis `<jsp:include page="<%=but%>"/>`. Met `lien` en session. |
| `src/main/webapp/pages/index.jsp` | Contenu d'accueil (inclus par `module.jsp` quand `but` vide). |
| `src/main/webapp/pages/deconnexion.jsp` | `session.invalidate()` + redirect login. |

### 5. Contrôleurs `apres*` (le coeur CRUD)

| Fichier | Obligatoire ? | Quoi mettre |
|---|---:|---|
| `src/main/webapp/pages/apresTarif.jsp` | **OUI** | Contrôleur générique mono-objet. Lit `acte/classe/bute/nomtable/id/rajoutLien`, `Class.forName(classe)`, bind via `PageInsert/Page`, dispatch `insert/update/delete/valider/annuler/annulerVisa/dupliquer/...`, redirect JS vers `lien?but=bute&id=...`. |
| `src/main/webapp/pages/apresMultiple.jsp` | **OUI** (recommandé) | Contrôleur générique multi-lignes. Bind via `PageInsertMultiple`, dispatch `insert/update/deleteMultiple/validerMultiple/insertMereLierFille/...`. |
| `src/main/webapp/pages/popup/apresPopup.jsp` | Optionnel | Retour popup (sélection d'une valeur vers champ parent). Seulement si tu utilises des popups. |
| `src/main/webapp/pages/modulePopup.jsp` | Optionnel | Layout popup. |
| `src/main/webapp/pages/moduleLeger.jsp` | Optionnel | Layout léger. |

> **Pas besoin d'autres `apres*` pour démarrer.** Les `apresLivraison`, `apresPayer`, `apresRapprochement`, etc. sont des contrôleurs **métier spécifiques** : on les ajoute uniquement pour un workflow qui ne rentre pas dans `apresTarif`/`apresMultiple`.

### 6. Layout / assets

| Fichier | Quoi mettre |
|---|---|
| `pages/elements/header.jsp` | Header HTML (logo, user, logout). |
| `pages/elements/menu.jsp` | Menu (statique au début, ou dynamique depuis `MENUDYNAMIQUE`). |
| `pages/elements/footer.jsp` | Footer. |
| `pages/elements/css.jsp` | Balises `<link>` CSS. |
| `pages/elements/js.jsp` | Balises `<script>` JS. |
| `assets/css/app.css` | Styles. |
| `assets/js/app.js` | JS applicatif. |
| `apjplugins/*.js` | Scripts APJ (copier depuis le framework si besoin) : `champdate.js`, `champcalcul.js`, `champautocomplete.js`, `addLine.js`, `moreAction.js`. |

### 7. Entités métier (tes classes)

Pour chaque table métier, créer une classe :

| Fichier | Quoi mettre |
|---|---|
| `src/main/java/metier/<module>/<Objet>.java` | Classe qui étend `ClassMAPTable` (simple) ou `ClassEtat` (avec etat/visa) ou `ClassMere`/`ClassFille` (maître-détail). |
| `sql/02-metier.sql` | Table + séquence correspondantes. |

Règles d'une entité APJ :
- `setNomTable("MA_TABLE")` dans le constructeur.
- Attributs = colonnes (même nom).
- `getTuppleID()` / `getAttributIDName()`.
- `construirePK(Connection c)` : `preparePk("PREFIX", "GETSEQ_MA_TABLE"); setId(makePK(c));`
- Getters/setters pour chaque colonne.

Exemples fournis par le squelette (à remplacer) :
- `metier/exemple/Exemple.java` -> objet simple ou mère.
- `metier/exemple/ExempleFille.java` -> fille.

### 8. Pages métier (1 écran = 3 JSP)

| Fichier | Quoi mettre |
|---|---|
| `pages/<module>/<obj>-saisie.jsp` | `new PageInsert(obj, request, u)`, `preparerDataFormu()`, `<form action="<%=pi.getLien()%>?but=apresTarif.jsp">`, hidden `acte/bute/classe/nomtable`, `getHtmlInsert()`. |
| `pages/<module>/<obj>-fiche.jsp` | `new PageConsulte(obj, request, u)`, affichage `getHtml()`. |
| `pages/<module>/<obj>-liste.jsp` | `new PageRecherche(...)`, critères + tableau + pagination. |

---

## Checklist de câblage (les oublis qui cassent tout)

- [ ] `apj.properties` est au classpath (finit dans `WEB-INF/classes/`).
- [ ] `apj-core.jar` + driver DB sont dans `WEB-INF/lib/` (ou gérés par Maven).
- [ ] `testLogin.jsp` fait `session.setAttribute("u", u)` et `session.setAttribute("lien", "module.jsp")`.
- [ ] `module.jsp` inclut `security-login.jsp` et route via `request.getParameter("but")`.
- [ ] Les formulaires postent vers `<%=lien%>?but=apresTarif.jsp`.
- [ ] Hidden fields présents : `acte`, `classe`, `bute`, `nomtable`.
- [ ] Nom attribut Java = nom colonne DB = nom du champ HTML.
- [ ] `construirePK()` utilise une séquence existante en base.
- [ ] Tables `HISTORIQUE` et `UTILISATEUR` créées (et séquence historique).

---

## Ordre conseillé pour remplir

1. `pom.xml` / `web.xml` / `apj.properties`
2. `sql/00` et `sql/01` puis créer un utilisateur en base
3. `UserEJB` + `UserEJBBean` + `CreateObject/UpdateObject/ValiderObject`
4. `index.jsp` + `testLogin.jsp` + `security-login.jsp` + `module.jsp` + `elements/*`
5. `apresTarif.jsp` (+ `apresMultiple.jsp`)
6. Une première entité simple (`Client`) + ses 3 JSP + sa table SQL
7. Puis seulement après : mère/fille, popup, menus dynamiques, `apres*` métier spécifiques

Bon remplissage.
