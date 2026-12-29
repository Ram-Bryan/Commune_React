# Cadrage — Façade REST Arbiochem pour l’interface Commune

**Lot :** 0 — Cadrage bloquant (P0)  
**Date :** 29 décembre 2026  
**Statut :** rédigé et à valider en synchro A + B ; vérification runtime Tomcat/Oracle encore bloquée  
**Rôles :** A = backend Arbiochem / façade REST · B = contrat APJ / frontend Commune / intégration

> Ce document est le livrable du gate P0. Il fige ce qui est déjà vérifié dans les sources et
> distingue explicitement ce qui reste à confirmer en environnement réel. Les décisions
> proposées sont marquées **Proposition** ; elles deviennent contractuelles après validation
> A + B.

---

## 1. Décision de faisabilité et architecture cible

**Conclusion : faisable sous conditions**, sans créer de backend métier dans Commune et sans
dupliquer les données en base Commune.

Architecture cible :

```
Navigateur (Angular Commune)
        │  same-origin
        ▼
Proxy inverse / proxy Angular
  ├── /api/v1/*            → Commune (existant)
  └── /api/arbiochem/v1/*  → Arbiochem (nouveau)
                                │
                                ▼
arbiochem-war (Tomcat 9 / Java 8)
  └── socle REST dédié (servlets, DTO, mappers, sécurité, transactions)
        └── appels directs aux classes métier de arbiochem-ejb.jar
              (Vente, VenteDetails, DmdAchat, FactureFournisseur, ...)
                    │
                    ▼
             Oracle Arbiochem
```

Contraintes structurantes :

- Le WAR contient bien `arbiochem-ejb.jar`, `apj-core.jar` et `apj-core2.jar` dans
  `WEB-INF/lib` : les classes métier sont donc chargées dans le même classloader web. Il n’y a
  pas de conteneur EJB dans Tomcat : ne pas utiliser d’EJB remote/JNDI `jboss-client`.
- La façade doit appeler les **méthodes métier existantes** et préserver leurs effets
  (stock, comptabilité, caisse, prévisions, ristournes, historiques).
- Ne pas reprendre les anti-patterns historiques :
  - `apresMultiple.jsp` / `apresTarif.jsp` instancient une classe Java à partir d’un paramètre
    HTTP (`Class.forName(classe)`) et appellent des méthodes génériques par réflexion ;
  - `AutoComplete` / `Deroulante` / `DeviseServlet` acceptent des noms de classes/tables et
    concatènent des critères SQL ;
  - les JSP attrapent les exceptions pour les afficher en `alert(...)`, sans code HTTP ni
    contrat d’erreur.
- La façade doit exposer **des routes, DTO et listes blanches explicites**. Aucun nom de
  classe, de table, de méthode ou fragment SQL ne doit venir de la requête HTTP.

**Recommandation d’intégration APJ :** la façade produit **directement le JSON attendu par le
moteur APJ React** (métadonnées, `PageResult`, lookups, actions, erreurs), sous le préfixe
Arbiochem, plutôt que d’ajouter un adaptateur HTTP séparé. Le frontend devra néanmoins isoler
le backend Arbiochem (namespace, métadonnées et caches séparés) ; voir §7 et §12.

---

## 2. État réel du Lot 0

### 2.1 Références vérifiées

| Élément | Valeur constatée |
|---|---|
| Dépôt Commune | `/home/ianjara/Dev/L3/S5/Programmation/Commune_React`, branche `refonte`, commit `ecf3c52` |
| Dépôt Arbiochem | `/home/ianjara/Dev/L3/S5/Programmation/Archibiochem`, branche `main`, commit `7e29d09` |
| Build | `JAVA_HOME=/usr/lib/jvm/java-8-openjdk-amd64 ant -f build-tomcat.xml war` → **BUILD SUCCESSFUL** (~17 s, 982 fichiers Java compilés) |
| Artefact | `build-file/dist/arbiochem.war`, ~250 Mo, 126 JAR dans `WEB-INF/lib` |
| Effet de bord du build | `arbiochem-war/web/dateBuild.txt` est modifié dans le dépôt (fichier suivi) |
| Runtime Tomcat | **non vérifié** : `/var/lib/tomcat9` absent, port 8080 local répond `503`, aucun processus Tomcat actif |
| Base Oracle | **non vérifiée** : aucun listener sur `1521`, aucun conteneur Docker actif |
| JDK 8 | présent : `/usr/lib/jvm/java-8-openjdk-amd64` |

### 2.2 Avancement des points du Lot 0

| Point | État | Commentaire |
|---|---|---|
| L0-A1 Dépôt/branche/Java 8/Tomcat 9/build | 🟨 partiel | build WAR vérifié ; démarrage Tomcat et connexion Oracle non vérifiés |
| L0-A2 Traçage vente | ✅ source | détaillé au §3 |
| L0-A3 Méthodes/transactions/permissions | ✅ source | matrice au §5 ; reste à valider par spike |
| L0-A4 Cycle de vie classes appelables depuis servlet | 🟨 partiel | inspection du WAR faite (§6) ; spike servlet non exécuté (pas de runtime) |
| L0-A5 Transactions et points de blocage | ✅ source | points bloquants listés au §5 et §12 |
| L0-A6 Environnements/comptes de test | 🟨 proposition | proposition au §11 ; comptes réels non créés |
| L0-B1 Attentes APJ | ✅ source | contrat exact au §7 |
| L0-B2 Traçage achat | ✅ source | détaillé au §4 ; quelques méthodes à confirmer par lecture/exécution |
| L0-B3 Lookups | ✅ source | choix proposés au §9 ; noms de vues à confirmer sur la base de test |
| L0-B4 Auth/session/mapping | ✅ proposition | options et recommandation au §8 |
| L0-B5 Audit frontend/CSRF/proxy | ✅ source | audit au §7.5 |
| L0-B6 Périmètre pilote vs facultatif | ✅ proposition | périmètre au §10 |
| Gate P0 | ⬜ en attente | document prêt ; validation A+B et environnement de test requis pour clore |

---

## 3. Traçage du flux vente (source)

Fichiers principaux : `arbiochem-ejb/src/java/vente/Vente.java`,
`vente/VenteDetails.java`, `vente/FactureCF.java`, `user/UserEJBBean.java`,
`user/CreateObject.java`, `user/ValiderObject.java`, framework `ClassEtat`/`ClassMere`,
et les JSP `pages/vente/*`.

