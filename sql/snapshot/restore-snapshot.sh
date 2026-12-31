#!/usr/bin/env bash
set -euo pipefail

# Restaure une base Oracle neuve à partir de l'instantané du dépôt :
#   1. structure.sql (DDL complet, sans les données) ;
#   2. data.dmp (données seules, Oracle Data Pump).
#
# Prérequis : conteneur Docker Oracle accessible (par défaut oracle11g), accès
# SYSDBA local dans le conteneur, et schéma cible vide ou inexistant.
#
# Variables d'environnement :
#   ORACLE_CONTAINER   nom du conteneur Docker        (oracle11g)
#   ORACLE_HOME        ORACLE_HOME dans le conteneur  (/u01/app/oracle/product/11.2.0/EE)
#   ORACLE_SID         SID Oracle                     (EE)
#   DB_USER            schéma/compte cible            (commune)
#   DB_PASSWORD        mot de passe du compte cible   (Commune123)
#   DP_DIR_OBJECT      objet DIRECTORY Oracle          (DATA_PUMP_DIR)
#   STRUCTURE_FILE     chemin de structure.sql        (sql/snapshot/structure.sql)
#   DATA_DUMP          chemin de data.dmp             (sql/snapshot/data.dmp)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STRUCTURE_FILE="${STRUCTURE_FILE:-$SCRIPT_DIR/structure.sql}"
DATA_DUMP="${DATA_DUMP:-$SCRIPT_DIR/data.dmp}"

ORACLE_CONTAINER="${ORACLE_CONTAINER:-oracle11g}"
ORACLE_HOME="${ORACLE_HOME:-/u01/app/oracle/product/11.2.0/EE}"
ORACLE_SID="${ORACLE_SID:-EE}"
DB_USER="${DB_USER:-commune}"
DB_PASSWORD="${DB_PASSWORD:-Commune123}"
DP_DIR_OBJECT="${DP_DIR_OBJECT:-DATA_PUMP_DIR}"
DUMP_NAME="${DUMP_NAME:-commune_snapshot_data.dmp}"
IMPORT_LOG="${IMPORT_LOG:-commune_snapshot_import.log}"

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

