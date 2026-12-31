# Import SQL achat / vente / stock


Il faut copier les scripts dans le conteneur depuis un terminal de l'hôte :

```bash
cd /absolute/path/root/projet

docker exec oracle rm -rf /tmp/achat-vente
docker cp sql/archive/achat-vente oracle:/tmp/achat-vente
```

Exécuter dans SQL*Plus (scripts copiés dans `/tmp/achat-vente` du conteneur) :

Tout en une commande : 

```sql
CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/run_all.sql
```

`run_all.sql` enchaîne, dans l'ordre :
1. le reset du module (`sql/archive/achat-vente/drop.sql`, qui ne touche pas aux tables APJ
   partagées) et les droits `AKOHO` (`006`) ;
2. le schéma (`002` à `005`) et la migration additive
   `migrations/V001__add_mvtsrc_to_bl_client.sql` (colonne `MVTSRC` du détail des
   livraisons client) ;
3. l'import (`007` à `009`) et la vérification (`010`) ;
4. les vues applicatives (`vues.sql`, qui inclut les 39 vues de lecture, dont les
   vues de numérotation, et les 42 vues `APJ_*` de l'API) ;
5. la vue et les agrégats `DASHBOARD_LIB` (`dashboardlib.sql`).

Les évolutions additives sont versionnées dans `migrations/`, une migration par
changement. `run_all.sql` les rejoue après la création du schéma, mais cette
commande réinitialise d'abord les tables : elle est réservée à une installation
neuve ou à un reset volontaire.

Pour mettre à jour une base déjà importée sans la réinitialiser, copier les scripts
puis exécuter la migration additive dans SQL*Plus :

```sql
CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/migrations/V001__add_mvtsrc_to_bl_client.sql
```

Cette migration ajoute `MVTSRC` au détail des livraisons client, sans modifier les
lignes existantes. Elle est idempotente et peut être relancée sans erreur.

Pour mettre à jour une base déjà importée sans reset (migration BL client puis
vues et dashboard), exécuter les trois scripts dans cet ordre :

```sql
CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/migrations/V001__add_mvtsrc_to_bl_client.sql
@/tmp/achat-vente/vues.sql
@/tmp/achat-vente/dashboardlib.sql
```

`vues.sql` doit être rejoué après toute modification des vues applicatives ou de
numérotation. Il contient aussi des vues `APJ_*` dédiées aux ressources et lookups exposés
par l'API (référentiels, produits, clients, fournisseurs, magasins, tarifs,
équivalences, historiques, documents d'achat/vente et leurs lignes, mouvements,
engagements, transferts et états de stock). Elles évitent les collisions de
métadonnées lorsque les mêmes tables existent dans plusieurs schémas Oracle.
Exécuter le script avec le compte `COMMUNE` utilisé par l'application avant de
tester les listes, fiches et lookups concernés. `vues.sql` redéfinit notamment
`V_NUMEROBC_EN_COURS`, `V_NUMEROFACTURE_EN_COURS` et
`V_NUMEROFACTURE_FOURNISSEUR`.

<!-- 
Si separement:

```sql
CONNECT akoho/Akoho123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/006_grants_select_akoho.sql

CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/002_referentiels.sql
@/tmp/achat-vente/003_vente.sql
@/tmp/achat-vente/migrations/V001__add_mvtsrc_to_bl_client.sql
@/tmp/achat-vente/004_achat.sql
@/tmp/achat-vente/005_stock.sql
@/tmp/achat-vente/007_import_donnees.sql
@/tmp/achat-vente/008_client_personne.sql
@/tmp/achat-vente/009_sequences.sql
@/tmp/achat-vente/010_verification.sql
@/tmp/achat-vente/vues.sql
@/tmp/achat-vente/dashboardlib.sql
```
 -->