| Étape | Écran / action | Classe et méthode | Connexion / transaction | Permissions | Effets métier |
|---|---|---|---|---|---|
| Saisie brouillon | `vente-arbiochem-saisie.jsp` (formulaire maître/détails) | `UserEJBBean.createObject` → `CreateObject.createObject` → `Vente.createObject(String u, Connection c)` | La connexion est fournie par `UserEJBBean` (ou ouverte par l’appelant). Pas de commit dans `Vente.createObject`. | `ActionRole.estAutorise(...,"insert", o)` dans `UserEJBBean.createObject` ; `rang >= 1` | Numéro facture via `NumeroFacture` ; contrôle doublons produits ; calcul remise/type client ; génération code-barres (`genererCodeBarreWithName`) ; création mère + lignes |
| Lignes de vente | Formulaire de saisie / `apresMultiple.jsp` | `VenteDetails.createObject(String u, Connection c)` ; `controler` ; `calculerRevient` | Même connexion que la mère en principe ; contrôle stock commenté | Hérite des contrôles `UserEJBBean` / `ActionRole` | Lignes `VENTE_DETAILS` ; calculs montants/TVA/remise ; `calculerRevient` décompose la recette lors de la validation |
| Modification brouillon | `vente-modif.jsp` / `apresTarif.jsp?acte=update` | `UserEJBBean.updateObject` → contrôle `ActionRole("update")` → `Vente.controlerUpdate` (+ mise à jour lignes) | Connexion propre à `UserEJBBean.updateObject` (ou fournie) | `ActionRole.estAutorise(...,"update", o)` | Mise à jour mère + lignes + historique ; libération/recréation des lignes selon JSP |
| Validation (« Viser ») | `vente-arbiochem-fiche.jsp` → `apresTarif.jsp?acte=valider` | `UserEJBBean.validerObject(ClassMAPTable)` → `ValiderObject.validerObject` → `ClassEtat.viser` → `Vente.validerObject(String u, Connection c)` (`@Override` de `ClassMere`) | **Piège** : `Vente.validerObject` fait `c.setAutoCommit(false)` avant de créer `c` si `c == null` (NPE) ; en `catch` fait `c.rollback()` même sur une connexion appelante ; ne fait pas de `commit` (sauf si l’appelant le fait) | `ActionRole.estAutorise(...,"validate", o)` dans `UserEJBBean.validerObject` ; ensuite `ClassEtat.viser` vérifie `RoleValidation` (hiérarchie de rôles) ou `getRoleValidation()` | Recalcule poids (`calorie`), coût de revient, met à jour les lignes avec historique ; `super.validerObject` valide les lignes et passe l’état à 11 ; `genererEcriture` (comptabilité) ; `genererStockEngage` crée un `MvtStock` ; `genererRistourne` (crée + valide la ristourne) ; `genererPrevision`/`genererPrevisionPrevu` ; **contrôle stock commenté** |
| Paiement (écran `apresPayer.jsp`) | `vente-arbiochem-fiche.jsp` → `apresPayer.jsp` | Boucle sur les ids : `Vente.payer(u.getTuppleID(), connection)` | `apresPayer.jsp` ouvre `new UtilDB().GetConn()` sans `setAutoCommit(false)` ni `commit()` explicite ; `Vente.payer` ne commit pas | Pas de contrôle `ActionRole` dans `Vente.payer` ; l’écran est affiché selon l’état/capacités | Vérifie `etat >= etatValider` ; passe l’état à `PAYE_LIVRE` ou `PAYE_NON_LIVRE` ; `genererEcritureEncaissement` (écriture comptable) ; **ne crée pas d’`Encaissement` ni de détails** |
| Paiement avec encaissement (variante `payerObject`) | Écran/API selon workflow | `Vente.payerObject(String u, Connection con)` → `super.payerObject(u, con)` (`UserEJBBean.payerObject(ClassMAPTable, Connection)`) | `UserEJBBean.payerObject` exige `u.getRang() >= 6`, appelle `ContollerPaiement`, puis **`c.commit()` interne** même sur connexion fournie ; `payerObject(o)` sans connexion ouvre/commit/ferme lui-même | `rang >= 6` ; contrôle métier `ContollerPaiement` | `ClassEtat.payerObject` change l’état ; crée `Encaissement` et ses `EncaissementDetails` ; effets caisse/compta |
| Livraison | `apresLivrer.jsp` / `vente-arbiochem-fiche.jsp` | `Vente.livrer(u, c)` ; `Vente.genererBonLivraison(u)` / `genererBonLivraison()` | `livrer` ne commit pas ; `genererBonLivraison` crée un BL (`As_BondeLivraisonClient`) et ses lignes | À vérifier dans l’écran/`ActionRole` ; `Vente.livrer` ne contrôle pas les droits | Vérifie `etat >= etatValider`, passe à `PAYE_LIVRE` / `LIVRE_NON_PAYE` ; génère le bon de livraison et ses détails ; `lierLivraisons` lie des BL |
| Annulation / avoir | `apres-annuler.jsp` | `Vente.annulerFacture(u, c, idVente)` → `Vente.genererAvoir2(u, c, idVente)` puis `avoirFC.validerObject(u, c)` | **Deux transactions** : dans `apres-annuler.jsp`, `annulerFacture` est appelée avec `c = null`. `genererAvoir2` ouvre sa propre connexion, commit et ferme. Il retourne `avoirFC`, puis `annulerFacture` appelle `avoirFC.validerObject(u, null)` qui ouvre une **nouvelle** connexion. De plus `genererAvoir2` fait `c.commit()` même si `c` est fournie. | Contrôle `ActionRole` sur `avoirFC.validerObject` ; pas de contrôle spécifique dans `annulerFacture`/`genererAvoir2` | `genererAvoir2` lit la vente + détails, crée `AvoirFC` et `AvoirFCFille` (quantités/prix transformés, type d’avoir), puis `AvoirFC.validerObject` ajuste le plan de paiement, valide, crée le BR ou désengage le stock selon `idtypeavoir`, génère l’écriture et le lettrage |
| Historique | Fiche vente / onglets | `updateToTableWithHisto`, `MapHistorique`, tables d’historique | Selon connexion de l’opération appelante | Lecture selon droits | Trace des modifications/validations/paiements ; la façade doit exposer un historique en lecture filtrée, pas un endpoint générique |
| Listes / consultation | `vente-arbiochem-liste.jsp`, `vente-arbiochem-fiche.jsp` | `CGenUtil.rechercher`, `PageRecherche`/`PageConsulte` | Lectures sur connexion ouverte par la JSP | Filtrage selon session/menu ; pas de contrôle centralisé par ressource | Lectures paginées/filtres construits dans les JSP ; **à ne pas transposer tel quel** (critères SQL concaténés) |

### 3.1 Défauts / pièges identifiés dans le code vente

1. `Vente.validerObject` : si `c == null`, `c.setAutoCommit(false)` provoque une
   `NullPointerException` avant `c = new UtilDB().GetConn()`.
2. `Vente.validerObject` : `catch` appelle `c.rollback()` même si la connexion appartient à
   l’appelant ; le `finally` ne ferme que si `estOuvert`, mais le rollback est inconditionnel.
3. Les contrôles de stock sont commentés dans `Vente.createObject`
   (`CheckEtatStockVenteDetailsALaCreation`) et `Vente.validerObject`
   (`CheckEtatStockVenteDetails`), ainsi que dans `VenteDetails.controler`
   (`CheckEtatStock`). Le workflow historique peut donc créer/valider une vente sans contrôle
   de stock actif.
4. `Vente.createObject` :
   - `if (vd.getIdDevise() != null || !vd.getIdDevise().trim().isEmpty())` → le `||` évalue
     `trim()` sur `null` si `idDevise` est nul (NPE) ; il faut normalement `&&` et `!isBlank` ;
   - `cl` est initialisé seulement dans `if (listeRemise != null)` puis utilisé plus loin dans
     `vd.setCatClient(cl.getIdTypeClient())` : NPE possible si `getRemise` renvoie `null` ou si
     `getClient(c)` ne retourne rien ;
   - le doublon produit n’est contrôlé que si `ignorerDoublonProduit` est faux ;
   - `genererCodeBarreWithName` est un effet de bord fichier à ne pas oublier dans le
     traitement d’erreur/rollback (le fichier n’est pas transactionnel).
5. `Vente.validerObject` fait `AdminGen.find(listeIng, col, val)[0]` sans vérifier que le
   tableau est non vide : une ligne avec un produit inexistant provoque une exception
   d’index, à transformer en erreur de validation propre côté façade.
6. `apresPayer.jsp` n’encadre pas le paiement dans une transaction explicite et n’appelle pas
   `ActionRole` : la façade doit imposer sa propre transaction et ses contrôles, et non
   recopier ce JSP.
7. `Vente.annulerFacture` n’est pas atomique (création de l’avoir et validation dans deux
   transactions distinctes) ; un échec de validation laisse un avoir créé non validé.
8. `UserEJBBean.payerObject` fait un `commit()` interne même sur une connexion fournie ; il
   faut soit l’isoler dans sa propre transaction, soit corriger le code legacy.

---

## 4. Traçage du flux achat (source)

Fichiers principaux : `faturefournisseur/DmdAchat.java`, `DmdAchatArbiochem.java`,
`As_BonDeCommande.java`, `As_BonDeLivraison.java`, `FactureFournisseur.java`,
`FactureFournisseurDetails.java`, `paiement/PaiementFF.java`, `paiement/LiaisonPaiement.java`,
`paiement/LiaisonPaiementAchat.java`, `avoir/AvoirAchat.java`, `avoir/AvoirAchatFille.java`,
et les JSP `pages/facturefournisseur/*`, `pages/bondecommande/*`, `pages/bondelivraison/*`.

