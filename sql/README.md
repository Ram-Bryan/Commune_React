# Scripts SQL

## Installation d'une base neuve

L'installation d'une base neuve se fait **uniquement** à partir de l'instantané
Oracle Data Pump :

```bash
./sql/snapshot/restore-snapshot.sh
```

Voir [`snapshot/README.md`](snapshot/README.md) pour les options et la
régénération de l'instantané (`export-snapshot.sh`).

## Contenu actif

| Chemin | Rôle |
|---|---|
| `snapshot/` | Instantané complet : `structure.sql` (DDL seul), `data.dmp` (données Data Pump) et scripts de restauration/export. |
| `fixtures/denied-role.sql` | Fixture de test pour les contrôles de rôle (utilisée par les smoke-tests backend). |

## Archives historiques

Le dossier [`archive/`](archive/) contient les anciens scripts d'initialisation,
de schéma, de seed et de migration achat/vente/stock :

- `1-init.sql`, `2-apj.sql`, `4-schema.sql`, `5-seed.sql` ;
- `drop.sql`, `module.sql`, `extract_module.sql` ;
- `achat-vente/` (scripts de migration et vues legacy).

Ils sont conservés pour la traçabilité et la compréhension de l'historique du
projet. Ils **ne doivent pas** être utilisés pour installer une base neuve : la
référence est désormais `sql/snapshot/`. Après une évolution de schéma ou de
données sur la base courante, régénérer l'instantané avec :

```bash
./sql/snapshot/export-snapshot.sh
```
