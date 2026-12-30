# Todo frontend — Extensions achat / vente / stock

> Document de travail complémentaire à
> [`todo-frontend-projet.md`](./todo-frontend-projet.md).
> Décisions actées : les trois flux **achats**, **ventes** et **stock** sont
> traités en parallèle ; l'interface suit le parcours de création → validation
> → annulation de chaque document ; les documents validés sont verrouillés côté
> interface (le backend reste l'autorité) ; le tableau de bord existant est
> enrichi avec les KPI ventes, achats et stock.
>
> Le contrat technique reste `GET /api/v1/apj/metadata`. Le frontend ne consomme
> aucune règle métier locale : il configure uniquement l'affichage via des
> surcharges `ResourceSurcharge` et les lookups exposés par le backend.

---

## 1. Périmètre exposé dans l'interface

### Menu cible

Regrouper les entrées par flux, en ne conservant que les ressources utiles à
l'utilisateur :

| Groupe | Écrans |
|---|---|
| **Ventes** | Bons de commande client, Ventes, Bons de livraison client |
| **Achats** | Demandes d'achat, Bons de commande fournisseur, Bons de livraison fournisseur, Factures fournisseur |
| **Stock** | Mouvements de stock, Transferts de stock, Stock engagé, États de stock |
| **Référentiels** | Produits, Clients, Fournisseurs, Magasins, Unités, Types de stock, Types de mouvement, Types de magasin, Types de fournisseur, Types d'achat, Modes de paiement, Catégories, Tarifs produits, Équivalences de vente, Historique des prix, Historique des validations de demande d'achat |
| **Tableau de bord** | Tableau de bord enrichi |

- Les ressources `lectureSeule` côté backend (`produits`, `clients`,
  `fournisseurs`, `types-*`, `modes-paiement`, `categories`, `unites`,
  `etat-stock*`, `historique-*`, `stock-engage`) s'affichent sans bouton de
  création/modification/suppression ; les capacités du contrat suffisent.
- Les entrées de menu restent construites par `construireMenuGroupes` :
  masquées si la ressource n'est pas exposée ou non lisible.
- Conserver les groupes existants Géographie, Actes, Personnes et familles,
  Tableau de bord, Préférences.

### Ressources avec surcharges à créer ou compléter

| Fichier cible | Ressource(s) | Type |
|---|---|---|
| `features/achat/bon-commande-fournisseur.meta.ts` | `bons-commande-fournisseur` + `bon-commande-fournisseur-lignes` | Document maître-détail |
| `features/achat/bon-livraison-fournisseur.meta.ts` | `bons-livraison-fournisseur` + `bon-livraison-fournisseur-lignes` | Document maître-détail |
| `features/achat/facture-fournisseur.meta.ts` | `factures-fournisseur` + `facture-fournisseur-lignes` | Document maître-détail |
| `features/achat/demande-achat.meta.ts` | `demandes-achat` + `demande-achat-lignes` | Document maître-détail |
| `features/vente/bon-commande-client.meta.ts` | `bons-commande-client` + `bon-commande-client-lignes` | Document maître-détail |
| `features/vente/vente.meta.ts` | `ventes` + `vente-lignes` | Document maître-détail |
| `features/vente/bon-livraison-client.meta.ts` | `bons-livraison-client` + `bon-livraison-client-lignes` | **À compléter** (existe partiellement) |
| `features/stock/mvt-stock.meta.ts` | `mvt-stock` + `mvt-stock-lignes` | Document maître-détail |
| `features/stock/transfert-stock.meta.ts` | `transferts-stock` + `transfert-stock-lignes` | Document maître-détail |
| `features/stock/stock-engage.meta.ts` | `stock-engage` + `stock-engage-lignes` | Consultation |
| `features/stock/etat-stock.meta.ts` | `etat-stock`, `etat-stock-engage`, `etat-stock-avec-engagement`, `etat-stock-par-entree`, `etat-stock-par-entree-fournisseur`, `etat-stock-par-entree-standard` | Consultation |
| `features/referentiel/produit.meta.ts` | `produits` | Consultation |
| `features/referentiel/magasin.meta.ts` | `magasins` | CRUD |
| `features/referentiel/client.meta.ts` | `clients` | Consultation |
| `features/referentiel/fournisseur.meta.ts` | `fournisseurs` | Consultation |
| `features/referentiel/referentiels-achat-vente.meta.ts` | `unites`, `types-stock`, `types-mvt-stock`, `types-magasin`, `types-fournisseur`, `types-achat`, `modes-paiement`, `categories`, `tarifs-produits`, `equivalences-vente`, `historique-prix`, `historique-validations-dmd-achat` | Consultation / CRUD selon capacités |

- Enregistrer toutes les surcharges dans `APJ_RESOURCES` (`app.config.ts`).
- Créer si besoin un helper partagé `features/achat-vente/format.ts` (montants,
  quantités, dates, états) pour éviter les doublons.
- Ne pas modifier les composants génériques pour styliser une ressource :
  passer par les surcharges.

---

## 2. Conventions communes aux documents

### Champs et présentation

- Libellés français explicites pour toutes les colonnes, fiches et formulaires.
- Montants formatés en Ariary (`Ar`) et quantités avec séparateur français.
- Champs de lecture (`*lib`) affichés dans les fiches à la place des
  identifiants quand ils existent (`fournisseurlib`, `idmagasinlib`,
  `idclientlib`, `modepaiementlib`, `typeachatlib`, `etatlib`, etc.).
- Champs techniques (`id`, `idmere`, `idbc`, `numbl`, `idmvtstock`,
  `idtransfertstock`, `idfacturefournisseur`, `idvente`, etc.) masqués dans les
  formulaires de lignes et visibles uniquement si utile en consultation.
- Lookups : utiliser les lookups backend existants (`fournisseurs`, `magasins`,
  `categories`, `modes-paiement`, `produits`, `unites`, `clients`,
  `ventes-livrables`, `ventes`, `bons-commande-fournisseur`,
  `factures-fournisseur`, `lignes-bons-commande-fournisseur`, `lignes-vente`,
  `lots-disponibles`, `types-mvt-stock`, `types-achat`, `typestock`,
  `types-magasin`, `types-fournisseur`).
- Préremplir les champs liés depuis une sélection via `copyValues` et filtrer
  les recherches dépendantes via `contextFields` (ex. lignes de BC filtrées par
  `idbc`, lignes de vente par `idvente`, lots par `idproduit`/`idmagasin`).
- Validations locales uniquement visuelles (quantité > 0, PU >= 0, TVA >= 0,
  remise >= 0) ; les contrôles métier (stock, quantités livrées/facturées,
  cohérence BC/BL/vente, numérotation) restent côté serveur et remontent via
  `ApiProblem`.

### Workflow documentaire

Pour chaque document maître-détail :

1. **Liste** : titre, critères utiles (date, magasin, client/fournisseur,
   état), colonnes condensées (identifiant, date, tiers, magasin, montants,
   état), lien « Consulter », bouton de création si capacité `create`.
2. **Création** (`insertMultiple`) : formulaire parent + lignes, minimum de
   lignes selon le document (`minRows`), bouton d'ajout de ligne, suppression
   de ligne, messages d'erreur par champ et par ligne.
3. **Fiche** (`consulte`) : en-tête lisible, champs ordonnés, lignes du document
   affichées par le moteur maître-détail, totaux, actions disponibles.
4. **Actions** sur la fiche :
   - `valider` visible selon l'état (document créé/non validé), avec
     confirmation ;
   - `annuler` visible selon l'état (document validé/annulable), avec
     confirmation ;
   - rechargement de la fiche après succès (déjà géré par `ApjPageConsulte`).
5. **Verrouillage des documents validés** :
   - masquer le lien « Modifier » et l'action « Supprimer » quand l'état est
     validé/annulé ;
   - empêcher l'accès à la route `/modifier` pour un document verrouillé ;
   - le backend reste l'autorité finale en cas d'appel direct.

> Point moteur à traiter : `PageConsulte.editHref` n'accepte actuellement pas
> de condition de visibilité. Ajouter une évolution ciblée (par exemple
> `modifiableSi` sur `PageConsulte`/`ResourceSurcharge`) ou un garde dédié pour
> masquer le bouton « Modifier » et bloquer la route d'édition des documents
> validés. Ne pas dupliquer cette logique dans chaque surcharge.

### États

- Centraliser les libellés et les conditions d'état dans un helper unique
  (`ETAT_VALIDE`, `etatEstModifiable`, `etatEstValidable`, etc.) à partir des
  codes réellement utilisés par le backend (`etat = 1` créé, `etat = 11`
  validé, etc. — vérifier les constantes backend avant de figer les valeurs).
- Utiliser `visibleSi` sur les actions et colonnes concernées.
- Afficher l'état avec `etatlib` si fourni par l'API, sinon un libellé formaté.

---

## 3. Flux achats

### 3.1 Demandes d'achat (`demandes-achat`)

- **Parent** : date, fournisseur (lookup), magasin (lookup), catégorie
  (lookup), date limite, service, objet, provenance, remarque.
- **Lignes** (`demande-achat-lignes`) : produit (lookup), désignation,
  quantité, PU, TVA, quantité en stock, référence.
- **Fiche** : informations générales + lignes + historique des validations
  (`historique-validations-dmd-achat` via un lien ou une liste dédiée si
  disponible).
- **Actions** : `valider`, `annuler`.
- **À vérifier** : cohérence des champs `idobjet`/`idprovenance` (sans lookup
  backend) et affichage du libellé fournisseur/magasin.

### 3.2 Bons de commande fournisseur (`bons-commande-fournisseur`)

- **Parent** : date, fournisseur (lookup, obligatoire), magasin (lookup),
  demande d'achat (`iddmdachat`), mode de paiement, référence, référence
  proforma, date limite, service, remise, remarque, désignation.
- **Lignes** (`bon-commande-fournisseur-lignes`) : produit (lookup), quantité,
  PU, TVA, unité (lookup), remise. Masquer les montants calculés en saisie ;
  les afficher en fiche/lignes si utiles.
- **Fiche** : en-tête + lignes + totaux HT/TVA/TTC + nb de lignes.
- **Actions** : `valider`, `annuler`.
- **Suite du flux** : depuis une BC validée, faciliter la création d'un bon de
  livraison fournisseur ou d'une facture fournisseur (lien contextuel ou
  préremplissage via `idbc` si faisable sans logique métier locale).