| Étape | Écran / action | Classe et méthode | Connexion / transaction | Permissions | Effets métier |
|---|---|---|---|---|---|
| Demande d’achat brouillon | `dmdachat-arbiochem-saisie.jsp` | `DmdAchat` / `DmdAchatArbiochem` (`ClassMere`), `DmdAchatFille` via `UserEJBBean.createObject` | Connexion de l’appelant/`UserEJBBean` ; `DmdAchatArbiochem` à vérifier | `ActionRole.estAutorise(...,"insert", o)` | Création mère `DMDACHAT` + lignes `DmdAchatFille` ; `construirePK` |
| Validation demande d’achat | `dmdachat-arbiochem-fiche.jsp` → `apresTarif.jsp?acte=valider` | `ClassEtat.viser` → `DmdAchat.validerObject(MapUtilisateur u, Connection c)` (override) | Connexion `UserEJBBean.validerObject`/`ValiderObject` ; le code legacy peut ouvrir/fermer selon l’appel | `ActionRole` + `RoleValidation` ; `DmdAchat.getRoleValidation()` = `{"cheffab","dg","respachat"}` ; transitions d’état : `cheffab` → 3, `dg` → 4, `respachat` → 11 ; vérification du rôle précédent via `Utilitaire.getPreviousRole` + historique | Change l’état, insère `HistoriqueValidationDmdAchat` (table `HISTORIQUEVALIDATIONDMDACHAT`), `super.validerObject` |
| Fusion de demandes | `dmdachat-fusionner-liste.jsp` | `DmdAchat.fusionners(String[] ids, Connection c)` | **Bloquant** : si `c == null`, ouvre et met `autoCommit(false)` ; dans `finally`, fait **`c.commit()` et `c.close()` même si `c` a été fournie** ; `catch` fait `c.rollback()`. Une requête SQL du contrôle BC est exécutée sans connexion (`CGenUtil.rechercher(..., " and IDDMDACHAT ...")`), donc hors transaction/avec connexion par défaut. | Contrôle métier : fournisseur unique, pas de `As_BonDeCommande` d’état 11 déjà lié ; contrôle `ActionRole` selon l’appelant à auditer | Crée une demande fusionnée (`fusionner(ids, c)`), fusionne les lignes ; à ne pas appeler sur une connexion partagée sans correction |
| Bon de commande brouillon/modif | `bondecommande-arbiochem-saisie.jsp`, `bondecommande-arbiochem-fiche.jsp` | `As_BonDeCommande.createObject(String u, Connection c)` (override), `As_BonDeCommande_Fille` | Connexion appelante/`UserEJBBean` ; `createObject` custom | `ActionRole` via `UserEJBBean` | Numérotation/PK, mère + filles ; lien `iddmdachat` |
| Validation / annulation visa BC | `bondecommande-arbiochem-fiche.jsp` → `apresTarif.jsp?acte=valider` / `acte=annulerVisa` | `UserEJBBean.validerObject` → `ClassEtat.viser` ; `As_BonDeCommande.annulerVisa(String u, Connection c)` | Même schéma `UserEJBBean` ; `annulerVisa` à vérifier pour commit/rollback | `ActionRole` + `getRoleValidation` éventuel ; `annulerVisa` contrôle l’état | Passage à l’état visé (11) ; `annulerVisa` remet l’état/contrôle |
| Réception / bon de livraison fournisseur | `bondelivraison-arbiochem-saisie.jsp` (depuis BC ou FF) | `As_BonDeLivraison.createObject(String u, Connection c)` (override), `As_BonDeLivraison_Fille` ; `genereMvtStock(Connection c)` ; `genererMvtStockPersist(String refUser)` / `genererMvtStockPersist1` ; `controlerFournisseur` | `genereMvtStock` reçoit la connexion ; `genererMvtStockPersist` ouvre/ferme selon implémentation (à confirmer) | `ActionRole` via `UserEJBBean` ; `controlerFournisseur` vérifie l’unicité du fournisseur | Crée la réception + lignes ; génère le mouvement de stock d’entrée (`MvtStock` + `MvtStockFille`) ; met à jour les quantités livrées/BC |
| Facture fournisseur brouillon | `facturefournisseur-arbiochem-saisie.jsp` | `FactureFournisseur.createObject(String u, Connection c)` (override) | Connexion appelante/`UserEJBBean` ; `createObject` appelle `super.createObject` puis crée des liaisons ; **ne semble pas commit** | `ActionRole` via `UserEJBBean` | `construirePK` ; si `idObjet` commence par `BL`, récupère le BL et le rattache ; pour un BC, copie les `MvtCaisse` d’état 11 en `LiaisonPaiement` ; met à jour le BL ; gère frais accessoires |
| Validation facture fournisseur | `facturefournisseur-arbiochem-fiche.jsp` → `apresTarif.jsp?acte=valider` | `UserEJBBean.validerObject` → `ClassEtat.viser` → `FactureFournisseur.validerObject(String u, Connection c)` (override) | Connexion `UserEJBBean` ; `validerObject` legacy : `numeroNext`, `attacherBL`, `super.validerObject`, écritures, prévisions, prix, BC, FAR/FAE ; **pas de commit explicite dans l’override** (à confirmer) | `ActionRole("validate")` + `RoleValidation` éventuel | Numérotation finale (`setNumeroNext`), rattachement BL, validation mère + détails, écriture comptable (`genererEcriture`), prévision, mise à jour des prix ingrédients (`modifPuIngredientsNew`), mise à jour BC via BL (`updateBcFactureViaBL`), mise à jour FAR/FAE |
| Paiement / décaissement FF | `facturefournisseur-arbiochem-fiche.jsp` bouton « Décaisser » → `caisse/mvt/mvtCaisse-saisie-sortie-fc.jsp` ; `apres-facturefournisseur.jsp` (`liaison_payementff`) | `MvtCaisse` + `PaiementFF` / `LiaisonPaiement` / `LiaisonPaiementAchat` ; variantes `FactureFournisseur.reglerReleverDebit(u, c, ids)` et `creerValiderPayer(u, c)` | **Pièges** : `reglerReleverDebit` fait `c.commit()` inconditionnel (même si `c` fournie) et `rollback` seulement si `canClose` ; `creerValiderPayer` commit seulement si `canClose` ; les méthodes sans connexion ouvrent/commit/ferment | Contrôles via `UserEJBBean`/`ActionRole` selon l’appelant ; `ActionRole` à vérifier sur les boutons | Mouvement de caisse (`MvtCaisse`), création `PaiementFF`/liaisons, validation des écritures et rapprochement (`RapprochementDBMere`) ; mise à jour du reste à payer |
| Avoir achat | `facturefournisseur-arbiochem-fiche.jsp` → `avoirachat-arbiochem-saisie.jsp` (`apresMultiple.jsp`) | `FactureFournisseur.genererAvoirAchatMereFille(null)` puis `AvoirAchat` + `AvoirAchatFille` | `genererAvoirAchatMereFille` à auditer ; sauvegarde via `apresMultiple` (anti-pattern classe HTTP) | `ActionRole` via `UserEJBBean` | Crée l’avoir achat et ses lignes liées à la facture ; validation/avoirs et impact comptable à confirmer |
| Stock / comptabilité achat | Réception + validation FF | `As_BonDeLivraison.genereMvtStock` / `genererMvtStockPersist` ; `FactureFournisseur.genererEcriture`, `genererSousEcriture`, `genererEcritureDecaissement` | À encadrer par la transaction façade ; certaines méthodes legacy ouvrent/ferment | `ActionRole` | Entrées en stock, écritures fournisseurs, décaissements, lettrage/rapprochement |

### 4.1 Points à confirmer pour l’achat

- `As_BonDeCommande.annulerVisa`, `As_BonDeLivraison.genererMvtStockPersist`, `AvoirAchat`
  et `FactureFournisseur.genererAvoirAchatMereFille` n’ont pas encore été audités ligne à
  ligne pour leurs commits/fermetures internes.
- `DmdAchat.validerObject` dépend de la table `RoleValidation` / de la configuration des
  rôles en base ; sans cette configuration, le comportement de `viser` n’est pas garanti.