[[ -f "$STRUCTURE_FILE" ]] || fail "fichier de structure introuvable : $STRUCTURE_FILE"
[[ -f "$DATA_DUMP" ]] || fail "dump de données introuvable : $DATA_DUMP"
command -v docker >/dev/null 2>&1 || fail "docker est requis."
[[ "$DB_USER" =~ ^[A-Za-z][A-Za-z0-9_$#]*$ ]] || fail "nom de schéma invalide : $DB_USER"
[[ "$DP_DIR_OBJECT" =~ ^[A-Za-z][A-Za-z0-9_$#]*$ ]] || fail "nom de DIRECTORY invalide : $DP_DIR_OBJECT"

if ! docker ps --format '{{.Names}}' | grep -Fxq "$ORACLE_CONTAINER"; then
  fail "conteneur Oracle '$ORACLE_CONTAINER' introuvable ou arrêté."
fi

DB_USER_UPPER="$(printf '%s' "$DB_USER" | tr '[:lower:]' '[:upper:]')"

sqlplus_sys() {
  docker exec -i -u oracle "$ORACLE_CONTAINER" bash -lc \
    "export ORACLE_HOME='$ORACLE_HOME'; export ORACLE_SID='$ORACLE_SID'; export PATH=\"\$ORACLE_HOME/bin:\$PATH\"; sqlplus -s / as sysdba"
}

sqlplus_user() {
  docker exec -i -u oracle "$ORACLE_CONTAINER" bash -lc \
    "export ORACLE_HOME='$ORACLE_HOME'; export ORACLE_SID='$ORACLE_SID'; export PATH=\"\$ORACLE_HOME/bin:\$PATH\"; sqlplus -s '$DB_USER/$DB_PASSWORD'"
}

# 1. Vérifier/récupérer le répertoire Oracle associé à l'objet DIRECTORY.
DP_PATH="$({
  printf "SET HEADING OFF FEEDBACK OFF PAGESIZE 0 LINESIZE 400 VERIFY OFF TRIMSPOOL ON\n"
  printf "SELECT directory_path FROM dba_directories WHERE directory_name = '%s';\n" "$DP_DIR_OBJECT"
  printf "EXIT\n"
} | sqlplus_sys | tr -d '\r' | sed '/^[[:space:]]*$/d' | head -n 1 | xargs)"

[[ -n "$DP_PATH" ]] || fail "DIRECTORY Oracle '$DP_DIR_OBJECT' introuvable."

# 2. Créer le compte s'il n'existe pas, puis accorder les droits nécessaires.
DB_PASSWORD_SQL="${DB_PASSWORD//\'/\'\'}"
{
  printf "SET HEADING OFF FEEDBACK OFF VERIFY OFF\n"
  printf "WHENEVER SQLERROR EXIT SQL.SQLCODE\n"
  cat <<SQL
DECLARE
  v_count NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM dba_users WHERE username = '$DB_USER_UPPER';
  IF v_count = 0 THEN
    EXECUTE IMMEDIATE 'CREATE USER "$DB_USER_UPPER" IDENTIFIED BY "$DB_PASSWORD_SQL" DEFAULT TABLESPACE USERS TEMPORARY TABLESPACE TEMP QUOTA UNLIMITED ON USERS';
  END IF;
END;
/
GRANT CREATE SESSION, CREATE TABLE, CREATE VIEW, CREATE SEQUENCE, CREATE PROCEDURE, CREATE TRIGGER, CREATE TYPE, UNLIMITED TABLESPACE TO "$DB_USER_UPPER";
GRANT READ, WRITE ON DIRECTORY "$DP_DIR_OBJECT" TO "$DB_USER_UPPER";
EXIT
SQL
} | sqlplus_sys >/dev/null || fail "impossible de préparer le schéma $DB_USER_UPPER."

# 3. Refuser d'écraser un schéma qui contient déjà des objets.
OBJECT_COUNT="$({
  printf "SET HEADING OFF FEEDBACK OFF PAGESIZE 0 VERIFY OFF\n"
  printf "SELECT COUNT(*) FROM user_objects;\n"
  printf "EXIT\n"
} | sqlplus_user | tr -d '[:space:]')"
[[ "$OBJECT_COUNT" = "0" ]] || fail "le schéma $DB_USER_UPPER n'est pas vide ($OBJECT_COUNT objet(s)). Utilisez une base neuve ou videz-le volontairement."

# 4. Copier le dump dans le répertoire Oracle puis importer la structure.
echo "Import de la structure ($STRUCTURE_FILE)..."
docker exec -i -u oracle "$ORACLE_CONTAINER" bash -lc "cat > '$DP_PATH/$DUMP_NAME'" < "$DATA_DUMP"
if ! STRUCTURE_OUTPUT="$(sqlplus_user < "$STRUCTURE_FILE" 2>&1)"; then
  printf '%s\n' "$STRUCTURE_OUTPUT" >&2
  docker exec -u oracle "$ORACLE_CONTAINER" bash -lc "rm -f '$DP_PATH/$DUMP_NAME' '$DP_PATH/$IMPORT_LOG'"
  fail "échec de l'import de la structure."
fi

# 5. Désactiver temporairement les clés étrangères pour charger les données
#    dans l'ordre du dump, puis recompiler les vues/fonctions.
{
  cat <<'SQL'
SET FEEDBACK OFF VERIFY OFF
WHENEVER SQLERROR EXIT SQL.SQLCODE
BEGIN
  FOR c IN (SELECT constraint_name, table_name FROM user_constraints WHERE constraint_type = 'R') LOOP
    EXECUTE IMMEDIATE 'ALTER TABLE "' || c.table_name || '" DISABLE CONSTRAINT "' || c.constraint_name || '"';
  END LOOP;
  DBMS_UTILITY.COMPILE_SCHEMA(USER, FALSE);
END;
/
EXIT
SQL
} | sqlplus_user >/dev/null

# 6. Importer les données avec Oracle Data Pump.
echo "Import des données (Data Pump, cela peut prendre quelques minutes)..."
if [[ "$DB_USER_UPPER" = "COMMUNE" ]]; then
  REMAP_ARGS=""
else
  REMAP_ARGS="REMAP_SCHEMA=COMMUNE:$DB_USER_UPPER"
fi
if ! docker exec -u oracle "$ORACLE_CONTAINER" bash -lc \
  "export ORACLE_HOME='$ORACLE_HOME'; export ORACLE_SID='$ORACLE_SID'; export PATH=\"\$ORACLE_HOME/bin:\$PATH\"; impdp '$DB_USER/$DB_PASSWORD' DIRECTORY=$DP_DIR_OBJECT DUMPFILE='$DUMP_NAME' CONTENT=DATA_ONLY TABLE_EXISTS_ACTION=APPEND $REMAP_ARGS LOGFILE='$IMPORT_LOG'"; then
  fail "échec de l'import Data Pump. Voir $DP_PATH/$IMPORT_LOG dans le conteneur."
fi

# 7. Réactiver et valider les clés étrangères, puis recompiler le schéma.
{
  cat <<'SQL'
SET FEEDBACK OFF VERIFY OFF
WHENEVER SQLERROR EXIT SQL.SQLCODE
BEGIN
  FOR c IN (SELECT constraint_name, table_name FROM user_constraints
            WHERE constraint_type = 'R' AND status = 'DISABLED') LOOP
    EXECUTE IMMEDIATE 'ALTER TABLE "' || c.table_name || '" ENABLE CONSTRAINT "' || c.constraint_name || '"';
  END LOOP;
  DBMS_UTILITY.COMPILE_SCHEMA(USER, FALSE);
END;
/
EXIT
SQL
} | sqlplus_user >/dev/null

# 8. Nettoyer les fichiers temporaires dans le conteneur et afficher le bilan.
docker exec -u oracle "$ORACLE_CONTAINER" bash -lc "rm -f '$DP_PATH/$DUMP_NAME' '$DP_PATH/$IMPORT_LOG'"

BILAN="$({
  printf "SET HEADING OFF FEEDBACK OFF PAGESIZE 0 LINESIZE 200 VERIFY OFF\n"
  printf "SELECT 'Tables : ' || COUNT(*) FROM user_tables;\n"
  printf "SELECT 'Vues : ' || COUNT(*) FROM user_views;\n"
  printf "SELECT 'Sequences : ' || COUNT(*) FROM user_sequences;\n"
  printf "SELECT 'Objets invalides : ' || COUNT(*) FROM user_objects WHERE status <> 'VALID';\n"
  printf "EXIT\n"
} | sqlplus_user | tr -d '\r' | sed '/^[[:space:]]*$/d')"
printf '%s\n' "$BILAN"
echo "Restauration terminée dans le schéma $DB_USER_UPPER."
