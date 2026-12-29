# Import SQL achat / vente / stock


Il faut copier les scripts dans le conteneur depuis un terminal de l'hôte :

```bash
cd /absolute/path/root/projet

docker exec oracle rm -rf /tmp/achat-vente
docker cp sql/achat-vente oracle:/tmp/achat-vente
```

Exécuter dans SQL*Plus (scripts copiés dans `/tmp/achat-vente` du conteneur) :

Tout en une commande : 

```sql
CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/run_all.sql
```

`run_all.sql` enchaîne le reset (`drop.sql`), les droits `AKOHO`, le schéma
(`002` à `005`), l'import (`007` à `009`), la vérification (`010`), puis les vues
applicatives (`vues.sql`) et la vue `DASHBOARD_LIB` étendue (`dashboardlib.sql`).

Pour ne (re)créer que les vues après l'import :

```sql
CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/vues.sql
@/tmp/achat-vente/dashboardlib.sql
```

<!-- 
Si separement:

```sql
CONNECT akoho/Akoho123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/006_grants_select_akoho.sql

CONNECT commune/Commune123@//127.0.0.1:1521/EE.oracle.docker
@/tmp/achat-vente/002_referentiels.sql
@/tmp/achat-vente/003_vente.sql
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