- La chaîne BC → BL → FF peut être déclenchée depuis plusieurs écrans (`bondecommande-arbiochem-fiche.jsp`
  propose « Réceptionner » et « Insertion Facture Fournisseur »). La façade devra exposer des
  actions explicites et ne pas laisser le client choisir une classe ou un écran.
- L’achat reste **hors pilote initial** (tranche suivante, après recette vente) ; le traçage
  sert à sécuriser l’architecture et à éviter des choix de façade incompatibles.

---

## 5. Synthèse transverse : transactions, connexions, permissions

### 5.1 Connexion base

- `UtilDB.GetConn()` lit `apj.properties` sur le classpath :
  `apj.connection.url`, `apj.connection.user`, `apj.connection.password`,
  `apj.connection.driver`, ou `apj.datasource` (JNDI `java:/<datasource>`).
- En cas d’échec, `GetConn()` imprime seulement l’erreur et retourne `null` : la façade doit
  vérifier la connexion et répondre explicitement (503 + corrélation), jamais laisser une NPE
  devenir une erreur 500 opaque.
- `UtilDB.GetConnFinance()` contient une autre URL/identifiant en dur : hors périmètre, à ne
  pas exposer et à signaler comme dette de sécurité.
- `apj.properties` est bien présent dans le WAR (`WEB-INF/classes/apj.properties`) avec des
  identifiants en clair ; `apj.debug=true`. À externaliser (JNDI/DataSource ou variables
  d’environnement) avant tout déploiement exposé.

### 5.2 Comportement des méthodes legacy vis-à-vis des transactions

| Classe / méthode | Ouvre/ferme sa connexion ? | Commit/rollback interne | Décision façade |
|---|---|---|---|
| `UserEJBBean.testLogin` (sans `Connection`) | Oui : ouvre, `autoCommit(false)`, ferme en `finally` | Rollback sur exception ; pas de commit visible en succès (les lectures/histo sont dans la même connexion) | Isoler le login dans un appel dédié ; ne pas le mêler à une transaction métier |
| `UserEJBBean.createObject/updateObject` (sans `Connection`) | Oui | Ouvre/commit/ferme selon la surcharge | Utiliser les surcharges avec `Connection` quand elles existent et respectent la transaction |
| `UserEJBBean.validerObject(ClassMAPTable, Connection)` | Non (connexion fournie) | `rollback()` dans `catch` | Appelant fournit la connexion, gère le commit ; risque de rollback partagé à documenter |
| `UserEJBBean.payerObject(ClassMAPTable, Connection)` | Non, mais **commit interne** | `c.commit()` dans le bloc `try` | Ne pas enchaîner avec d’autres opérations sur la même transaction ; corriger ou isoler |
| `Vente.createObject` | Non | Non | Compatible avec une transaction appelante, après validation/DTO et correction des NPE |
| `Vente.validerObject` | Oui seulement si `c == null` (mais bug NPE avant) | `rollback()` dans `catch` (même connexion appelante) | **Toujours fournir `c` non nulle** ; corriger le rollback conditionnel ; commit géré par la façade |
| `Vente.payer` | Non | Non | Transaction appelante ; ajouter contrôles d’autorisation/état côté façade |
| `Vente.payerObject` | Non (si `c` fournie) | `super.payerObject` commit interne | Isoler ou corriger avant usage composite |
| `Vente.annulerFacture` / `genererAvoir2` | Oui si `c == null` | `genererAvoir2` fait `c.commit()` même si fournie ; validation avoir dans une autre transaction via `annulerFacture(..., null)` | Corriger pour une transaction unique ou exposer une opération composite dédiée qui ouvre/valide/commit une seule fois |
| `DmdAchat.fusionners` | Oui si `c == null` | **`commit()` + `close()` inconditionnels en `finally`** | Ne pas appeler avec une connexion partagée ; corriger le legacy ou isoler en transaction propre |
| `FactureFournisseur.reglerReleverDebit` | Oui si `c == null` | **`commit()` inconditionnel** | Ne pas appeler sur transaction partagée sans correction |
| `FactureFournisseur.creerValiderPayer` | Oui si `c == null` | Commit seulement si `canClose` | Utilisable avec connexion appelante, à tester |
| `AvoirFC.validerObject` | Oui si `c == null` | Commit si `estOuvert`, rollback sinon (même connexion appelante) | Fournir `c` et gérer le commit appelant après correction du rollback |
| `UserEJBBean.payerObject(o)` / `validerObject(o)` | Oui | Ouvre/commit/rollback/ferme | Préférer les surcharges avec `Connection` dans la façade |

### 5.3 Proposition de stratégie transactionnelle

1. **Une requête d’écriture = une transaction** ouverte par la façade :
   `Connection c = ...; c.setAutoCommit(false);` puis `try { ...; c.commit(); } catch { c.rollback(); throw; } finally { c.close(); }`.
2. **Interdire tout commit/close interne** sur cette connexion. Deux voies :
   - **Voie recommandée** : corriger de façon minimale et testée les méthodes legacy
     fautives pour qu’elles ne commit/close que si elles ont ouvert la connexion
     (`DmdAchat.fusionners`, `Vente.genererAvoir2`, `Vente.annulerFacture`,
     `FactureFournisseur.reglerReleverDebit`, `UserEJBBean.payerObject`, rollback
     inconditionnel de `Vente.validerObject`/`AvoirFC.validerObject`) et corriger les NPE de
     `Vente.createObject`/`Vente.validerObject`.
   - **Voie de repli sans modifier le legacy** : isoler chaque méthode fautive dans sa propre
     transaction et **ne jamais** l’enchaîner avec d’autres écritures ; documenter la perte
     d’atomicité. Cette voie est acceptable pour le pilote uniquement si le workflow le
     permet, mais elle contredit le critère « aucun scénario partiel ».
3. Pour les opérations composites (vente + lignes + validation + stock + comptabilité),
   fournir une **opération façade dédiée** qui orchestre les appels sur une seule connexion,
   avec rollback total en cas d’échec. Ne pas laisser le frontend appeler une suite
   d’endpoints indépendants pour une même transaction.
4. Pour l’annulation, construire une opération unique : créer l’avoir, ses lignes, le valider
   (stock/lettrage/écriture) et commiter une seule fois.
5. Verrouillage/idempotence : prévoir un contrôle de conflit d’état (version/état attendu)
   et une clé d’idempotence sur validation/paiement/annulation pour gérer la double
   soumission ; les séquences `NumeroFacture` et les numéros de pièce doivent être protégés
   contre les accès concurrents.

### 5.4 Permissions et rôles

- `ActionRole.estAutorise(listeRole, user, action, objet)` :
  - retourne `true` si `actionRoles` est `null`/vide ou si `rang >= rangDG` ;
  - vérifie `groupeTable`, `nomTableObjet`, `roleminimum`, `action` et la direction ;
  - `testRestriction` lève `UnsupportedOperationException` : ne pas l’utiliser.
- `UserEJBBean.createObject/updateObject/validerObject` contrôlent respectivement
  `"insert"`, `"update"`, `"validate"`.
- `ValiderObject.validerObject` appelle aussi `ActionRole.estAutorise("valider", o)` qui est
  une surcharge statique retournant toujours `true` : **ne pas considérer cette ligne comme
  une autorisation réelle**. L’autorisation réelle doit être vérifiée côté façade et dans
  `UserEJBBean`.
- La validation hiérarchique (`ClassEtat.viser`) utilise `RoleValidation` (table/configuration)
  et/ou `getRoleValidation()` ; elle consulte aussi l’historique des validations
  (`MapHistorique`). Exemple achat : `DmdAchat` attend `cheffab` → `dg` → `respachat`.
- La façade doit vérifier les permissions **serveur** pour chaque endpoint/action
  (lecture, création, modification, validation, paiement, annulation) avec l’utilisateur
  Arbiochem authentifié, indépendamment des boutons APJ.

---

## 6. Cycle de vie des classes dans le WAR et choix techniques

Constats sur `build-file/dist/arbiochem.war` :