### 3.3 Bons de livraison fournisseur (`bons-livraison-fournisseur`)

- **Parent** : bon de commande fournisseur (`idbc`, lookup), date, fournisseur
  (lookup), magasin (lookup), facture fournisseur (`idfacturefournisseur`,
  lookup), remarque.
- **Lignes** (`bon-livraison-fournisseur-lignes`) : produit (lookup), quantité,
  ligne de BC (`idbc_fille`, lookup `lignes-bons-commande-fournisseur` filtré
  par le BC), PU, taux de change, unité, désignation.
- **Préremplissage** : sélection du BC → fournisseur/magasin cohérents ; ligne
  de BC → produit, quantité restante, PU, unité ; ne pas écraser une saisie
  volontaire sans contrôle clair.
- **Actions** : `valider`, `annuler`.
- **Erreurs attendues** : BC non validé, fournisseur/magasin incohérents,
  quantité livrée supérieure au reste, stock/valorisation.

### 3.4 Factures fournisseur (`factures-fournisseur`)

- **Parent** : fournisseur (lookup, obligatoire), BC (`idbc`, lookup), magasin
  (lookup), type d'achat (lookup), mode de paiement, date, date d'échéance,
  référence, numéro, désignation, service, remise.
- **Lignes** (`facture-fournisseur-lignes`) : produit (lookup, obligatoire),
  quantité, PU, TVA, ligne de BC (`idbcdetail`, lookup), taux de change,
  remise, remises, ristourne, désignation.
