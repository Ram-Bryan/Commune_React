#!/usr/bin/env python3
"""Gestion des migrations ordonnées du schéma Oracle APJ Commune.

Commandes :
  status  : affiche les migrations locales et leur état dans le journal
  verify  : vérifie les checksums et l'absence de migration en attente
  apply   : applique les migrations en attente et les inscrit au journal

Les fichiers de migration sont les fichiers `NNN_description.sql` du dossier
contenant ce script. Le journal Oracle est la table APJ_SCHEMA_MIGRATION.

Connexion : SQL*Plus local s'il est présent, sinon `docker exec` dans le
conteneur Oracle. Variables d'environnement reconnues :
  APJ_DB_LOGIN       (défaut : commune/Commune123)
  APJ_ORACLE_CONTAINER (défaut : oracle)
  APJ_ORACLE_HOME    (défaut : /u01/app/oracle/product/11.2.0/EE)
  APJ_ORACLE_SID     (défaut : EE)
"""

import argparse
import hashlib
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

DOSSIER = Path(__file__).resolve().parent
MOTIF_MIGRATION = re.compile(r"^([0-9]+)_([A-Za-z0-9_-]+)\.sql$")
TABLE_JOURNAL = "APJ_SCHEMA_MIGRATION"


class Migration:
    def __init__(self, version, description, chemin):
        self.version = version
        self.description = description
        self.chemin = chemin
        self.nom = chemin.name
        self.checksum = hashlib.sha256(chemin.read_bytes()).hexdigest()


def charger_migrations():
    migrations = []
    versions = {}
    for chemin in sorted(DOSSIER.glob("*.sql")):
        trouve = MOTIF_MIGRATION.match(chemin.name)
        if not trouve:
            raise ValueError(
                "Nom de migration invalide (attendu NNN_description.sql) : " + chemin.name
            )
        version = trouve.group(1)
        cle = int(version)
        if cle in versions:
            raise ValueError(
                "Version de migration dupliquée : " + version + " / " + versions[cle]
            )
        versions[cle] = chemin.name
        description = trouve.group(2).replace("_", " ")
        migrations.append(Migration(version, description, chemin))
    migrations.sort(key=lambda m: int(m.version))
    return migrations


def commande_sqlplus():
    login = os.environ.get("APJ_DB_LOGIN", "commune/Commune123")
    sqlplus_local = shutil.which("sqlplus")
    if sqlplus_local:
        return [sqlplus_local, "-s", "-L", login]

    docker = shutil.which("docker")
    if not docker:
        raise RuntimeError(
            "sqlplus est introuvable et docker n'est pas disponible pour le conteneur Oracle."
        )
    conteneur = os.environ.get("APJ_ORACLE_CONTAINER", "oracle")
    oracle_home = os.environ.get(
        "APJ_ORACLE_HOME", "/u01/app/oracle/product/11.2.0/EE"
    )
    oracle_sid = os.environ.get("APJ_ORACLE_SID", "EE")
    chemin = oracle_home + "/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
    return [
        docker,
        "exec",
        "-i",
        "-e",
        "APJ_DB_LOGIN=" + login,
        "-e",
        "ORACLE_HOME=" + oracle_home,
        "-e",
        "ORACLE_SID=" + oracle_sid,
        "-e",
        "PATH=" + chemin,
        conteneur,
        "bash",
        "-c",
        'exec sqlplus -s -L "$APJ_DB_LOGIN"',
    ]