- `WEB-INF/lib/arbiochem-ejb.jar` contient les classes métier ; `apj-core.jar`,
  `apj-core2.jar` également présents. Les classes ne sont pas dans `WEB-INF/classes` mais
  dans les JARs de `WEB-INF/lib` : une servlet du WAR peut les charger directement
  (`new UserEJBBean()`, `new Vente()`, etc.) sans conteneur EJB.
- 126 JAR sont embarqués (dont `jboss-client.jar`, `javax.ejb.jar`, `jboss-remote-naming`,
  `postgresql`, etc.) : beaucoup sont probablement inutiles au runtime Tomcat et peuvent
  créer des conflits ou alourdir le démarrage.
- **`servlet-api.jar` est embarqué dans le WAR** (`WEB-INF/lib/servlet-api.jar`) alors que
  Tomcat fournit déjà l’API Servlet : à vérifier/retirer du packaging pour éviter un conflit
  de classloader.
- JSON : `gson-2.4.jar`, Jackson `2.6.0` (`databind/core/annotations`) et `java-json`,
  `json-simple`, `javax.json-1.0` sont présents. Choisir **une** bibliothèque (Gson ou
  Jackson), la déclarer explicitement et ne pas sérialiser les beans legacy directement.
- `javax.ws.rs.jar` est présent mais **aucun runtime JAX-RS** (Jersey/RESTEasy) n’est
  embarqué. Deux options :
  1. **Recommandé pour le socle minimal** : servlets `HttpServlet` + routing manuel/annotations
     maison + un seul mapper JSON, enregistrés dans `web.xml` ou par annotations ;
  2. ajouter explicitement un runtime JAX-RS si l’équipe veut des annotations complètes, avec
     audit des dépendances.
  Ne pas compter sur une couche JAX-RS déjà présente.
- `web.xml` enregistre les servlets historiques (`Deroulante`, `AutoComplete`,
  `ServletDownload`, `UploadFile`, etc.) et `EncodingFilter`. Les nouvelles routes doivent
  être isolées sous `/api/arbiochem/v1/*` (ou un préfixe dédié) pour éviter toute collision.
- **Pas de conteneur EJB** : ne pas utiliser `@EJB`, `InitialContext.lookup` JBoss ou les
  interfaces remote. `UserEJBBean` est instanciable directement ; vérifier ses champs
  dépendants (`uVue`, `actionRoles`, `magasin`, `listeCaisse`, `maSociete`, `listeConfig`,
  `cnapsUser`, direction…) après `testLogin`.
- **Session / multi-thread** : `UserEJBBean` est stocké dans `HttpSession` par le legacy.
  La façade peut conserver un `UserEJBBean` par session (sans `Connection` persistante),
  mais doit éviter les accès concurrents sur une même session et ne jamais partager un
  `UserEJBBean` entre utilisateurs. Le login legacy déclenche des effets (historique,
  `ChatBot.triggerSessionEndpoint`, chargement de configurations/caisses) : la façade de
  login doit isoler ces effets ou les borner.
- `testLogin.jsp` met `session.setMaxInactiveInterval(216000)` (60 h) : durée à réduire et
  rendre configurable pour une API exposée.

---

## 7. Contrat APJ attendu par le frontend Commune

Source : `frontend/src/app/core/apj/models/apj.models.ts`,
`services/apj-meta.service.ts`, `apj-resource.service.ts`, `apj-lookup.service.ts`,
`apj-action.service.ts`, `core/affichage/affichage.models.ts`, `core/api/api-error.ts`,
`core/api/api.models.ts`.

### 7.1 Configuration actuelle

- `frontend/src/app/core/api/api.config.ts` : `API_BASE_URL = '/api/v1'` (constante unique).
- `frontend/proxy.conf.json` :
  ```json
  {
    "/api": {
      "target": "http://localhost:8080",
      "secure": false,
      "changeOrigin": true,
      "cookiePathRewrite": "/",
      "pathRewrite": { "^/api": "/commune/api" }
    }
  }
  ```
  Toute URL `/api/...` est actuellement réécrite vers `/commune/api/...`.

### 7.2 Métadonnées

- Endpoint : `GET ${API_BASE_URL}/apj/metadata` (actuellement `/api/v1/apj/metadata`).
- Réponse strictement validée par `validerMetadata` : objet avec **`resources`** (objet) et
  **`lookups`** (objet). Toute structure absente ou invalide fait échouer le chargement APJ.
- `resources` : chaque clé est un nom de ressource ; valeur `ResourceBackendDto` :

  | Champ | Type | Règle frontend |
  |---|---|---|
  | `name` | string | requis, non vide |
  | `endpoint` | string | requis ; utilisé pour construire les URLs (voir §7.3) |
  | `exposed` | boolean | requis |
  | `capabilities` | objet `{list, read, create, update, delete}` | les 5 booléens requis |
  | `fields` | tableau de `ChampBackendDto` | requis |
  | `actions` | tableau `{name: string, type: string}` | requis (peut être vide) |
  | `masterDetail` | `null` ou `{detailResource: string, parentLinkField: string}` | requis |
  | `relations` | tableau `{name: string, fields: string[], linkField: string}` | requis (peut être vide) |

- `ChampBackendDto` :

  | Champ | Type / valeurs | Remarque |
  |---|---|---|
  | `name` | string | requis |
  | `type` | `string` \| `number` \| `date` \| `boolean` \| `geoPoints` | toute autre valeur rejetée |
  | `readable`, `writable`, `required`, `creationOnly` | booleans | requis |
  | `maxLength` | nombre | requis |
  | `sortable` | boolean | requis |
  | `filter` | `none` \| `text` \| `select` \| `number` \| `date` \| `booleen` | toute autre valeur rejetée |
  | `virtual` | boolean | requis |
  | `lookup` | string ou `null` | référence une clé de `lookups` ou nom de ressource selon usage frontend |
  | `choices` | tableau de string/number ou `null` | requis |

- `lookups` : chaque clé → `{name: string, valueField: string, labelField: string, searchFields: string[]}`.
  `searchFields` doit être un tableau de chaînes non vide côté `ApjLookupService`.
- Les surcharges frontend (`ResourceSurcharge`, `APJ_RESOURCE_REGISTRY`) ajoutent libellés,
  pages, colonnes, champs et options ; elles ne remplacent pas le contrat backend.

### 7.3 API de ressources

Construite par `ApjResourceService` à partir de `resource.endpoint` :

- Si `endpoint` est absolu (`http(s)://...`) ou commence par `API_BASE_URL` (ex.
  `/api/v1/...`), il est utilisé tel quel ; sinon préfixé par `${API_BASE_URL}/`.
- `GET {endpoint}?page=&pageSize=&sort=&order=&<critère>=...` → `PageResult<T>` :
  ```json
  { "rows": [ ... ], "total": 123, "page": 1, "pageSize": 25 }
  ```
  Le service lit `rows` et `total` ; le modèle `PageResult` attend aussi `page` et `pageSize`.
- `GET {endpoint}/{id}` → objet ressource.
- `POST {endpoint}` → création ; `PUT {endpoint}/{id}` → modification ;
  `DELETE {endpoint}/{id}` → suppression (seulement si capacité déclarée).
- Le service envoie les critères non vides en paramètres de requête (string/number/boolean) ;
  tri `sort` + `order=asc|desc` ; pagination `page >= 1`, `pageSize >= 1`. La façade doit
  borner `pageSize`, valider `sort`/`order` et n’accepter que les filtres déclarés.

### 7.4 Maître/détail, actions, lookups, erreurs

- **Maître/détail** (`ApjResourceService`) :
  - lecture : `obtenirMaitreDetail` → `GET {endpoint}/{id}` ; réponse
    `ReponseMaitreDetail { parent: objet, details: objet[] }` ;
  - sauvegarde : `POST {collection}/actions/save-with-details` (création, `id = null`) ou
    `POST {endpoint}/{id}/actions/save-with-details` (modification) ;
  - payload : `{ parent: objet, lignesAjoutees: LigneDetail[], lignesModifiees: LigneDetail[], lignesSupprimees: string[] }` ;
  - réponse : `ReponseMaitreDetail`.