- **Fiche** : en-tête + lignes + totaux + état.
- **Actions** : `valider`, `annuler`.
- **Erreurs attendues** : fournisseur/magasin inexistants, dépassement du
  reste à facturer/livrer, incohérence BC, numérotation/unicité.

---

## 4. Flux ventes

### 4.1 Bons de commande client (`bons-commande-client`)

- **Parent** : date, client (lookup), magasin (lookup), mode de paiement,
  référence, date de besoin, date de livraison, lieu de livraison, frais de
  livraison, modèle de livraison, numéro BC, remarque, désignation.
- **Lignes** (`bon-commande-client-lignes`) : produit (lookup), quantité, PU,
  TVA, remise, unité, désignation. Masquer les champs calculés
  (`montant`, `qtelivre`, `qtenonlivre`, `libelleproduit`, `unitelib`).
- **Fiche** : en-tête + lignes + état.
- **Actions** : `valider`, `annuler`.
- **Numérotation** : `numerobc` généré côté serveur ; le laisser en lecture
  seule ou vide à la création, ne pas imposer de valeur locale.

### 4.2 Ventes (`ventes`)

- **Parent** : date, magasin (lookup, obligatoire), client (lookup), mode de
  paiement, référence, numéro de facture, dates prévues/livraison, lieu de
  livraison, frais de livraison, remise, modèle de livraison, remarque,
  désignation.
