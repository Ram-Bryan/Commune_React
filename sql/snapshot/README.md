# Instantané de la base COMMUNE

Ce dossier contient un instantané complet de la base Oracle courante, séparé en
deux fichiers :

- `structure.sql` — structure seule (tables, contraintes, index, séquences,
  fonctions, vues), sans données ;
- `data.dmp` — données seules au format **Oracle Data Pump**.

Cet instantané remplace les anciens scripts d'initialisation/migration
(`sql/archive/1-init.sql`, `sql/archive/2-apj.sql`, `sql/archive/4-schema.sql`,
`sql/archive/5-seed.sql`, `sql/archive/achat-vente/*`, etc.) pour la création
d'une **base neuve**. Les scripts historiques sont conservés dans
`sql/archive/` pour la traçabilité et la compréhension de l'historique du
projet.

## Restaurer une base neuve

Prérequis : un conteneur Oracle 11g accessible via Docker (nom par défaut
`oracle11g`), avec un accès SYSDBA local dans le conteneur. Le schéma cible doit
être inexistant ou vide.

Depuis la racine du dépôt :

```bash
./sql/snapshot/restore-snapshot.sh
```

Par défaut, le script crée le compte `commune / Commune123` s'il n'existe pas,
importe `structure.sql`, charge `data.dmp` avec `impdp`, puis réactive et
valide les clés étrangères. Il refuse d'écraser un schéma déjà peuplé.

Variables disponibles :

| Variable | Valeur par défaut |
|---|---|
| `ORACLE_CONTAINER` | `oracle11g` |
| `ORACLE_HOME` | `/u01/app/oracle/product/11.2.0/EE` |
| `ORACLE_SID` | `EE` |
| `DB_USER` | `commune` |
| `DB_PASSWORD` | `Commune123` |
| `DP_DIR_OBJECT` | `DATA_PUMP_DIR` |

Exemple pour un autre compte ou conteneur :

```bash
ORACLE_CONTAINER=mon-oracle DB_USER=commune DB_PASSWORD=secret \
  ./sql/snapshot/restore-snapshot.sh
```

## Régénérer l'instantané

Pour remplacer les deux fichiers à partir de la base actuellement utilisée :

```bash
./sql/snapshot/export-snapshot.sh
```

Le script exporte les métadonnées avec `expdp`, génère `structure.sql` via
`impdp SQLFILE`, puis exporte les données seules dans `data.dmp`. Il ne modifie
pas les données de la base.

## Remarques

- L'import Data Pump peut prendre quelques minutes selon la machine.
- Le dump `data.dmp` est lié à Oracle 11g / Data Pump ; il faut donc conserver
  un environnement Oracle compatible pour le restaurer.
- Après une évolution de schéma ou de données, régénérer l'instantané pour
  qu'il reste représentatif de la base courante.