- **Actions** (`ApjMetaService` + `ApjActionService`) :
  - une action déclarée `{name, type}` est exposée par le frontend à
    `{endpoint}/{id}/actions/{encodeURIComponent(name)}` (surcharge possible d’endpoint/méthode ;
    `ApjActionService` refuse les URLs absolues et n’accepte que `{id}` comme paramètre) ;
  - méthode par défaut `POST` ;
  - les noms/types d’actions doivent être explicitement déclarés dans les métadonnées et
    l’exécution doit être autorisée côté serveur.
- **Lookups** (`ApjLookupService`) :
  - URL : `GET ${API_BASE_URL}/apj/lookups/{lookup.name}?q=<terme>&limit=<n>` ;
  - réponse impérative : `{ "items": [ { "value": "...", "label": "..." }, ... ] }` ;
  - `minChars` défaut 2, `limit` défaut 20 (max 100), debounce 250 ms, `q` est le terme ;
  - `searchFields`, `valueField`, `labelField` proviennent des métadonnées ; la façade doit
    rechercher uniquement dans les champs autorisés et renvoyer des libellés d’autocomplétion
    utiles.
- **Erreurs** (`ApiProblem`, `toApiProblem`) :
  ```json
  {
    "status": 400,
    "title": "Requête invalide",
    "detail": "Message sûr pour l’utilisateur",
    "errors": { "champ": ["message"], "lignes[0].quantite": ["..."] }
  }
  ```
  `status` et `title` sont lus par le frontend ; `errors` est un objet `champ → string[]` ;
  les clés commençant par `lignes[...]` seront affichées telles quelles. Ce n’est **pas** le
  format RFC 7807 complet (`type`/`instance`) : ne pas se contenter d’un `type`. Prévoir
  `Content-Type: application/problem+json`, des codes 400/401/403/404/409/422/503 cohérents,
  aucun message SQL/stacktrace et un identifiant de corrélation dans `detail` ou un en-tête
  dédié.

### 7.5 Audit auth, session, CSRF et caches frontend

- **Login Commune** (`AuthService`) :
  - `POST ${API_BASE_URL}/auth/login` avec `{identifiant, motdepasse}` ;
  - réponse `AuthUser` :
    `{id?, loginuser, nomuser?, idrole?, rang?, superutilisateur, roles, csrfToken}` ;
  - `csrfToken` est obligatoire : s’il manque, `AuthService` vide la session côté front et
    l’intercepteur renvoie une erreur 500 « backend incompatible » ;
  - `GET ${API_BASE_URL}/auth/me`, `POST ${API_BASE_URL}/auth/logout` ;
  - après login/logout/changement d’identité : `ApjMetaService.reinitialiser()` et
    `ApjLookupService.viderCache()`.
- **CSRF** (`csrf.interceptor.ts`) : intercepteur global ; pour `POST`, `PUT`, `PATCH`,
  `DELETE` sauf `/auth/login`, envoie `X-CSRF-Token` avec le jeton de `AuthService`.
  **Problème multi-backend :** l’intercepteur enverra le jeton Commune à Arbiochem et
  inversement ; il faut isoler les jetons par backend (ou un mécanisme SSO/CSRF unifié) et ne
  pas réutiliser aveuglément le jeton Commune.
- **Caches** :
  - `ApjMetaService` est un service `root` avec un cache unique `_ressources`/`_lookups` et
    une seule URL `${API_BASE_URL}/apj/metadata` ; il ne peut pas charger deux backends sans
    adaptation ;
  - `ApjLookupService` construit ses URLs avec `API_BASE_URL` en dur et une clé de cache qui
    ne contient pas le backend/namespace ; il faut l’adapter ;
  - `ApjResourceService` utilise `API_BASE_URL` et un adaptateur d’endpoint unique ;
  - `ApjActionService` utilise `API_BASE_URL` pour préfixer les endpoints.
- **Proxy** : pour Arbiochem, ajouter une route **avant** la règle générale `/api` (ex.
  `/api/arbiochem/v1` → `http://localhost:8080/arbiochem/api/v1` ou le contexte retenu),
  sans casser `/api/v1` Commune, et vérifier le comportement des cookies/CSRF et le rewrite.
  Le proxy de production (reverse proxy) doit appliquer la même séparation same-origin.
- **Fichiers à faire évoluer (Lot 2)** : `api.config.ts`, `auth.service.ts`,
  `csrf.interceptor.ts`, `apj-meta.service.ts`, `apj-resource.service.ts`,
  `apj-lookup.service.ts`, `apj-action.service.ts`, `proxy.conf.json`, guards/routes APJ,
  `api.models.ts`/`api-error.ts` si un champ de corrélation est ajouté.

---

## 8. Authentification et mapping des identités

### 8.1 Existant Arbiochem

- `pages/testLogin.jsp` :
  - lit `identifiant`, `passe`, `interim`, `service`, `langue` ;
  - instancie `new UserEJBBean()` puis `u.testLogin(username, pwd, interim, service)` ;
  - `UserEJBBean.testLogin` ouvre une connexion, appelle
    `UtilisateurUtil.testeValide("utilisateurVue", user, pass, c)`, charge `uVue`,
    `actionRoles = uVue.getActionRoles(c)`, `magasin` (vue `magasinpoint`), `maSociete`,
    `listeCaisse`, configurations, direction, puis journalise le login (`MapHistorique`) ;
  - `testLogin.jsp` stocke `session.setAttribute("u", u)` et `config`, règle l’expiration
    (`setMaxInactiveInterval(216000)`), stocke `lien`, `menu`, `dir`… ;
  - les JSP suivantes récupèrent `UserEJB u = (UserEJB) session.getAttribute("u")`.
- Variante `testLogin(String user, String pass, String interim, String service, String idPoint)` :
  charge aussi `ACTIONROLE` (sans filtre utilisateur apparent) et le point/caisses ; à
  auditer avant usage.
- Le login legacy n’est pas une API : formulaire JSP, redirections, `alert`, `ChatBot`, etc.

### 8.2 Options

| Critère | Option 1 — Deux sessions (repli pilote) | Option 2 — SSO/OIDC (cible) |
|---|---|---|
| Principe | Session Commune + session Arbiochem distinctes ; second login explicite ou écran dédié | IdP commun ; la façade valide un jeton/une assertion et crée la session applicative Arbiochem |
| Effort pilote | Faible à moyen ; réutilise `UserEJBBean.testLogin` côté serveur | Plus élevé (IdP, configuration Tomcat, mapping, tests) |
| UX | Deux authentifications (ou login Arbiochem explicite) | Une seule authentification |
| Sécurité | Bonne si cookies/CSRF isolés, HTTPS, mots de passe jamais conservés côté Angular ; deux sessions à gérer (expiration/logout) | Meilleure cible ; nécessite validation stricte des jetons et protection des en-têtes d’identité |
| Risques | Confusion d’identités, double logout, caches/frontières | Complexité d’intégration, dépendance IdP |

### 8.3 Recommandation

**Pour le pilote : Option 1 (deux sessions isolées)** avec façade dédiée, en gardant
l’Option 2 comme cible documentée. Justification : le workflow Arbiochem dépend de tout un
contexte `UserEJBBean` chargé par `testLogin` (rôles, magasin, société, caisses,
configurations, direction) qu’il faut reproduire correctement ; le SSO peut être ajouté
ensuite sans changer le contrat métier de la façade.

Exigences pour le pilote :

- login **uniquement côté serveur** : le mot de passe est envoyé à la façade en HTTPS puis
  jamais stocké dans Angular, `localStorage`, URL ou logs ; préférer cookie de session
  `HttpOnly` + jeton CSRF ;
- cookie de session Arbiochem isolé (nom/path distincts ou contexte distinct), `SameSite`,
  `Secure` en environnement exposé ; ne pas réutiliser le cookie/CSRF Commune ;
- jeton CSRF Arbiochem émis par le login/session et vérifié sur toute mutation ; réponse 401
  claire à l’expiration, purge des caches frontend ;
- logout : invalider la session Arbiochem, effacer le cookie, purger métadonnées/lookups
  Arbiochem ; définir si le logout Commune déconnecte aussi Arbiochem (recommandé : logout
  global ou avertissement explicite) ;