- **Lignes** (`vente-lignes`) : produit (lookup), quantité, PU, TVA, remise,
  unité, désignation, ligne de BC (`idbcfille`) si nécessaire. Masquer les
  champs calculés (`purevient`, montants, libellés).
- **Fiche** : en-tête + lignes + totaux + marge/reste si utiles + état.
- **Actions** : `valider`, `annuler`.
- **Suite du flux** : depuis une vente validée, proposer un raccourci vers la
  création du bon de livraison client (préremplissage `idvente`).

### 4.3 Bons de livraison client (`bons-livraison-client`)

- **Surcharge existante à compléter** :
  - ajouter l'action `annuler` avec `visibleSi` sur l'état ;
  - verrouiller les champs parent et lignes une fois validé ;
  - corriger/libeller les champs de la fiche (client, magasin, vente, état) ;
  - vérifier `magasin` et `idclient` (repris de la vente, non éditables ou
    cohérents) ;
  - masquer `id`, `numbl`, `idventedetail`, `idbc_fille`, `unite` dans la
    saisie des lignes ;
  - ligne : article de vente (`idventedetail`, lookup `lignes-vente` filtré par
    la vente), quantité, lot source (`mvtsrc`, lookup `lots-disponibles`
    filtré produit/magasin), produit.
  - afficher les erreurs backend (stock insuffisant, lot requis, quantité
    livrée, vente non validée).

---

## 5. Flux stock

### 5.1 Transferts de stock (`transferts-stock`)

- **Parent** : désignation, magasin de départ (lookup, obligatoire), magasin
  d'arrivée (lookup, obligatoire), date, `idof`, `isvente` (masqué ou en
  lecture si technique).
- **Lignes** (`transfert-stock-lignes`) : produit (lookup), quantité, PU,
  source (`idsource`, lookup `lots-disponibles` filtré par magasin de départ
  et produit), remarque. Masquer `unite`, `montant`.
- **Actions** : `valider`, `annuler`.
- **Erreurs attendues** : départ = arrivée, stock insuffisant, source
  obligatoire selon type de stock.

### 5.2 Mouvements de stock (`mvt-stock`)

- **Parent** : date, magasin (lookup), type de mouvement (`idtypemvstock`,
  lookup), vente (`idvente`, lookup, optionnel), désignation, heure.
- **Lignes** (`mvt-stock-lignes`) : produit (lookup), entrée, sortie, PU,
  source (`mvtsrc`, lookup `lots-disponibles`), désignation. Masquer
  `idventedetail`, `idtransfertdetail`, `reste`, `idunite` en saisie.
- **Fiche** : en-tête + lignes + totaux entrée/sortie + état.
- **Actions** : `valider`, `annuler`.
- **Note** : les mouvements générés par les documents (livraison, vente,
  transfert) restent consultables ; ne pas dupliquer les contrôles métier dans
  le formulaire.

### 5.3 Stock engagé (`stock-engage`)

- Consultation seule : liste filtrable (désignation, magasin, vente,
  transfert, type de mouvement, date), colonnes produit/magasin/quantité et
  fiche avec lignes (entrée, sortie, reste, PU, produit, désignation).
- Aucune action de création/modification (capacités backend `L`/`R`).

### 5.4 États de stock

Créer des surcharges de consultation pour :

- `etat-stock` ;
- `etat-stock-engage` ;
- `etat-stock-avec-engagement` ;
- `etat-stock-par-entree` ;
- `etat-stock-par-entree-fournisseur` ;
- `etat-stock-par-entree-standard`.

Champs principaux : produit, magasin, unité, type de stock, entrée, sortie,
reste/quantité, PU, montant. Prévoir des critères produit/magasin/catégorie et
des colonnes numériques alignées à droite. Vérifier les colonnes specifiques de
chaque vue exposée par les métadonnées avant de mutualiser une surcharge.

