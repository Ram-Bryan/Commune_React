# Migrations Oracle APJ Commune

Ce dossier remplace l'exécution répétée des scripts d'initialisation pour faire
évoluer une base existante. `2-apj.sql`, `4-schema.sql` et `5-seed.sql` restent
réservés à la création d'une nouvelle base et ne sont jamais rejoués par les
migrations.

## Fichiers

- `001_baseline.sql` : vérifie les préconditions du socle déjà initialisé
  (tables, vues, séquences, colonnes `ETAT`/`IDUSER` et contrainte d'unicité
  `ACTEPERS_UK`) sans modifier les données métier ;
- `migrate.py` : commande de journal, de vérification et d'application ;
- les futures migrations suivent le nom `NNN_description.sql` (par exemple
  `002_ajout_table.sql`) et sont appliquées par ordre croissant du numéro.

## Journal et garanties

Le journal Oracle est la table `APJ_SCHEMA_MIGRATION` créée au besoin par
`apply`. Chaque ligne enregistre la version, le nom du script, le checksum
SHA-256, la date d'application et l'auteur. Avant toute application, le script
refuse un journal dont une migration appliquée n'existe plus localement ou dont
le checksum a changé. Une migration en échec n'est pas inscrite au journal.

Les scripts doivent être idempotents lorsque c'est possible, contenir leurs
préconditions (par exemple un bloc PL/SQL qui vérifie les objets attendus) et
ne jamais rejouer le schéma initial ni les seeds.

## Commandes

Depuis la racine du dépôt (SQL*Plus local s'il existe, sinon `docker exec` dans
le conteneur Oracle `oracle`) :

```bash
python3 sql/migrations/migrate.py status
python3 sql/migrations/migrate.py verify
python3 sql/migrations/migrate.py apply
```

- `status` lit le journal sans rien modifier et affiche `APPLIED`, `PENDING` ou
  `CHECKSUM_DIFFERENT` ;
- `verify` échoue si un checksum diverge, si une migration enregistrée est
  inconnue localement ou s'il reste une migration en attente ;
- `apply` crée le journal si nécessaire, applique les migrations en attente dans
  l'ordre et les enregistre.

Sur une base existante initialisée avant la mise en place du journal, exécuter
`apply` une fois : `001_baseline.sql` vérifie seulement le socle et enregistre
la baseline, sans modifier les données de démonstration.

## Connexion

Les valeurs par défaut correspondent à l'environnement local
(`commune/Commune123` dans le conteneur `oracle`, `ORACLE_SID=EE`). Elles se
surchargent par variables d'environnement :

- `APJ_DB_LOGIN` : identifiants SQL*Plus, par exemple
  `commune/Commune123` ou `commune/Commune123@localhost:1521:EE` ;
- `APJ_ORACLE_CONTAINER` : nom du conteneur Docker (défaut `oracle`) ;
- `APJ_ORACLE_HOME` et `APJ_ORACLE_SID` : environnement Oracle du conteneur.

Un compte Oracle de migration doit pouvoir créer la table de journal et les
objets des migrations. Ne pas versionner de mot de passe réel dans un script
de migration.
