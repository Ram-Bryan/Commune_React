#!/usr/bin/env bash
set -euo pipefail

# Régénère l'instantané du dépôt depuis une base Oracle en fonctionnement :
#   - sql/snapshot/structure.sql (DDL seul, sans données) ;
#   - sql/snapshot/data.dmp      (données seules, Oracle Data Pump).
#
# L'export ne modifie pas les données de la base ; il crée seulement un dump
# temporaire dans DATA_PUMP_DIR et un droit READ/WRITE sur ce répertoire pour
# le compte exporté.
#
# Variables d'environnement :
#   ORACLE_CONTAINER   nom du conteneur Docker        (oracle11g)
#   ORACLE_HOME        ORACLE_HOME dans le conteneur  (/u01/app/oracle/product/11.2.0/EE)
#   ORACLE_SID         SID Oracle                     (EE)
#   DB_USER            schéma/compte exporté          (commune)
#   DB_PASSWORD        mot de passe du compte exporté (Commune123)
#   DP_DIR_OBJECT      objet DIRECTORY Oracle          (DATA_PUMP_DIR)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

ORACLE_CONTAINER="${ORACLE_CONTAINER:-oracle11g}"
ORACLE_HOME="${ORACLE_HOME:-/u01/app/oracle/product/11.2.0/EE}"
ORACLE_SID="${ORACLE_SID:-EE}"
DB_USER="${DB_USER:-commune}"
DB_PASSWORD="${DB_PASSWORD:-Commune123}"
DP_DIR_OBJECT="${DP_DIR_OBJECT:-DATA_PUMP_DIR}"

META_DUMP="commune_snapshot_meta.dmp"
META_LOG="commune_snapshot_meta.log"
STRUCTURE_SQL="commune_snapshot_structure.sql"
IMPORT_LOG="commune_snapshot_structure_imp.log"
DATA_DUMP="commune_snapshot_data.dmp"
DATA_LOG="commune_snapshot_data.log"

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