- mapping identité Commune → utilisateur Arbiochem :
  - **ne jamais** faire confiance à un `loginuser`/`idrole` fourni par le client ;
  - si les annuaires sont communs, mapper l’identité validée côté serveur vers le compte
    Arbiochem (`MapUtilisateur`) ; sinon prévoir une table/configuration de correspondance
    validée ;
  - conserver les rôles, `rang` et `ActionRole` **Arbiochem** pour les autorisations ;
  - isoler les comptes de service DB de l’identité utilisateur (la connexion DB technique ne
    doit pas porter les droits métier) ;
- terme cible : OIDC/SSO avec validation de jeton et transmission d’une identité signée
  (en-têtes de confiance uniquement derrière un proxy/gateway qui les nettoie), journalisation
  de l’utilisateur réel.

---

## 9. Lookups : modèles et libellés proposés

| Lookup | Classe / table legacy repérée | Recherche / champs utiles | Décision proposée |
|---|---|---|---|
| Produit (ligne de vente) | `produits.IngredientVente` → `AS_INGREDIENT_VENTE_LIB` | `getMotCles()` = `id`, `libelle` ; champs métier `prixUnitaire`, `compte`, `idUnite`, `unitelib`, `tva`, `calorie` ; filtre `IDTYPECLIENT` utilisé par `vente-arbiochem-saisie.jsp` | **Lookup vente = `IngredientVente`** ; DTO explicite (id, libellé, prix, unité, TVA, catégorie/type client) ; ne pas exposer la classe brute |
| Produit (catalogue / modif) | `annexe.Produit` → `Produit` ; `annexe.ProduitLib` → `PRODUIT_LIB` (variantes `PRODUIT_LIB_MGA/EUR/USD` selon JSP) | À confirmer avec `vente-modif.jsp` | Séparer le lookup « produit de vente » du catalogue ; confirmer la vue de référence sur la base de test ; ne pas dupliquer les règles de prix |
| Client | `client.Client` → `CLIENT` ; `client.ClientLib` → `CLIENTLIB` ; vue `CLIENT_ACTIF` utilisée par `vente-arbiochem-saisie.jsp` | `getMotCles()` de `Client` ; id, nom/libellé, échéance/type client | **Lookup client = vue active `CLIENT_ACTIF` (ou `ClientLib`)** ; DTO id, nom, type client, échéance ; masquer les champs sensibles |
| Magasin | `magasin.Magasin` → `magasin2` ; vue `MagasinVente` utilisée par `vente-arbiochem-saisie.jsp` ; `vente-modif.jsp` utilise `new magasin.Magasin()` | id, libellé/val ; `getMotCles()` | **Lookup magasin filtré** sur le périmètre autorisé de l’utilisateur ; confirmer `MagasinVente` ; DTO id + libellé |
| Fournisseur | `faturefournisseur.Fournisseur` → `FOURNISSEUR` ; `FournisseurLib` → `V_FOURNISSEUR_LIB` | id, nom/libellé ; `getMotCles()` | Lookup fournisseur pour la tranche achat ; DTO id + libellé + champs utiles (mode paiement, etc.) |

Décisions transverses :

- Les lookups sont **des endpoints dédiés** (ex. `GET /apj/lookups/{lookup}?q=&limit=`), avec
  recherche uniquement dans les `searchFields` déclarés, pagination/limite bornée et réponse
  `{items:[{value,label}]}`.
- Ne pas réutiliser `AutoComplete`, `Deroulante`, `DeviseServlet` ni leurs mécanismes de
  `pageAppelComplete` : ils reposent sur des noms de classes/tables et des concaténations SQL.
- `produits.Ingredients` (`AS_INGREDIENTS`) reste la classe métier de stock/recette/validation ;
  ne pas l’exposer comme DTO de lookup sans filtrage, car elle porte beaucoup de champs et
  des effets/side-effects. Confirmer avec la base réelle les vues `AS_INGREDIENT_VENTE_LIB`,
  `CLIENT_ACTIF`, `MagasinVente`, `V_FOURNISSEUR_LIB`.

---

## 10. Périmètre du pilote et hors-périmètre

### Dans le pilote (vente d’abord)

- socle façade : santé/version, métadonnées APJ, authentification/session, CSRF, erreurs,
  pagination/tri/listes blanches ;
- lectures et lookups : produits (vente), clients, magasins (et fournisseurs si utile à la
  préparation achat) ;
- vente : brouillon avec détails (création/modification/relecture), validation avec effets
  stock/comptabilité/prévision/ristourne **tels que le workflow les produit**, paiement et
  annulation **selon les capacités et permissions réelles**, historique/lecture fiche ;
- tests : contrat APJ, validation DTO, autorisations, rollback, scénario navigateur vente.

### Hors pilote (à ne pas exposer par accident)

- OCR (`MereOcr`/`FilleOcr`, `FactureFournisseur.fromOcr`), PDF/impressions/rapports ;
- prévisions avancées et ristournes avancées en tant que fonctionnalités autonomes (mais
  préserver leur exécution interne si `Vente.validerObject` les déclenche) ;
- rapports historiques, analyses, balances, statistiques, rapprochements complexes,
  frais accessoires avancés, plans de paiement avancés ;
- écrans/menus historiques et servlets génériques (`apresMultiple.jsp`, `apresTarif.jsp`,
  `AutoComplete`, `Deroulante`, etc.) ;
- multi-devises avancé / imports / uploads / notifications / ChatBot.

### Tranche suivante (après recette vente)

- fournisseurs, demandes d’achat, bons de commande, réceptions (BL), factures fournisseurs,
  paiements/décaissements, avoirs achat, comptabilité/stock achat et leurs tests de bout en
  bout.

---

## 11. Environnements, configuration et comptes de test

### 11.1 Configuration à séparer par environnement

- **Base Oracle** : instance/schéma distincts dev / test / prod ; préférer un `DataSource`
  JNDI déclaré dans Tomcat (`apj.datasource`) ou des variables d’environnement ; sinon
  fichier externe non versionné. **Ne pas** conserver `apj.properties` avec identifiants en
  clair dans le dépôt ni dans le WAR ; désactiver `apj.debug` en prod.
- **Build/déploiement** : corriger le double `tomcat.dir` de `build-tomcat.xml` et rendre la
  cible `clean` sûre (ne pas supprimer un déploiement existant sans confirmation) ; ne pas
  versionner `dateBuild.txt` modifié par le build ou le générer hors arbre suivi.
- **Réseau** : URL Tomcat/Arbiochem, origine publique, proxy inverse, certificats HTTPS,
  cookies/CSRF, CORS (éviter si same-origin), timeouts.
- **Logs/observabilité** : journalisation sans mots de passe ni données sensibles, identifiant
  de corrélation, métriques santé/version, rotation des logs.
- **Secrets** : identifiants Oracle, comptes de service, certificats gérés hors dépôt
  (variables/secret store) ; procédure de rotation documentée.

### 11.2 Comptes de test à prévoir

Créer sur la base de test (jamais en prod) des comptes avec des rôles/rangs distincts :

| Profil | Objectif | Tests attendus |
|---|---|---|
| utilisateur sans droit vente | 401/403 sur lecture/écriture | refus, aucune écriture |
| vendeur (création/modification) | parcours brouillon + lignes | création/modification, pas de validation si non autorisé |
| valideur (`rang`/rôle requis) | validation vente | état 11, stock/compta/prévision, conflit double validation |
| caissier/paiement (`rang >= 6` selon workflow) | paiement | paiement, encaissement, contrôle de droits |
| acheteur/cheffab/dg/respachat | validation DmdAchat | transitions 3/4/11, historique de validation |
| lecteur seul | listes/lookups | lecture autorisée, mutations refusées |
| compte de service DB | connexion technique | ne doit pas contourner les contrôles métier |

Prévoir un jeu de données de test contrôlé (produits avec stock, clients actifs, magasins,
fournisseurs, rôles/ActionRole/RoleValidation configurés) et des scénarios de rollback
(produit inexistant, stock insuffisant si contrôle réactivé, détail invalide, double
soumission, panne DB).

---

## 12. Risques et points bloquants

