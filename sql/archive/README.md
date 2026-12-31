# Scripts SQL historiques

Ce dossier regroupe les scripts SQL utilisés avant la mise en place de
l'instantané Data Pump (`sql/snapshot/`). Ils sont conservés à titre de
référence historique :

- `1-init.sql`, `2-apj.sql`, `4-schema.sql`, `5-seed.sql` : ancienne
  installation manuelle d'une base neuve ;
- `drop.sql` : ancien nettoyage du schéma APJ ;
- `module.sql`, `extract_module.sql` : schéma legacy AKOHO ;
- `achat-vente/` : scripts de migration achat / vente / stock et vues legacy.

**Ne pas les utiliser pour installer une base neuve.** Utiliser :

```bash
./sql/snapshot/restore-snapshot.sh
```

Les évolutions de schéma ou de données doivent être appliquées sur la base
courante puis intégrées à l'instantané avec :

```bash
./sql/snapshot/export-snapshot.sh
```
