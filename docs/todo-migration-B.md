# TODO Migration B — Achat / Vente / Stock (MVP)

Plan de migration du legacy `docs/achat-vente` (schéma `AKOHO`, référence `sql/archive/module.sql`)
vers le backend Java/APJ de Commune (modules Java `commune`, `referentiel`, `achat`,
`vente` et `stock`) et les écrans Angular.

Périmètre : **achat, vente, stock + KPI** de ces modules. Pas de comptabilité, caisse,
prévision, avoirs, ristournes, fabrication, inventaire, maintenance, chatbot/OCR, etc.
Règle d'architecture : pas de classes `*Service` ; toutes les transactions et règles
métier restent dans les modèles APJ (`createObject`, `updateObject`, `validerObject`,
`annulerObject`/actions).

---

## 1. Décisions actées

- Entité produit unique : `AS_INGREDIENTS` (`produits.Ingredients` legacy). La table
  orpheline `Produit` et `annexe.Produit` sont abandonnées.
- `AS_INGREDIENTS.TYPESTOCK` conservé, table `TYPESTOCK` conservée avec FK.
  Le seed (`FIFO`, `LIFO`, `CUMP`, `LOT`) est importé avec les données legacy par
  `007_import_donnees.sql`.
- `CLIENT` : ajout de `IDPERSONNE` (lookup `personnes`), migration des `PERSONNE`
  existantes vers `CLIENT`. On ne supprime pas `PERSONNE`.
- Devises / taux de change ignorés : pas de table `DEVISE`, pas de FK, colonnes legacy
  conservées en base mais non exposées ; montants en devise locale simple.