| # | Risque / blocage | Gravité | Mitigation / décision |
|---|---|---|---|
| 1 | Runtime Tomcat 9 + Oracle non vérifiés (pas de `/var/lib/tomcat9`, 8080 en 503, 1521 fermé, pas de Docker actif) | **Bloquant** pour clore L0-A1/A4 | Obtenir un environnement de test (Tomcat 9 + Oracle accessible) et exécuter le spike santé + login + lecture protégée |
| 2 | NPE `Vente.validerObject` si `c == null` ; rollbacks internes sur connexion appelante | Élevée | Toujours passer une connexion non nulle ; corriger le legacy (rollback conditionnel) ; tests d’intégration |
| 3 | Commits/fermetures internes (`DmdAchat.fusionners`, `Vente.genererAvoir2`, `UserEJBBean.payerObject`, `FactureFournisseur.reglerReleverDebit`) | Élevée | Corriger le legacy ou isoler chaque opération ; interdire l’enchaînement sur transaction partagée ; tests rollback |
| 4 | Annulation vente non atomique (deux transactions) | Élevée | Opération façade unique création + validation + commit, ou correction du legacy |
| 5 | Contrôles stock commentés (vente) | Élevée (métier) | Décision métier explicite : réactiver ou documenter ; ne pas laisser une validation silencieusement sans contrôle |
| 6 | NPE / défauts `Vente.createObject` (`idDevise` avec `||`, `cl` possiblement nul, `AdminGen.find[0]`) | Élevée | Validation DTO stricte côté façade avant appel ; corriger le legacy ; tests cas limites |
| 7 | Secrets Oracle en clair dans `apj.properties` (présent dans le WAR) et identifiants en dur dans `GetConnFinance` | **Sécurité** | Externaliser via JNDI/env, retirer du dépôt/WAR, rotation ; auditer tout le dépôt |
| 8 | `build-tomcat.xml` : double `tomcat.dir`, `clean` supprime `/var/lib/tomcat9/webapps/arbiochem`, `dateBuild.txt` suivi | Moyenne | Corriger le build, documenter, protéger les déploiements existants |
| 9 | `servlet-api.jar` embarqué dans le WAR ; 126 JAR dont beaucoup inutiles ; Gson/Jackson anciens | Moyenne | Auditer le packaging, marquer l’API servlet `provided`, choisir un mapper JSON, tester le démarrage |
| 10 | Pas de runtime JAX-RS malgré `javax.ws.rs.jar` | Moyenne | Utiliser des servlets + mapper JSON ou ajouter explicitement le runtime |
| 11 | Anti-patterns historiques (réflexion `Class.forName`, classes/tables/SQL depuis HTTP, `AutoComplete`/`Deroulante`, JSP `apresMultiple.jsp`) | **Sécurité** | Interdire en façade ; routes/DTO/méthodes en listes blanches ; revue de code |
| 12 | Permissions : `ActionRole` vide/`rang >= DG` autorise tout ; `ValiderObject` appelle une surcharge statique toujours `true` ; `testRestriction` non implémenté | Élevée | Vérification serveur explicite par endpoint/action ; tests 401/403 avec comptes réels |
| 13 | Caches/CSRF mono-backend frontend (`API_BASE_URL` unique, intercepteur global, caches globaux, clé lookup sans backend) | Élevée | Adapter le client multi-backend et isoler métadonnées/lookups/CSRF avant Lot 3 ; tester deux backends en parallèle |
| 14 | Proxy : règle `/api` actuelle réécrit tout vers `/commune/api` ; risque de mauvaise route/ordre | Moyenne | Ajouter `/api/arbiochem/v1` avant `/api`, tester routes Commune et Arbiochem |
| 15 | Session Arbiochem très longue (216000 s), `testLogin.jsp` avec effets de bord (ChatBot, historique), mot de passe en formulaire JSP | Moyenne | Login API dédié, timeout configurable, HTTPS, cookie `HttpOnly`/`Secure`/`SameSite`, CSRF, pas de mot de passe côté Angular |
| 16 | Pas de contrôle de concurrence/idempotence (numérotation, double validation/paiement) | Moyenne | Contrôles d’état/version, verrouillage ou clé d’idempotence, réponses 409, tests de double soumission |
| 17 | Erreurs legacy affichées en `alert`/`printStackTrace`, messages SQL potentiels | Moyenne | Mapper d’exceptions → `ApiProblem` sans détail interne, corrélation, logs sécurisés |
| 18 | Objets Java legacy sérialisés tels quels (cycles, champs sensibles, types Oracle, dates) | Moyenne | DTO explicites, mapping testé, formats date/montant/devise/état définis dans l’OpenAPI |
| 19 | `DmdAchat` dépend de `RoleValidation`/configuration en base | Moyenne | Préparer les données de test et vérifier les transitions réelles |
| 20 | Contrat APJ : validation stricte (types/filtres/capacités/actions/lookups) et format d’erreur spécifique | Moyenne | Générer les métadonnées depuis une définition unique, test de contrat dans Lot 7 ; ne pas improviser les clés |

---

## 13. Décisions à valider en synchro A + B (gate P0)

1. **Périmètre pilote** : valider le périmètre du §10 (vente + lectures/lookups + auth ;
   achat après recette vente).
2. **Authentification pilote** : valider l’option deux sessions isolées, avec login dédié
   côté façade et CSRF séparé ; garder OIDC/SSO comme cible.
3. **Mapping identités** : valider la source de correspondance Commune → Arbiochem
   (`MapUtilisateur`) et le fait que les rôles/rangs Arbiochem font foi.
4. **Stratégie transactionnelle** : valider « une requête d’écriture = une transaction » et
   le principe de correction ciblée des méthodes legacy qui commit/close/rollback, avec tests
   de rollback.
5. **Mode d’intégration APJ** : valider la façade produisant directement le JSON APJ sous
   `/api/arbiochem/v1`, avec métadonnées et lookups dédiés ; définir le préfixe exact.
6. **Liste des endpoints et actions autorisés** : ressources produits/clients/magasins/ventes
   + actions valider/payer/annuler/save-with-details ; aucune action générique.
7. **Contrôle de stock vente** : trancher avec le métier (réactiver les contrôles ou
   documenter l’exception) avant toute mise en production.
8. **Environnements et comptes de test** : fournir l’accès Tomcat 9 + Oracle de test, les
   comptes/rôles de test et la procédure de déploiement.
9. **Secrets** : valider l’externalisation de `apj.properties` (JNDI/env) et la rotation des
   identifiants exposés.
10. **Corrections legacy** : définir branche/PR Archibiochem, tests associés et fenêtre de
    validation avec l’équipe historique.

---

## 14. Sortie de Lot 0 et prochaines actions

À faire pour clore le gate P0 :

1. **A + B** : valider ce document et les décisions du §13 (réunion de synchro).
2. **A** : obtenir un environnement Tomcat 9 + Oracle de test, puis exécuter le **spike**
   minimal :
   - servlet de santé/version (`GET /api/arbiochem/v1/health`) ;
   - login serveur (`new UserEJBBean().testLogin(...)`) avec session isolée ;
   - lecture protégée d’un produit/client via un DTO ;
   - preuve que les classes de `arbiochem-ejb.jar` sont appelables sans conteneur EJB et
     que l’utilisateur, ses droits et les effets métier attendus sont conservés.
3. **A** : documenter la procédure de build/déploiement Tomcat testée (et corriger les
   pièges `build-tomcat.xml`/`servlet-api.jar`/secrets).
4. **B** : fixture d’exemple de métadonnées APJ minimale valide (ressources/lookups) et
   validation par le moteur APJ, ainsi que le plan de modification multi-backend du frontend.
5. **A + B** : mettre à jour le tableau de bord du TODO (Lot 0) et lancer le Lot 1 (OpenAPI)
   dès que le gate P0 est validé.

Une fois le gate P0 franchi : rédiger l’OpenAPI (Lot 1), valider un appel frontend minimal,
puis construire le socle REST + auth + lectures/lookups (Lots 2–3) avant d’attaquer la vente
(Lots 4–5) et enfin l’achat (Lot 6).