def executer_sql(sql):
    prelude = (
        "SET DEFINE OFF\n"
        "SET ECHO OFF\n"
        "SET HEADING OFF\n"
        "SET FEEDBACK OFF\n"
        "SET PAGESIZE 0\n"
        "SET LINESIZE 1000\n"
        "SET TRIMSPOOL ON\n"
        "SET VERIFY OFF\n"
        "SET SERVEROUTPUT ON SIZE UNLIMITED\n"
        "WHENEVER SQLERROR EXIT SQL.SQLCODE\n"
    )
    entree = prelude + sql + "\nEXIT\n"
    resultat = subprocess.run(
        commande_sqlplus(),
        input=entree,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    sortie = (resultat.stdout or "") + (resultat.stderr or "")
    if resultat.returncode != 0 or re.search(r"\b(?:ORA|SP2)-\d+", sortie):
        raise RuntimeError(
            "Échec SQL*Plus (code "
            + str(resultat.returncode)
            + ") :\n"
            + sortie.strip()
        )
    return resultat.stdout or ""


def echapper(valeur):
    return str(valeur).replace("'", "''")


def journal_existe():
    sortie = executer_sql(
        "SELECT 'APJ_JOURNAL_PRESENT' FROM dual "
        "WHERE EXISTS (SELECT 1 FROM user_tables WHERE table_name = '"
        + TABLE_JOURNAL
        + "');"
    )
    return "APJ_JOURNAL_PRESENT" in sortie


def creer_journal():
    executer_sql(
        "BEGIN\n"
        "  EXECUTE IMMEDIATE 'CREATE TABLE "
        + TABLE_JOURNAL
        + " ('\n"
        "    || 'VERSION VARCHAR2(50) NOT NULL, '\n"
        "    || 'DESCRIPTION VARCHAR2(255), '\n"
        "    || 'SCRIPT_NAME VARCHAR2(255) NOT NULL, '\n"
        "    || 'CHECKSUM VARCHAR2(64) NOT NULL, '\n"
        "    || 'APPLIED_AT TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL, '\n"
        "    || 'APPLIED_BY VARCHAR2(100), '\n"
        "    || 'CONSTRAINT PK_APJ_SCHEMA_MIGRATION PRIMARY KEY (VERSION))';\n"
        "EXCEPTION\n"
        "  WHEN OTHERS THEN\n"
        "    IF SQLCODE != -955 THEN RAISE; END IF;\n"
        "END;\n"
        "/\n"
        "COMMIT;\n"
    )


def lire_journal():
    if not journal_existe():
        return {}
    sortie = executer_sql(
        "SELECT 'APJ_MIG|' || VERSION || '|' || SCRIPT_NAME || '|' || CHECKSUM "
        "|| '|' || TO_CHAR(APPLIED_AT, 'YYYY-MM-DD HH24:MI:SS') "
        "FROM "
        + TABLE_JOURNAL
        + " ORDER BY VERSION;"
    )
    journal = {}
    for ligne in sortie.splitlines():
        ligne = ligne.strip()
        if not ligne.startswith("APJ_MIG|"):
            continue
        morceaux = ligne.split("|")
        if len(morceaux) < 5:
            raise RuntimeError("Ligne de journal illisible : " + ligne)
        version = morceaux[1].strip()
        journal[version] = {
            "script": morceaux[2].strip(),
            "checksum": morceaux[3].strip(),
            "applied_at": morceaux[4].strip(),
        }
    return journal


def enregistrer_journal(migration):
    executer_sql(
        "INSERT INTO "
        + TABLE_JOURNAL
        + " (VERSION, DESCRIPTION, SCRIPT_NAME, CHECKSUM, APPLIED_BY)\n"
        "VALUES ('"
        + echapper(migration.version)
        + "', '"
        + echapper(migration.description)
        + "', '"
        + echapper(migration.nom)
        + "', '"
        + echapper(migration.checksum)
        + "', 'migrate.py');\n"
        "COMMIT;\n"
    )


def problemes_de_consistance(migrations, journal):
    erreurs = []
    locales = {m.version: m for m in migrations}
    for version, ligne in journal.items():
        if version not in locales:
            erreurs.append(
                "Migration enregistrée inconnue localement : "
                + version
                + " ("
                + ligne["script"]
                + ")"
            )
        elif ligne["checksum"] != locales[version].checksum:
            erreurs.append(
                "Checksum modifié pour "
                + locales[version].nom
                + " : journal "
                + ligne["checksum"]
                + ", fichier "
                + locales[version].checksum
            )
    return erreurs


def commande_status(migrations):
    journal = lire_journal()
    print("Migrations APJ (" + str(len(migrations)) + " fichier(s)) :")
    if not migrations:
        print("  Aucune migration locale.")
    for migration in migrations:
        ligne = journal.get(migration.version)
        if ligne is None:
            etat = "PENDING"
        elif ligne["checksum"] == migration.checksum:
            etat = "APPLIED"
        else:
            etat = "CHECKSUM_DIFFERENT"
        detail = ""
        if ligne is not None:
            detail = " - appliquée le " + ligne["applied_at"]
        print(
            "  ["
            + etat
            + "] "
            + migration.version
            + " "
            + migration.nom
            + detail
        )
    locales = {m.version for m in migrations}
    for version, ligne in sorted(journal.items(), key=lambda item: int(item[0])):
        if version not in locales:
            print(
                "  [UNKNOWN_APPLIED] "
                + version
                + " "
                + ligne["script"]
                + " - appliquée le "
                + ligne["applied_at"]
            )
    return 0


def commande_verify(migrations):
    journal = lire_journal()
    erreurs = problemes_de_consistance(migrations, journal)
    for migration in migrations:
        if migration.version not in journal:
            erreurs.append("Migration en attente : " + migration.nom)
    if erreurs:
        for erreur in erreurs:
            print("ERREUR: " + erreur, file=sys.stderr)
        return 1
    print(
        "Migrations APJ vérifiées : "
        + str(len(migrations))
        + " migration(s) appliquée(s), aucun écart de checksum."
    )
    return 0


def commande_apply(migrations):
    journal = lire_journal()
    erreurs = problemes_de_consistance(migrations, journal)
    if erreurs:
        for erreur in erreurs:
            print("ERREUR: " + erreur, file=sys.stderr)
        return 1
    if not migrations:
        print("Aucune migration locale.")
        return 0
    creer_journal()
    appliquees = 0
    for migration in migrations:
        if migration.version in journal:
            continue
        print("Application de " + migration.nom + " ...")
        sql = migration.chemin.read_text(encoding="utf-8")
        executer_sql(sql + "\nCOMMIT;\n")
        enregistrer_journal(migration)
        appliquees += 1
        print("  [APPLIED] " + migration.version + " " + migration.nom)
    if appliquees == 0:
        print("Aucune migration en attente.")
    else:
        print(str(appliquees) + " migration(s) appliquée(s).")
    return 0


def main():
    parser = argparse.ArgumentParser(
        description="Journal et exécution des migrations Oracle APJ Commune."
    )
    parser.add_argument(
        "commande",
        choices=("status", "verify", "apply"),
        help="status : état ; verify : contrôle des checksums ; apply : appliquer",
    )
    args = parser.parse_args()
    try:
        migrations = charger_migrations()
        if args.commande == "status":
            return commande_status(migrations)
        if args.commande == "verify":
            return commande_verify(migrations)
        return commande_apply(migrations)
    except (RuntimeError, ValueError, OSError) as erreur:
        print("ERREUR: " + str(erreur), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