---

## 6. Référentiels

- **Produits** : consultation, colonnes libellé, unité, type de stock, PU, PV,
  TVA, actif, fournisseur ; critères libellé/type/fournisseur.
- **Clients** : consultation, colonnes nom, téléphone, mail, adresse, personne
  liée ; critère nom.
- **Fournisseurs** : consultation, colonnes nom, NIF, STAT, type, actif,
  contact, mail ; critères nom/type.
- **Magasins** : CRUD, colonnes identifiant, libellé, type, capacité, magasin
  parent, actif ; lookups produits/types/magasin parent.
- **Référentiels divers** : `unites`, `categories`, `types-stock`,
  `types-mvt-stock`, `types-magasin`, `types-fournisseur`, `types-achat`,
  `modes-paiement` en consultation (libellé/identifiant et colonnes
  pertinentes).
- **Tarifs produits** : CRUD, colonnes produit, magasin, unité, date, prix
  unitaire ; critères produit/magasin.
- **Équivalences de vente** : CRUD, colonnes produit 1, produit 2, quantité,
  poids ; critères produits.
- **Historique des prix** : consultation, colonnes date, produit, PV, état,
  remarque.
- **Historique des validations de demande d'achat** : consultation, colonnes
  demande, utilisateur, date, heure, refus.

---

## 7. Tableau de bord enrichi

Étendre `features/dashboard/dashboard.models.ts` et le composant existant :

- Ajouter à `DashboardResponse` :
  - `nbVentes`, `totalVentes` ;
  - `nbAchats`, `totalAchats` ;
  - `nbLignesStock`, `valeurStock`.
- Conserver les champs actes existants (`totalActes`, `totalMontant`,
  `montantMoyen`, `parJour`, `parType`, `parCommune`).
- Organisation de l'écran :
  1. **Actes** : cartes total actes, montant total, montant moyen + ventilations
     actuelles par jour/type/commune (inchangées).
  2. **Ventes** : nombre de ventes et montant total des ventes.
  3. **Achats** : nombre d'achats et montant total des achats.
  4. **Stock** : nombre de lignes et valeur du stock, avec mention explicite
     que le stock est affiché **hors période** (photo à l'instant présent).
- Styles : réutiliser les cartes `.kpi`, grille responsive ; ne pas mélanger
  visuellement les montants actes avec ventes/achats.
- Mettre à jour les fixtures de test (`dashboard.spec.ts`) avec les nouveaux
  champs pour garder le typage `DashboardResponse` complet.
- Vérifier que l'état vide des actes n'empêche pas l'affichage des blocs
  ventes/achats/stock.

---

## 8. Tests et vérifications

- Ajouter des specs Vitest :
  - configuration du menu (groupes ventes/achats/stock, entrées masquées selon
    capacités) ;
  - surcharges principales : champs de formulaire, lookups/contextes,
    actions visibles selon l'état, verrouillage des documents validés ;
  - tableau de bord enrichi : présence des KPI ventes/achats/stock et mention
    « hors période ».
- Compléter les tests existants qui construisent un `DashboardResponse`
  (`dashboard.spec.ts` et tout fixture partagé).
- Lancer :
  ```bash
  cd frontend
  npm test
  npm run build
  ```
- Recette connectée au backend (`http://localhost:8080/commune`) :
  - achat : demande → BC → BL → facture, avec validation/annulation ;
  - vente : BC client → vente → BL client, sortie de stock et libération des
    engagements ;
  - stock : transfert validé/annulé, consultation état de stock et stock
    engagé ;
  - dashboard : vérifier les montants/nombres ventes, achats et valeur du stock
    sur une période contenant des documents de test.

---

## 9. Ordre d'exécution proposé

1. **Moteur et conventions** : helper états/montants, verrouillage des documents
   validés (condition « Modifier »), enregistrement des surcharges.
2. **Menu + référentiels** : groupes et surcharges de consultation.
3. **Ventes** : BC client, ventes, BL client (compléter l'existant).
4. **Achats** : demandes, BC fournisseur, BL fournisseur, factures.
5. **Stock** : transferts, mouvements, stock engagé, états de stock.
6. **Tableau de bord** enrichi.
7. **Tests + build + recette**.

> Ne pas committer sans demande explicite.