- `MAGASIN2` est la table physique conservée (la vue `MAGASIN` n'est pas migrée).
- Périmètre stock : on garde les tables dont le noyau dépend (`STOCK_ENGAGE`,
  `TRANSFERTSTOCK`, `EQUIVALENCEVENTE`, `HISTORIQUEPRIX`, `TARIF_INGREDIENTS`).
  On exclut `CARTON`, `INDISPONIBILITE`, `MAGASIN_COMPTE`.
- Reprise de données : import SQL `AKOHO → COMMUNE` réalisé et vérifié (`006` à `010`).
- Rôles : admin = toutes les permissions (`insert`, `update`, `delete`, `validate`, `annuler`).
- Dashboard / KPI : pas de nouvelles classes dédiées KPI (`KpiVente`, `KpiAchat`,
  `KpiStock`, `KpiMarge`, etc.). On modifie/étend la classe existante `DashboardLib`
  (`backend/src/main/java/commune/DashboardLib.java`) et sa vue `dashboard_lib` /
  ses agrégats pour couvrir les KPI ventes, achats et stock.
- Règles métier : reprendre les règles déjà existantes dans les classes legacy
  (`controler`, `createObject`, `updateObject`, `validerObject`, actions). On ne les
  réinvente pas ; on les porte et on corrige uniquement les bugs / dépendances aux
  modules exclus / le moteur de stock incomplet.
- Les noms de tables/colonnes physiques legacy sont conservés pour faciliter l'import.
  Seuls les champs utiles au MVP sont exposés via `@ApjChamp`.

---

## 2. Base de données

### 2.0 Schéma créé (migrations appliquées)

Les scripts SQL de schéma sans aucune donnée sont dans `sql/archive/achat-vente/`
(à exécuter manuellement dans SQL*Plus) :

- `002_referentiels.sql` : 16 tables référentielles (dont `TYPESTOCK` et
  `HISTORIQUEPUING`), `CLIENT.IDPERSONNE` + FK `PERSONNE` + index ;
- `003_vente.sql` : 6 tables de vente ;
- `004_achat.sql` : 9 tables d'achat ;
- `005_stock.sql` : 6 tables de stock.

Total : **37 tables**, avec index, contraintes, séquences `SEQ_*` et fonctions
`GETSEQ_*` associées. **Aucune colonne legacy n'est supprimée** : les 37 tables
conservent toutes les colonnes physiques de `module.sql` (plus `CLIENT.IDPERSONNE`),
y compris celles hors MVP qui resteront hors annotations/modèles. Seules les tables
hors MVP et les FK correspondantes ont été écartées. Les 37 tables sont toutes dans
le périmètre MVP (15 référentiels/produit + `CLIENT` + 9 achat + 6 vente + 6 stock).
Les vues applicatives de lecture et la vue `dashboard_lib` étendue sont créées
ensuite par `vues.sql` et `dashboardlib.sql`. Les données (seed `TYPESTOCK` inclus)
ont été importées via les scripts ci-dessous.

Les scripts d'import manuel (SQL*Plus) sont dans le même dossier :

- `006_grants_select_akoho.sql` : `GRANT SELECT` des 37 tables AKOHO vers COMMUNE
  (à exécuter connecté en `AKOHO`) ;
- `007_import_donnees.sql` : 37 `INSERT INTO ... SELECT ... FROM AKOHO.<TABLE>`
  (à exécuter en `COMMUNE`, tables cibles vides, `CLIENT.IDPERSONNE` laissé NULL) ;
- `008_client_personne.sql` : rapprochement unique sur nom complet normalisé puis
  création d'un `CLIENT` (`CLI...`, `IDPERSONNE` renseigné) par `PERSONNE` non liée ;
- `009_sequences.sql` : recalage des 37 séquences `SEQ_*` au-dessus des ID importés
  (après `008` pour `SEQ_CLIENT`) ;
- `010_verification.sql` : contrôles comptages AKOHO/COMMUNE, cohérence
  `PERSONNE`/`CLIENT`, contraintes/fonctions et positions des séquences ;
- `vues.sql` : 39 vues applicatives de lecture (produits, achat, vente, stock,
  référentiels et numérotation) simplifiées pour le MVP, plus 42 vues `APJ_*`
  dédiées à l'API ;
- `dashboardlib.sql` : `CREATE OR REPLACE VIEW DASHBOARD_LIB` étendue aux KPI
  actes + ventes + achats + stock.

Ordre d'exécution complet (SQL*Plus) : `006` en `AKOHO`, puis `002`, `003`, `004`,
`005` (schéma), `007`, `008`, `009`, `010`, `vues`, `dashboardlib` en `COMMUNE`.
Le README du dossier liste directement les deux `CONNECT` et tous les scripts
`@/tmp/achat-vente/...`.
L'import se fait côté serveur par `INSERT ... SELECT`, sans dump ni CSV.
Les colonnes `ETAT` cibles reprennent les types legacy de `module.sql` :
`NUMBER(*,0)` ou `NUMBER` selon la table (valeurs legacy jusqu'à 11).

**Vues applicatives et dashboard (testés dans Oracle) :**
- 39 vues applicatives (et 42 vues `APJ_*`) créées dans `vues.sql`, toutes valides ;
  noms/ordre des colonnes conformes
  aux contrats legacy (les vues `VENTE_DETAILS_LIB`/`VENTE_DETAILS_CPL` sont enrichies
  après les colonnes legacy) ;
- `DASHBOARD_LIB` étendue : actes validés (lignes existantes) + ventes validées
  (`VENTE_CPL.MONTANTTTC`), factures fournisseurs validées
  (`FACTUREFOURNISSEURCPL.MONTANTTTC`) et stock courant (`V_ETATSTOCK_ING`) via les
  pseudo-communes/pseudo-types `VENTE`, `ACHAT`, `STOCK` ; `ID` préfixé et unique ;
- contrôles de comptage/compilation : 0 vue invalide, 0 erreur `USER_ERRORS`.

**Import exécuté et vérifié (`010_verification.sql` : toutes les lignes `OK`) :**
- 37 tables importées avec des comptages identiques à AKOHO ;
- `TYPESTOCK` : 4 lignes (`FIFO`, `LIFO`, `CUMP`, `LOT`) ;
- `CLIENT` : 5288 clients legacy importés ; `008` en a rattaché 1 à une `PERSONNE`
  (`CLI002182` → `PER000017`) et en a créé 12 pour les 12 autres `PERSONNE`
  (`CLI002183` à `CLI002194`) → **5300 clients** au total, dont 5287 legacy sans
  `PERSONNE` ;
- 0 contrainte désactivée/non validée, 0 fonction `GETSEQ_*` invalide, séquences
  recalées au-dessus des ID importés ;
- commande de relance complète : `@/tmp/achat-vente/run_all.sql`.

### 2.1 Tables à créer / conserver

**Référentiels / produit**
- `AS_INGREDIENTS` (produit)
- `AS_UNITE`
- `CATEGORIEINGREDIENT`
- `TYPESTOCK`
- `TARIF_INGREDIENTS`
- `EQUIVALENCEVENTE`
- `HISTORIQUEPRIX`
- `HISTORIQUEPUING` / vue `historiquePuIng` (à extraire ou recréer, absente de `module.sql`)
- `FOURNISSEUR`, `TYPEFOURNISSEUR`, `TYPEACHAT`, `MODEPAIEMENT`
- `MAGASIN2`, `TYPEMAGASIN`, `TYPEMVTSTOCK`

**Achat**
- `DMDACHAT`, `DMDACHATFILLE`, `HISTORIQUEVALIDATIONDMDACHAT`
- `AS_BONDECOMMANDE`, `AS_BONDECOMMANDE_FILLE`
- `AS_BONDELIVRAISON`, `AS_BONDELIVRAISON_FILLE`
- `FACTUREFOURNISSEUR`, `FACTUREFOURNISSEURFILLE`

**Vente**
- `CLIENT`
- `BONDECOMMANDE_CLIENT`, `BONDECOMMANDE_CLIENT_FILLE`
- `AS_BONDELIVRAISON_CLIENT`, `AS_BONDELIVRAISON_CLIENT_FILLE`
- `VENTE`, `VENTE_DETAILS`

**Stock**
- `MVTSTOCK`, `MVTSTOCKFILLE`
- `STOCK_ENGAGE`, `STOCK_ENGAGE_FILLE`
- `TRANSFERTSTOCK`, `TRANSFERTSTOCKDETAILS`

**Tables legacy à ne pas migrer**
- `CARTON`, `EQUIVALENCE_CARTON` (`equivalencecarton`), `INDISPONIBILITE`,
  `MAGASIN_COMPTE`, et toutes les tables des modules annexes (compta, caisse, avoir,
  prévision, fabrication, inventaire, recettes, etc.).
- Vues `MAGASIN`, `TIERS`, `MAGASINPOINT` : non nécessaires (utiliser `MAGASIN2`,
  `CLIENT`+`PERSONNE`).

### 2.2 Changements de structure

- `CLIENT` :
  - ajouter `IDPERSONNE VARCHAR2(50)` + FK `PERSONNE(ID)` + index (nullable) ;
  - conserver `UNIQUE (COMPTEAUXILIAIRE)` (attention aux valeurs vides lors de l'import) ;
  - exposer `idpersonne` via lookup `personnes`.
- `VENTE_DETAILS.QTE` : passer de `NUMBER(*,0)` à `NUMBER(30,5)` (cohérence avec
  `MVTSTOCKFILLE` et `DMDACHATFILLE`).
- Harmoniser les types : quantités `NUMBER(30,5)`, montants `NUMBER(30,2)`,
  identifiants `VARCHAR2(50)` (corriger notamment `AS_BONDECOMMANDE_FILLE.PRODUIT`
  `VARCHAR2(1500)`).
- `AS_INGREDIENTS.TYPESTOCK` : garder `VARCHAR2(4)` + FK `TYPESTOCK(ID)`.
- `AS_INGREDIENTS.RESTE` : conserver la colonne pour l'import, mais la source de vérité
  du stock est `MVTSTOCKFILLE` ; maintenir `RESTE` synchronisé (ou le rendre calculé).
- Supprimer / ne pas recréer les FK vers les tables absentes ou hors MVP :
  `DEVISE`, `TYPECLIENT`, `TYPE_FACTURE`, `TYPE_PRODUIT`, `POSTE`,
  `QUALIFICATION_PAIE`, `CATEGORIESTOCK`, `DEMANDETRANSFERT`, `LIGNE`, `OFAB`, `POINT`,
  `PROVINCE`. Les colonnes correspondantes restent en base (nullable) mais hors modèle.
- Ajouter les index utiles : `IDMERE`/`IDBC`, `IDVENTE`, `IDBCFILLE`, `IDMVTSTOCK`,
  `IDPRODUIT`, `IDMAGASIN`, `IDTRANSFERTSTOCK`, `DATY`, `ETAT`, `IDFOURNISSEUR`.
- Ne pas conserver `IDUSER`/`DATESAISIE` s'ils n'existent pas ; vérifier les besoins
  d'audit avec le framework/APJ et `ETAT`.

### 2.3 Séquences / fonctions de PK

Créer une séquence + fonction `GETSEQ...` par table à PK générée (le legacy en avait
mais l'extraction ne les a pas retournées), avec un démarrage au-dessus des ID importés.
Préfixes indicatifs :

- Achat : `DMDA`, `DMDAF`, `HVDA`, `BC`, `BCF`, `BL`, `BLF`, `FF`, `FFF`
- Vente : `CLI`, `BDC`, `BDCF`, `BLC`, `BLCF`, `VNT`, `VNTD`
- Stock : `MVT`, `MVTF`, `SE`, `SEF`, `TS`, `TSD`
- Référentiels : `IG`, `UNT`, `CATING`, `TSTOCK`, `FRNS`, `TFRNS`, `TACHAT`,
  `MPAI`, `MAG`, `TMAG`, `TMVT`, `TI`, `EQV`, `HPRIX`, `HPUI`

Chaque modèle implémente `construirePK(Connection)` avec `preparePk` + `makePK`.

### 2.4 Vues et lectures

Ne pas importer les 37 vues legacy : beaucoup dépendent de `COMPTA_ECRITURE`,
`LIAISONPAIEMENTTOTAL`, `AVOIRFCMONTANT_GBVENTE`, `INVENTAIREFILLE`,
`MONTANT_STOCK`, `MVTSTOCKLIBVALIDER`, `PRODUIT`, `DEPARTEMENT`, etc.

Réécrire proprement en SQL/`Lib`/`Cpl` (ou vues simplifiées créées par nous) les lectures
nécessaires :
- Produits : `AS_INGREDIENTS_LIB`
- Achat : `DMDACHATLIB`, `DMDACHATFILLE_LIB`, `AS_BONDECOMMANDE_CPL`,
  `AS_BONDECOMMANDE_CPL_RECEPT`, `AS_BONDELIVRAISON_LIB`, `FACTUREFOURNISSEURCPL`,
  `FACTUREFOURNISSEURFILLECPL`
- Vente : `VENTE_CPL`, `VENTE_DETAILS_LIB`, `VENTE_DETAILS_CPL`,
  `AS_BONDELIVRAISON_CLIENT_CPL`, `AS_BONLIVRFILLE_CLIENT_CPL`,
  `BONDECOMMANDE_CLIENT_CPL`, `BC_DETAILS_RESTE`, `VENTE_DETAILS_RESTE`
- Stock : `MVTSTOCKLIB`, `MVTSTOCKFILLELIB`, `V_ETATSTOCK_ING`,
  `V_ETATSTOCK_ENTREE`, `V_ETATSTOCK_ING_ENG`, `MVTSTOCKFILLECPTSTOCK`
- Numérotation : `V_NUMEROBC_EN_COURS`, `V_NUMEROFACTURE_EN_COURS` et
  `V_NUMEROFACTURE_FOURNISSEUR` (ou logique équivalente dans les modèles de documents)

Recalculer proprement les montants (HT, TVA, remise, TTC) au lieu de recopier les
expressions tordues des vues legacy.

### 2.5 Reprise de données

- [x] Importer les données des 37 tables du MVP depuis AKOHO par `GRANT SELECT` puis
  `INSERT ... SELECT` serveur-à-serveur dans l'ordre des dépendances
  (`006_grants_select_akoho.sql` puis `007_import_donnees.sql`).
- Seed `TYPESTOCK` (`FIFO`, `LIFO`, `CUMP`, `LOT`) puis aligner
  `AS_INGREDIENTS.TYPESTOCK` (valeurs par défaut à définir si NULL).
- Script `PERSONNE → CLIENT` (`008_client_personne.sql`) :
  - rattacher les `CLIENT` legacy existants aux `PERSONNE` uniquement sur
    correspondance unique du nom complet normalisé (`NOM` + `PRENOM`), car
    `PERSONNE` ne porte pas téléphone/e-mail ; laisser `IDPERSONNE` NULL sinon ;
  - créer un `CLIENT` par `PERSONNE` encore sans client (nouvel ID `CLI...`,
    `IDPERSONNE` renseigné, `ESTACTIF`/`ACTIF` = 1) ;
  - conserver `CLIENT.CLIENT` et `PERSONNE` sans suppression.
- Nettoyage avant FK : orphelins, quantités, `TYPESTOCK`, lignes sans produit/magasin,
  doublons `CLIENT.COMPTEAUXILIAIRE` (contrôlé sans anomalie sur AKOHO).
- Conserver les ID legacy importés ; recaler les séquences au-dessus avec
  `009_sequences.sql`, puis vérifier avec `010_verification.sql`.

---

## 3. Backend Java (`backend/src/main/java/`)

### 3.1 Modèles à migrer / créer

Les domaines métier sont des paquets frères : `commune` pour l'état civil,
`referentiel` pour les référentiels et produits, `achat` pour les achats, `vente`
pour les clients et ventes, et `stock` pour les mouvements et transferts. Le registre
APJ découvre les modèles depuis la liste explicite de ces paquets.
Nom de classe proposé ← source legacy → table :

**Produit / référentiels**
| Modèle | Source legacy | Table |
|---|---|---|
| `Produit` | `produits.Ingredients` | `AS_INGREDIENTS` |
| `CategorieIngredient` | `produits.CategorieIngredient` | `CATEGORIEINGREDIENT` |
| `Unite` | `annexe.Unite` | `AS_UNITE` |
| `TypeStock` | — | `TYPESTOCK` |
| `TarifProduit` | `produits.TarifIngredients` | `TARIF_INGREDIENTS` |
| `EquivalenceVente` | `vente.EquivalenceVente` | `EQUIVALENCEVENTE` |
| `HistoriquePrix` | `stock.HistoriquePrix` | `HISTORIQUEPRIX` |
| `HistoriquePrixIng` | `produits.HistoriquePrixIng` | `historiquePuIng` |
| `Fournisseur` | `faturefournisseur.Fournisseur` | `FOURNISSEUR` |
| `TypeFournisseur` | `faturefournisseur.TypeFournisseur` | `TYPEFOURNISSEUR` |
| `TypeAchat` | `faturefournisseur.TypeAchat` | `TYPEACHAT` |
| `ModePaiement` | `faturefournisseur.ModePaiement` | `MODEPAIEMENT` |
| `Magasin` | `magasin.Magasin` | `MAGASIN2` |
| `TypeMagasin` | `magasin.TypeMagasin` | `TYPEMAGASIN` |
| `TypeMvtStock` | `stock.TypeMvtStock` | `TYPEMVTSTOCK` |

**Client**
| Modèle | Source legacy | Table |
|---|---|---|
| `Client` | `client.Client` | `CLIENT` (+ `IDPERSONNE`) |

**Achat**
| Modèle | Source legacy | Table |
|---|---|---|
| `DemandeAchat` | `faturefournisseur.DmdAchat` | `DMDACHAT` |
| `DemandeAchatFille` | `faturefournisseur.DmdAchatFille` | `DMDACHATFILLE` |
| `HistoriqueValidationDemandeAchat` | `faturefournisseur.historique.HistoriqueValidationDmdAchat` | `HISTORIQUEVALIDATIONDMDACHAT` |
| `BonDeCommandeFournisseur` | `faturefournisseur.As_BonDeCommande` | `AS_BONDECOMMANDE` |
| `BonDeCommandeFournisseurFille` | `faturefournisseur.As_BonDeCommande_Fille` | `AS_BONDECOMMANDE_FILLE` |
| `BonDeLivraisonFournisseur` | `faturefournisseur.As_BonDeLivraison` | `AS_BONDELIVRAISON` |
| `BonDeLivraisonFournisseurFille` | `faturefournisseur.As_BonDeLivraison_Fille` | `AS_BONDELIVRAISON_FILLE` |
| `FactureFournisseur` | `faturefournisseur.FactureFournisseur` | `FACTUREFOURNISSEUR` |
| `FactureFournisseurFille` | `faturefournisseur.FactureFournisseurDetails` | `FACTUREFOURNISSEURFILLE` |

**Vente**
| Modèle | Source legacy | Table |
|---|---|---|
| `BonDeCommandeClient` | `vente.BonDeCommande` | `BONDECOMMANDE_CLIENT` |
| `BonDeCommandeClientFille` | `vente.BonDeCommandeFille` | `BONDECOMMANDE_CLIENT_FILLE` |
| `BonDeLivraisonClient` | `vente.As_BondeLivraisonClient` | `AS_BONDELIVRAISON_CLIENT` |
| `BonDeLivraisonClientFille` | `vente.As_BondeLivraisonClientFille` | `AS_BONDELIVRAISON_CLIENT_FILLE` |
| `Vente` | `vente.Vente` | `VENTE` |
| `VenteDetails` | `vente.VenteDetails` | `VENTE_DETAILS` |

**Stock**
| Modèle | Source legacy | Table |
|---|---|---|
| `MvtStock` | `stock.MvtStock` | `MVTSTOCK` |
| `MvtStockFille` | `stock.MvtStockFille` | `MVTSTOCKFILLE` |
| `StockEngage` | `stock.MvtStock` configuré `stock_engage` | `STOCK_ENGAGE` |
| `StockEngageFille` | `stock.MvtStockFille` configuré `stock_engage_fille` | `STOCK_ENGAGE_FILLE` |
| `TransfertStock` | `stock.TransfertStock` | `TRANSFERTSTOCK` |
| `TransfertStockDetails` | `stock.TransfertStockDetails` (+ `TransfertStockDetailsAppro`) | `TRANSFERTSTOCKDETAILS` |

### 3.2 Classes de lecture, lookups et dashboard

- **`Lib` / `Cpl` (lecture seule)** :
  `ProduitLib`, `ClientLib`, `FournisseurLib`, `MagasinLib`, `DemandeAchatLib`,
  `DemandeAchatFilleLib`, `BonDeCommandeFournisseurCpl`/`FilleCpl`,
  `BonDeLivraisonFournisseurLib`/`Cpl`, `FactureFournisseurCpl`/`FilleCpl`,
  `BonDeCommandeClientCpl`/`FilleCpl`, `BonDeLivraisonClientCpl`/`FilleCpl`,
  `VenteLib`, `VenteDetailsLib`, `MvtStockLib`, `MvtStockFilleLib`,
  `TransfertStockCpl`/`DetailsCpl`, `HistoriquePrixLib`, `TarifProduitLib`.
- **États de stock** : `EtatStock`, `EtatStockEngage`, `EtatStockAvecEngagement`,
  `EtatStockParEntree`, `EtatStockParEntreeFournisseur`, `EtatStockParEntreeStandard`
  (SQL réécrit sans inventaire/`MONTANT_STOCK`).
- **Helpers internes moteur stock** : `MvtStockEntreeAvecReste`,
  `MvtStockFilleGrp` → à conserver/convertir en requêtes internes si utilisés par le
  moteur FIFO/LIFO/CUMP/LOT.
- **Dashboard / KPI** : modifier/étendre `DashboardLib` existant et sa vue
  `dashboard_lib` (SQL + méthode `charger` / agrégats) pour couvrir les KPI ventes,
  achats et stock : CA par jour/semaine/mois/année, nb ventes, panier moyen, top
  produits/clients/catégories/magasins/modes de paiement, remises/TVA ; montants
  achats, nb commandes/fournisseurs, top fournisseurs/produits, reste à livrer/facturer ;
  valeur et quantités de stock, alertes seuils/ruptures, mouvements, rotation, stock
  engagé, transferts ; marge brute/taux quand les coûts sont disponibles. **Aucune
  classe `Kpi*` dédiée ni `*Service`** : les sources legacy (`StatistiqueCA`,
  `CaJournalier`, `ChiffreAffaireAnnuel`, `VentePar*`,
  `FactureFournisseurRecapJournalier`, `VenteRecapJournalier`, `EtatStock*`) servent
  de référence pour les calculs à consolider dans `DashboardLib` / `dashboard_lib`.
- **Lookups à déclarer** (`@ApjLookup`) : `produits`, `clients`, `fournisseurs`,
  `magasins`, `unites`, `categories`, `typestock`, `types-mvt-stock`,
  `modes-paiement`, `types-fournisseur`, `types-achat`, `types-magasin`, `personnes`
  (existant), `ventes`, `bons-commande-client`, `bons-commande-fournisseur`,
  `bons-livraison-client`, `bons-livraison-fournisseur`, `factures-fournisseur`.

### 3.3 Annotations APJ

- `@ApjRessource(nom = "...", lecture = XxxLib.class)` sur chaque modèle exposé
  (noms kebab-case : `produits`, `clients`, `demandes-achat`, `bons-commande-fournisseur`,
  `bons-livraison-fournisseur`, `factures-fournisseur`, `bons-commande-client`,
  `bons-livraison-client`, `ventes`, `mvt-stock`, `transferts-stock`, `stock-engage`,
  `tarifs-produits`, `equivalences-vente`, `historique-prix`, référentiels, etc.).
- `@ApjChamp` : uniquement champs MVP. Champs techniques (id, etat, ids calculés) en
  lecture seule ; champs saisissables avec `ecriture = true`, `obligatoire`,
  `longueurMax`, `tri`, `filtre` (`TEXTE`, `SELECT`, `NOMBRE`, `DATE`, `BOOLEEN`),
  `lookup` ou `choix`.
- `@ApjRelation` / maître-détail :
  - documents et leurs lignes (fille `exposee = false`, liaison `IDBC`, `IDMERE`,
    `IDVENTE`, `IDMVTSTOCK`, `IDTRANSFERTSTOCK`, etc.) ;
  - collections utiles (lignes d'un document, mouvements d'un produit, etc.).
- `@ApjAction` :
  - `valider` / `annuler` sur les documents (`TypeAction.VALIDER` / `ANNULER`)
    alignés sur `ClassEtat` / `UserEJB` ; l'annulation d'un objet validé n'est
    autorisée que si le modèle redéfinit `annulerObject(String, Connection)`
    (cas de `MvtStock` par mouvement inverse) ;
  - actions métier éventuelles (ex. générer BL depuis BC, générer facture, etc.) via
    méthodes du modèle, pas de Service.
- Champs calculés/libellés uniquement dans les classes `Lib`/`Cpl` (lecture seule).
- `lectureSeule = true` sur les ressources sans écriture générique (référentiels,
  produits, clients, fournisseurs, états de stock, historiques, `stock-engage`) :
  refus des `POST`/`PUT`/`DELETE` et capacités `create/update/delete` à `false`.
- `champsLectureSupplementaires` si `etat`/`iduser` hérités non annotables.

### 3.4 Changements dans les classes backend raw (nettoyage obligatoire)

- Retirer toutes les dépendances aux modules exclus : `fabrication`, `inventaire`,
  `mg.cnaps.compta`, `maintenance`, `ferme.couvoir`, `ristourne`, `prevision`, `avoir`,
  `caisse`, `arbiochem`, `org.jsoup`, impression/PDF, UI/JSP, servlets.
- Retirer les champs/UI/JS legacy, méthodes d'affichage, `ClassIA`, `getUrl*`,
  `GenererEtat`, etc. Ne garder que la logique métier achat/vente/stock.
- Remplacer les requêtes concaténées par des `PreparedStatement` paramétrées ;
  utiliser systématiquement une `Connection` non nulle et une transaction unique
  (`setAutoCommit(false)`, rollback/fermeture corrects — bug legacy dans
  `Vente.validerObject`).
- Supprimer les imports/copies de `FactureCF`, `Tiers`, etc. : `FactureFournisseur`
  ne doit plus hériter de `vente.FactureCF`, mais étendre `ClassMere`/`ClassMAPTable`.
- Stratégie de numérotation (BC, factures) : logique propre dans le modèle ou helper
  `NumeroFacture` simplifié ; ne pas dépendre des vues legacy complexes.
- Gestion des états (`ETAT`) : mapper les codes legacy sur `ClassEtat`/états APJ,
  centraliser les transitions dans `validerObject`/`annulerObject`.
- **Règles métier** : reprendre les règles existantes des classes legacy
  (`controler`, `createObject`/`updateObject`, `validerObject`, actions) ; ne pas en
  inventer de nouvelles. Adapter seulement ce qui dépend des modules exclus, corriger
  les bugs legacy et consolider le moteur `typeStock`.
- **Constat `typeStock` legacy** : la gestion est partielle et buguée.
  `MvtStock.validerObject` contrôle le stock et met à jour `AS_INGREDIENTS.RESTE`
  (l'appel à `createGenerateMvt` est commenté) ; `createGenerateMvt` ne traite que
  FIFO/LIFO ; `MvtStockFille.validerObject` est incomplet (CUMP ignoré, condition
  `mvtSrc`/CUMP suspecte) et `validerObjectSortieFIFOLIFO` contient un message
  d'erreur inversé ; `LOT` n'est approché que via `mvtSrc` ; `CUMP` n'a qu'un calcul de
  PU moyen dans `FactureFournisseurDetails.modifPuIngredientsNew` (appliqué à tout
  produit ayant un `typeStock`). Ces briques sont à consolider dans
  `MvtStock`/`MvtStockFille` sans créer de `*Service`.
- `MvtStock` / moteur stock :
  - persister réellement le `MvtStock` dans `As_BonDeLivraison.genererMvtStockPersist` ;
  - réintégrer/réécrire `createGenerateMvt` (commenté) ;
  - corriger le message inversé dans `validerObjectSortieFIFOLIFO` ;
  - supprimer le hack `idobjet.startsWith("BLC")` (utiliser un lien explicite
    `IDTYPE`/`IDOBJET` ou une méthode dédiée) ;
  - implémenter FIFO / LIFO / CUMP / LOT de façon complète dans
    `MvtStock`/`MvtStockFille` (valorisation, consommation par lot/entrée, coût moyen
    pondéré mis à jour à l'entrée, stock par magasin/produit) ;
  - `AS_INGREDIENTS.RESTE` mis à jour de façon cohérente.
- Flux à conserver :
  - Achat : demande d'achat → validation → bon de commande fournisseur → bon de
    livraison fournisseur → facture fournisseur ; entrée stock + historique prix à la
    validation de la livraison/facture.
  - Vente : bon de commande client → bon de livraison client → vente ; engagement stock
    à la validation de la vente, sortie/consommation à la livraison.
  - Stock : mouvements, transferts (sortie magasin départ + entrée magasin arrivée),
    engagements, annulation = mouvements inverses.
  - `StockEngage` et `TransfertStock` ne doivent plus passer par des `setNomTable`
    dynamiques ambigus : modèles dédiés ou mapping clair.

### 3.5 Classes legacy à ne pas migrer (annexes / obsolètes)

`Recette*`, `AlimentPoussin`, `Indisponibilite`, `EquivalenceCarton`, `annexe.Produit`
(orphelin), `annexe.Categorie*`, `SousCategorie`, `TypeProduit`, `Point`, `Poste`,
`HistoriqueProduit`, `GenererEtat`, `pertegain.*`, `MagasinCompte`, `MagasinLibCompta`,
`MagasinReservoir`/`Normal` (fusionner dans `Magasin`), `Carton*`,
`BoncommandeDetailsCarton*`, tous les `*Arbiochem`, `Commande*`, `FactureCF`,
`PaiementInfo`, `EtatVentePaiementDetails`, `LivraisonFictif`, `LivraisonInterne*`,
`UpdateVente*`, `InsertionVente`, `VentePrelevement`, `VenteLibTraite`, `VenteGrp`,
`Depense*`, `FactureDeclaration*`, `CommentaireDemande`, `ComparaisonPrixBCFact`,
`PlanCommande`, `RapprochementFacturation`, `RepartirionPG`, `LiaisonIntraTable`,
`ImprimerVente`, `ExportPDFDirect`, `PageRecherche*`, `utils.Constante*` non utiles.
(La logique utile de `InsertionVente`/`UpdateVente`/`NumeroFacture` est réintégrée
directement dans les modèles `Vente`/`BonDeCommandeClient`.)

---

## 4. Frontend Angular

- Créer les surcharges `frontend/src/app/features/achat-vente/*.meta.ts` (ou dans
  `features/commune/` selon convention retenue) pour chaque ressource exposée, et les
  enregistrer dans `APJ_RESOURCES` (`frontend/src/app/app.config.ts`).
- Créer les DTO TypeScript utiles dans `models/` (optionnels, pour typage).
- Surcharges génériques (listes, fiches, création, modification) :
  - référentiels : produits, catégories, unités, typestock, tarifs, équivalences,
    historique prix, fournisseurs, types fournisseur, types achat, modes paiement,
    magasins, types magasin, types mouvement stock ;
  - client : `clients` avec champ `idpersonne` en lookup `personnes` ;
  - achat : demandes d'achat (+ lignes), bons de commande fournisseur (+ lignes),
    bons de livraison fournisseur (+ lignes), factures fournisseur (+ lignes),
    historique validations ;
  - vente : bons de commande client (+ lignes), bons de livraison client (+ lignes),
    ventes (+ lignes) ;
  - stock : mouvements (+ lignes), stock engagé, transferts (+ lignes), état de stock,
    valorisation.
- Maître-détail : configurer `masterDetail` dans les surcharges des documents et
  lignes (`minRows`, `maxRows`, colonnes, totaux d'affichage).
- Écrans dédiés (composants custom, déclarés avant les routes génériques `/apj/...`) :
  - saisie de documents avec éditeur de lignes et aperçu des montants (le backend
    reste seul juge des calculs/validations) ;
  - dashboard branché sur `DashboardLib` (ventes, achats, stock, marge) ; prévoir
    filtres période/magasin et graphiques simples.
- Champs : libellés FR, sections, ordre, colonnes, critères de recherche, `lookup`
  (`minChars`, `limit`, `initialLabelField`), `choiceLabels`, formats (dates, montants),
  callbacks d'affichage uniquement. Aucune règle métier/validation critique côté front.
- Actions `valider` / `annuler` sur les fiches documents via les actions APJ ;
  suppression selon `capabilities.delete`.
- Ajouter les entrées de menu dans `frontend/src/app/app-menu.ts` (Achats, Ventes,
  Stock, Référentiels, KPI/Dashboard).
- Mettre à jour les permissions/menus (`ACTIONROLE`, `MENUDYNAMIQUE`) : admin autorisé
  à tout.

---

## 5. Ordre d'exécution suggéré

1. [x] Écrire et appliquer les migrations SQL du schéma cible (tables, colonnes,
       index, séquences, fonctions, changement `CLIENT` + `IDPERSONNE`, FK nettoyées),
       sans donnée. Le seed `TYPESTOCK` est reporté à l'étape 2.
2. [x] Exécuter l'import des données legacy (dont seed `TYPESTOCK`) avec les scripts
       `006` à `010` (`PERSONNE → CLIENT` + contrôles d'intégrité). Vérifié : 37 tables
       importées, `010` toutes lignes `OK`, 5300 `CLIENT` (5288 legacy + 12 issus de
       `PERSONNE`), séquences recalées.
3. [x] Créer les vues/lectures SQL simplifiées et étendre la vue `dashboard_lib`
       (agrégats KPI ventes/achats/stock). SQL applicatif de lecture, pas migration :
       les 39 vues applicatives, les vues `APJ_*` et `dashboardlib.sql` sont intégrés à
       `run_all.sql` et appliqués dans `COMMUNE` (rejouer `vues.sql` après l'ajout de
       `APJ_BL_CLIENT_CPL`). Le reste des lectures/KPI sera complété au fil du backend.
4. [x] Créer et aligner les modèles de persistance du §3.1 dans les paquets métiers
       frères (`referentiel`, `achat`, `vente`, `stock`; `commune` reste dédié à l'état
       civil) : champs SQL, clés primaires et relations maître-détail, sans dépendances
       aux modules exclus. Les règles métier stock restent à l'étape 5 et l'exposition
       APJ à l'étape 6.
5. [x] Implémenter le moteur stock `typeStock` (FIFO/LIFO/CUMP/LOT) + engagements +
       transferts + corrections de bugs legacy.
    - [x] Consolider `MvtStock` (FIFO/LIFO/CUMP/LOT, `calculerCump`, mise à jour
           `AS_INGREDIENTS.RESTE`/`PU` via `PreparedStatement` pour contourner
           `bean.Champ.javaToSql`, `annulerObject` par mouvement inverse et
           restauration de lot via `mvtsrc` hors `CUMP`). Les tests unitaires
           annoncés ne sont pas présents dans le dépôt et restent à écrire à
           l'étape 9.
    - [x] Vérifier sur Oracle les résultats sur un exemple calculé à la main
           (entrées, sorties, transfert, engagement et annulation).
6. [x] Annoter toutes les ressources APJ (`@ApjRessource`, `@ApjChamp`, `@ApjLookup`,
       `@ApjRelation`, `@ApjAction`), créer les classes `Lib`/`Cpl` et les lookups.
    - [x] Première tranche référentiels en lecture seule : catégories, modes de
           paiement, types d'achat/fournisseur/magasin/mouvement/stock et unités ;
           ressources, lookups et vérification du registre ajoutés. Huit vues
           `APJ_*_LIB` isolent leur métadonnée des tables homonymes d'autres schémas.
    - [x] Appliquer les 8 vues de référentiels dans le schéma actif `COMMUNE`.
    - [x] Ajouter les ressources et lookups en lecture pour produits, clients et
           fournisseurs, avec leurs vues APJ dédiées.
    - [x] Compléter la couverture APJ (code + vues SQL `APJ_*` uniques) : magasins,
           tarifs-produits, equivalences-vente, historique-prix,
           historique-prix-produits, historique-validations-dmd-achat, documents
           d'achat (`demandes-achat`, `bons-commande-fournisseur`,
           `bons-livraison-fournisseur`, `factures-fournisseur`), documents de vente
           (`bons-commande-client`, `ventes`, lookup `bons-livraison-client`), stock
           (`mvt-stock`, `stock-engage`, `transferts-stock`) avec leurs lignes en
           ressources internes (`exposee = false`) et les 6 états de stock en lecture
           seule (`etat-stock*`). Champs numériques en écriture passés en primitifs
           (`double`/`int`) pour `bean.Champ.javaToSql`. Vérifié par `build.sh
           --no-deploy` et contrôle `ApjRegistre` (44 ressources exposées, 55 au
           total, 29 lookups, aucun doublon ni lookup manquant).
    - [x] Appliquer les nouvelles vues `APJ_*` dans `COMMUNE`, puis vérifier
           `GET /api/v1/apj/metadata`, les listes, fiches et lookups APJ sur Oracle.
           La lecture seule est portée par le drapeau explicite `lectureSeule` et
           contrôlée par l'API (`POST`/`PUT`/`DELETE` refusés, capacités à `false`).
7. [x] Étendre `DashboardLib` (et sa vue/agrégats) pour les KPI ventes/achats/stock
       et brancher le dashboard backend. Le JSON expose maintenant volumes et montants
       ventes/achats, ainsi que la valeur courante du stock. Les vues
       de numérotation BC/facture gèrent aussi le cas sans document antérieur. Les
       modifications SQL de cette passe restent à rejouer et vérifier dans Oracle.
8. [x] Vérifier le chargement du registre APJ et `GET /api/v1/apj/metadata`
       (44 ressources exposées, 55 au total, 29 lookups).
9. [ ] Écrire les tests API/métier : CRUD, validations, autorisations, workflows
       achat/vente, FIFO/LIFO/CUMP/LOT, annulations, reprise de données.
10. [ ] Écrire les surcharges `*.meta.ts`, DTO, écrans dédiés (documents, dashboard),
        entrées de menu et tests frontend.
    - [x] Premier flux APJ minimal de livraison client : choix d'une vente, de ses
           lignes restantes et d'un lot source ; contrôles de quantité côté serveur
           et transmission de `MVTSRC` au mouvement de stock. Tests frontend et builds
           réussis.
    - [ ] Recetter ce flux sur Oracle : valider une livraison et contrôler le
           `MVTSRC`, le mouvement généré et les quantités restantes. Liste, fiche,
           ventes et lignes APJ vérifiées. Le schéma `COMMUNE` dispose maintenant
           de `MVTSRC` (migration `V001`) et des vues `APJ_*` ; la recette
           fonctionnelle complète reste à refaire (dont la présence de lots
           positifs pour les produits non-CUMP).
11. [ ] Recette sur base migrée : contrôles comptages/montants/stocks vs legacy, puis
        bascule.

### État d'exécution de la passe backend

- `./backend/build.sh --no-deploy` passe (144 sources Java) ; `backend/test-api.sh`
  passe et `git diff --check` ne signale pas d'erreur. Le WAR a aussi été déployé
  sur le Tomcat local.
- `backend/test-achat-vente-api.sh` passe contre Oracle/Tomcat : 75 requêtes sur les
  44 ressources exposées, 29 lookups, le dashboard et le refus d'écriture sur
  `types-stock`.
- Le smoke-test historique ignore les scénarios optionnels de validation avec
  contrôle SQL et de rôle refusé, faute de variables de fixture.
- Le premier passage a révélé `GETSEQHISTORIQUE` absent dans la base active malgré
  la séquence présente. La fonction définie dans `2-apj.sql` a été recréée et le
  smoke-test complet passe ensuite.
- Deux scripts de suppression distincts : `sql/archive/drop.sql` supprime uniquement les
  objets propres au projet Commune (les tables APJ partagées comme `UTILISATEUR`,
  `ROLES` ou `MENUDYNAMIQUE` sont préservées) ; `sql/archive/achat-vente/drop.sql` réinitialise
  uniquement les 37 tables, séquences et fonctions du module achat/vente/stock. La
  section menu de `5-seed.sql` nettoie ses seules lignes `MNDNCOMM` avant insertion,
  donc elle peut être relancée seule sans collision de clé primaire. Les étapes 9 et
  11 restent ouvertes pour les scénarios transactionnels achat/vente/stock et la
  recette complète sur la base migrée.
- Correctifs de la dernière passe : vues de numérotation simplifiées et
  `LISTECOLONNETABLE` basée sur `USER_TAB_COLUMNS` dans `sql/archive/2-apj.sql`. Ces scripts
  SQL n'ont pas été rejoués par l'agent ; ils restent à appliquer manuellement sur la
  base cible (`sql/archive/achat-vente/vues.sql` et le bloc `LISTECOLONNETABLE` de
  `sql/archive/2-apj.sql`).

---

## 6. Critères de fin (MVP)

- Tous les modèles du §3.1 existent dans `commune`, sont annotés APJ et exposés via
  `GET /api/v1/apj/metadata` ; aucun `*Service` métier.
- Aucun import/compilation vers les modules exclus.
- CRUD + maître-détail + actions `valider`/`annuler` fonctionnels sur les référentiels,
  le client, les documents achat/vente et le stock.
- Le stock est correct selon les 4 types (`FIFO`, `LIFO`, `CUMP`, `LOT`) et par magasin,
  avec engagements, transferts et annulations cohérents.
- Les données legacy sont reprises (dont `PERSONNE → CLIENT` avec `IDPERSONNE`).
- Les écrans Angular listes/fiches/formulaires fonctionnent pour chaque ressource, avec
  saisie de documents et dashboard branché sur `DashboardLib` (vente, achat, stock,
  marge).
- Admin a toutes les permissions ; les contrôles sont revérifiés côté backend.