command -v docker >/dev/null 2>&1 || fail "docker est requis."
command -v python3 >/dev/null 2>&1 || fail "python3 est requis."
[[ "$DB_USER" =~ ^[A-Za-z][A-Za-z0-9_$#]*$ ]] || fail "nom de schéma invalide : $DB_USER"
[[ "$DP_DIR_OBJECT" =~ ^[A-Za-z][A-Za-z0-9_$#]*$ ]] || fail "nom de DIRECTORY invalide : $DP_DIR_OBJECT"

if ! docker ps --format '{{.Names}}' | grep -Fxq "$ORACLE_CONTAINER"; then
  fail "conteneur Oracle '$ORACLE_CONTAINER' introuvable ou arrêté."
fi

DB_USER_UPPER="$(printf '%s' "$DB_USER" | tr '[:lower:]' '[:upper:]')"
TMP_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

sqlplus_sys() {
  docker exec -i -u oracle "$ORACLE_CONTAINER" bash -lc \
    "export ORACLE_HOME='$ORACLE_HOME'; export ORACLE_SID='$ORACLE_SID'; export PATH=\"\$ORACLE_HOME/bin:\$PATH\"; sqlplus -s / as sysdba"
}

dp_command() {
  local command="$1"
  shift
  docker exec -u oracle "$ORACLE_CONTAINER" bash -lc \
    "export ORACLE_HOME='$ORACLE_HOME'; export ORACLE_SID='$ORACLE_SID'; export PATH=\"\$ORACLE_HOME/bin:\$PATH\"; $command '$DB_USER/$DB_PASSWORD' $*"
}

DP_PATH="$({
  printf "SET HEADING OFF FEEDBACK OFF PAGESIZE 0 LINESIZE 400 VERIFY OFF TRIMSPOOL ON\n"
  printf "SELECT directory_path FROM dba_directories WHERE directory_name = '%s';\n" "$DP_DIR_OBJECT"
  printf "EXIT\n"
} | sqlplus_sys | tr -d '\r' | sed '/^[[:space:]]*$/d' | head -n 1 | xargs)"

[[ -n "$DP_PATH" ]] || fail "DIRECTORY Oracle '$DP_DIR_OBJECT' introuvable."

docker exec -u oracle "$ORACLE_CONTAINER" bash -lc \
  "rm -f '$DP_PATH/$META_DUMP' '$DP_PATH/$META_LOG' '$DP_PATH/$STRUCTURE_SQL' '$DP_PATH/$IMPORT_LOG' '$DP_PATH/$DATA_DUMP' '$DP_PATH/$DATA_LOG'"

{
  printf "WHENEVER SQLERROR EXIT SQL.SQLCODE\n"
  printf "GRANT READ, WRITE ON DIRECTORY %s TO %s;\n" "$DP_DIR_OBJECT" "$DB_USER_UPPER"
  printf "EXIT\n"
} | sqlplus_sys >/dev/null || fail "impossible d'accorder l'accès au répertoire Data Pump."

echo "Export des métadonnées..."
dp_command expdp \
  "DIRECTORY=$DP_DIR_OBJECT DUMPFILE=$META_DUMP LOGFILE=$META_LOG CONTENT=METADATA_ONLY SCHEMAS=$DB_USER_UPPER EXCLUDE=STATISTICS" \
  || fail "échec de l'export des métadonnées."

echo "Génération de structure.sql..."
dp_command impdp \
  "DIRECTORY=$DP_DIR_OBJECT DUMPFILE=$META_DUMP LOGFILE=$IMPORT_LOG SQLFILE=$STRUCTURE_SQL" \
  || fail "échec de la génération du script de structure."

docker cp "$ORACLE_CONTAINER:$DP_PATH/$STRUCTURE_SQL" "$TMP_DIR/structure_raw.sql"

python3 - "$TMP_DIR/structure_raw.sql" "$TMP_DIR/structure.sql" "$DB_USER_UPPER" <<'PY'
from pathlib import Path
import sys

raw_path, out_path, schema = sys.argv[1:]
lines = Path(raw_path).read_text().splitlines()
start = next(
    (
        index
        for index, line in enumerate(lines)
        if line.startswith('-- new object type path: SCHEMA_EXPORT/')
        and 'PRE_SCHEMA' not in line
    ),
    0,
)
body = '\n'.join(lines[start:]).replace(f'"{schema}".', '')
header = """-- ============================================================
-- Snapshot de structure de la base COMMUNE
-- Généré depuis la base Oracle courante via Oracle Data Pump.
-- Importer avec le compte cible (ou via sql/snapshot/restore-snapshot.sh).
-- Les données sont dans data.dmp (Oracle Data Pump, CONTENT=DATA_ONLY).
-- ============================================================

SET DEFINE OFF
SET SQLBLANKLINES ON
SET FEEDBACK OFF
SET ECHO OFF
WHENEVER SQLERROR EXIT SQL.SQLCODE

"""
Path(out_path).write_text(header + body + '\nEXIT\n')
PY

echo "Export des données..."
dp_command expdp \
  "DIRECTORY=$DP_DIR_OBJECT DUMPFILE=$DATA_DUMP LOGFILE=$DATA_LOG CONTENT=DATA_ONLY SCHEMAS=$DB_USER_UPPER" \
  || fail "échec de l'export des données."

docker cp "$ORACLE_CONTAINER:$DP_PATH/$DATA_DUMP" "$TMP_DIR/data.dmp"

mkdir -p "$SCRIPT_DIR"
mv "$TMP_DIR/structure.sql" "$SCRIPT_DIR/structure.sql"
mv "$TMP_DIR/data.dmp" "$SCRIPT_DIR/data.dmp"
chmod 0644 "$SCRIPT_DIR/structure.sql" "$SCRIPT_DIR/data.dmp"

docker exec -u oracle "$ORACLE_CONTAINER" bash -lc \
  "rm -f '$DP_PATH/$META_DUMP' '$DP_PATH/$META_LOG' '$DP_PATH/$STRUCTURE_SQL' '$DP_PATH/$IMPORT_LOG' '$DP_PATH/$DATA_DUMP' '$DP_PATH/$DATA_LOG'"

echo "Instantané mis à jour dans $SCRIPT_DIR."
