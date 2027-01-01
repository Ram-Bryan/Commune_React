#!/usr/bin/env bash
set -euo pipefail

# Smoke-tests d'intégration de l'API APJ.
#
# Variables utiles :
#   APJ_TEST_BASE_URL=http://localhost:8080/commune
#   APJ_TEST_USER=admin APJ_TEST_PASSWORD=test
#   APJ_TEST_DENIED_USER=testrefus APJ_TEST_DENIED_PASSWORD=testrefus
#   APJ_TEST_ORACLE_CONTAINER=oracle  (vérifications des traces, nettoyage
#                                      des actes validés créés par le test)
#
# Sans APJ_TEST_ORACLE_CONTAINER, les tests purement API sont exécutés ; le
# test de validation réussie et les vérifications SQL sont ignorés car un acte
# validé ne peut pas être supprimé par l'API (controlerDelete).

BASE_URL="${APJ_TEST_BASE_URL:-http://localhost:8080}"
USER="${APJ_TEST_USER:-admin}"
PASSWORD="${APJ_TEST_PASSWORD:-test}"

TMP="$(mktemp -d)"
COOKIE="$TMP/admin.cookie"
DENIED_COOKIE=""

commune_id=""
fokontany_id=""
logement_id=""
denied_logement_id=""
acte_id=""
acte_valide_id=""
csrf=""
admin_id=""
denied_csrf=""
denied_user_id=""
geo_commune_id=""
geo_fokontany_id=""
sexe_id=""
type_acte_a_id=""
type_acte_b_id=""
type_acte_action_id=""
type_acte_simple_id=""
type_acte_champ_id=""
type_acte_necessaire_id=""
personne_a_id=""
personne_b_id=""
personne_c_id=""
residence_id=""
mariage_id=""

DB_CHECK=0
if [[ -n "${APJ_TEST_ORACLE_CONTAINER:-}" ]]; then
  DB_CHECK=1
  ORACLE_CONTAINER="$APJ_TEST_ORACLE_CONTAINER"
  ORACLE_HOME="${APJ_TEST_ORACLE_HOME:-/u01/app/oracle/product/11.2.0/EE}"
  ORACLE_SID="${APJ_TEST_ORACLE_SID:-EE}"
  ORACLE_USER="${APJ_TEST_ORACLE_USER:-commune}"
  ORACLE_PASSWORD="${APJ_TEST_ORACLE_PASSWORD:-Commune123}"
fi

fail() {
  echo "FAIL: $*" >&2
  exit 1
}

sqlplus_run() {
  docker exec -i "$ORACLE_CONTAINER" bash -lc \
    "export ORACLE_HOME='$ORACLE_HOME'; export ORACLE_SID='$ORACLE_SID'; export PATH=\"\$ORACLE_HOME/bin:\$PATH\"; sqlplus -s '$ORACLE_USER/$ORACLE_PASSWORD'"
}

sql_scalar() {
  local requete="$1"
  local sortie
  sortie="$(
    {
      printf 'SET HEADING OFF FEEDBACK OFF PAGESIZE 0 VERIFY OFF LINESIZE 400 TRIMSPOOL ON\n'
      printf 'WHENEVER SQLERROR EXIT SQL.SQLCODE\n'
      printf '%s\n' "$requete"
      printf '\nEXIT\n'
    } | sqlplus_run
  )"
  sortie="$(printf '%s\n' "$sortie" | tr -d '\r' | sed '/^[[:space:]]*$/d' | head -n 1)"
  printf '%s' "$sortie" | xargs
}

sql_exec() {
  local requete="$1"
  {
    printf 'SET HEADING OFF FEEDBACK OFF VERIFY OFF\n'
    printf 'WHENEVER SQLERROR EXIT SQL.SQLCODE\n'
    printf '%s\n' "$requete"
    printf '\nEXIT\n'
  } | sqlplus_run >/dev/null
}

sql_cleanup_acte() {
  local id="$1"
  [[ "$id" =~ ^[A-Za-z0-9-]+$ ]] || return 1
  sql_exec "DELETE FROM HISTORIQUE
 WHERE REFOBJET IN (SELECT ID FROM ACTE_PERSONNE WHERE IDACTE='$id')
    OR REFOBJET='$id';
DELETE FROM ACTE_PERSONNE WHERE IDACTE='$id';
DELETE FROM ACTE WHERE ID='$id';
COMMIT;"
}

cleanup() {
  set +e
  if [[ -n "${mariage_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/mariages/$mariage_id" >/dev/null 2>&1
  fi
  if [[ -n "${residence_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/residences/$residence_id" >/dev/null 2>&1
  fi
  if [[ -n "${type_acte_necessaire_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/types-actes-necessaires/$type_acte_necessaire_id" >/dev/null 2>&1
  fi
  if [[ -n "${type_acte_action_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" \
      -H 'Content-Type: application/json' \
      -H "X-CSRF-Token: $csrf" \
      -d '{"parent":{"nom":"Nettoyage test","operation":"AUTRE","prix":0},"champs":[],"necessaires":[]}' \
      "$BASE_URL/api/v1/apj/types-actes/$type_acte_action_id/actions/enregistrer" >/dev/null 2>&1
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/types-actes/$type_acte_action_id" >/dev/null 2>&1
  fi
  if [[ -n "${type_acte_simple_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/types-actes/$type_acte_simple_id" >/dev/null 2>&1
  fi
  if [[ -n "${type_acte_champ_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/types-actes-champs/$type_acte_champ_id" >/dev/null 2>&1
  fi
  if [[ -n "${type_acte_b_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/types-actes/$type_acte_b_id" >/dev/null 2>&1
  fi
  if [[ -n "${type_acte_a_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/types-actes/$type_acte_a_id" >/dev/null 2>&1
  fi
  if [[ -n "${sexe_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/sexes/$sexe_id" >/dev/null 2>&1
  fi
  if [[ -n "${personne_c_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/personnes/$personne_c_id" >/dev/null 2>&1
  fi
  if [[ -n "${personne_b_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/personnes/$personne_b_id" >/dev/null 2>&1
  fi
  if [[ -n "${personne_a_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/personnes/$personne_a_id" >/dev/null 2>&1
  fi
  if [[ -n "${geo_fokontany_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/fokontany/$geo_fokontany_id" >/dev/null 2>&1
  fi
  if [[ -n "${geo_commune_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/communes/$geo_commune_id" >/dev/null 2>&1
  fi
  if [[ -n "${acte_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/actes/$acte_id" >/dev/null 2>&1
  fi
  if [[ -n "${logement_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/logements/$logement_id" >/dev/null 2>&1
  fi
  if [[ -n "${denied_logement_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/logements/$denied_logement_id" >/dev/null 2>&1
  fi
  if [[ -n "${fokontany_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/fokontany/$fokontany_id" >/dev/null 2>&1
  fi
  if [[ -n "${commune_id:-}" && -s "$COOKIE" && -n "${csrf:-}" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/communes/$commune_id" >/dev/null 2>&1
  fi
  if [[ -n "${acte_valide_id:-}" && "$DB_CHECK" == "1" ]]; then
    sql_cleanup_acte "$acte_valide_id" >/dev/null 2>&1
  fi
  if [[ -n "${DENIED_COOKIE:-}" ]]; then
    rm -f "$DENIED_COOKIE"
  fi
  rm -rf "$TMP"
}
trap cleanup EXIT

HTTP_CODE=""
HTTP_BODY="$TMP/response.body"
HTTP_HEADERS="$TMP/response.headers"

http_request() {
  : > "$HTTP_BODY"
  : > "$HTTP_HEADERS"
  set +e
  HTTP_CODE="$(curl -sS -D "$HTTP_HEADERS" -o "$HTTP_BODY" -w '%{http_code}' "$@")"
  local rc=$?
  set -e
  if [[ "$rc" -ne 0 ]]; then
    fail "Échec curl (code $rc) : $*"
  fi
}

status_for() {
  curl -sS -o /dev/null -w '%{http_code}' "$@"
}

expect_problem() {
  local expected="$1"
  local label="$2"
  shift 2
  http_request "$@"
  [[ "$HTTP_CODE" == "$expected" ]] ||
    fail "$label : HTTP $expected attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
  python3 - "$HTTP_BODY" "$HTTP_HEADERS" "$expected" "$label" <<'PY'
import json
import sys

body_path, headers_path, expected, label = sys.argv[1:5]
expected = int(expected)
try:
    with open(body_path, encoding='utf-8') as fichier:
        data = json.load(fichier)
except Exception as erreur:
    raise SystemExit(f"{label} : corps ApiProblem JSON invalide : {erreur}")
if not isinstance(data, dict):
    raise SystemExit(f"{label} : ApiProblem doit être un objet JSON")
autorisees = {"status", "title", "detail", "errors"}
inattendues = set(data) - autorisees
if inattendues:
    raise SystemExit(f"{label} : clés ApiProblem inattendues {sorted(inattendues)}")
if data.get("status") != expected:
    raise SystemExit(
        f"{label} : status ApiProblem {data.get('status')} != {expected}")
if not isinstance(data.get("title"), str) or not data["title"].strip():
    raise SystemExit(f"{label} : title ApiProblem absent")
if "detail" in data and not isinstance(data["detail"], str):
    raise SystemExit(f"{label} : detail ApiProblem doit être une chaîne")
if "errors" in data:
    errors = data["errors"]
    if not isinstance(errors, dict) or not errors:
        raise SystemExit(f"{label} : errors ApiProblem doit être un objet non vide")
    for cle, messages in errors.items():
        if not isinstance(cle, str) or not cle:
            raise SystemExit(f"{label} : clé d'erreur invalide")
        if not isinstance(messages, list) or not messages or any(
                not isinstance(message, str) or not message.strip()
                for message in messages):
            raise SystemExit(f"{label} : messages invalides pour {cle}")
with open(headers_path, encoding='utf-8', errors='replace') as fichier:
    entetes = fichier.read().splitlines()
types = [ligne.split(":", 1)[1].strip().lower() for ligne in entetes
         if ligne.lower().startswith("content-type:")]
if not types or not any("application/problem+json" in valeur for valeur in types):
    raise SystemExit(
        f"{label} : Content-Type application/problem+json absent ({types})")
PY
}

assert_error_key() {
  local key="$1"
  local label="$2"
  python3 - "$HTTP_BODY" "$key" "$label" <<'PY'
import json
import sys

body_path, key, label = sys.argv[1:4]
with open(body_path, encoding='utf-8') as fichier:
    data = json.load(fichier)
errors = data.get("errors")
if not isinstance(errors, dict) or key not in errors or not errors[key]:
    raise SystemExit(
        f"{label} : clé d'erreur {key!r} absente ({data})")
PY
}

assert_header_equals() {
  local nom="$1"
  local attendu="$2"
  local label="$3"
  python3 - "$HTTP_HEADERS" "$nom" "$attendu" "$label" <<'PY'
import sys

headers_path, nom, attendu, label = sys.argv[1:5]
with open(headers_path, encoding='utf-8', errors='replace') as fichier:
    entetes = fichier.read().splitlines()
trouve = False
for ligne in entetes:
    if ligne.lower().startswith(nom.lower() + ":"):
        if ligne.split(":", 1)[1].strip() == attendu:
            trouve = True
            break
if not trouve:
    raise SystemExit(
        f"{label} : en-tête {nom} = {attendu!r} absent ({entetes})")
PY
}

assert_json_content_type() {
  local label="$1"
  python3 - "$HTTP_HEADERS" "$label" <<'PY'
import sys

headers_path, label = sys.argv[1:3]
with open(headers_path, encoding='utf-8', errors='replace') as fichier:
    entetes = fichier.read().splitlines()
types = [ligne.split(":", 1)[1].strip().lower() for ligne in entetes
         if ligne.lower().startswith("content-type:")]
if not any("application/json" in valeur and "problem" not in valeur
           for valeur in types):
    raise SystemExit(
        f"{label} : Content-Type application/json absent ({types})")
PY
}

assert_points() {
  local expected="$1"
  local label="$2"
  python3 - "$HTTP_BODY" "$expected" "$label" <<'PY'
import json
import sys

body_path, expected_raw, label = sys.argv[1:4]
expected = json.loads(expected_raw)
with open(body_path, encoding='utf-8') as fichier:
    data = json.load(fichier)
if not isinstance(data, dict):
    raise SystemExit(f"{label} : objet JSON attendu")
if "points" not in data:
    raise SystemExit(f"{label} : champ points absent ({sorted(data)})")
if data["points"] != expected:
    raise SystemExit(
        f"{label} : points {data['points']!r} != {expected!r}")
PY
}

assert_page_result() {
  local expected_page="$1"
  local expected_size="$2"
  local label="$3"
  python3 - "$HTTP_BODY" "$HTTP_HEADERS" "$expected_page" "$expected_size" "$label" <<'PY'
import json
import sys

body_path, headers_path, expected_page, expected_size, label = sys.argv[1:6]
expected_page = int(expected_page)
expected_size = int(expected_size)
try:
    with open(body_path, encoding='utf-8') as fichier:
        data = json.load(fichier)
except Exception as erreur:
    raise SystemExit(f"{label} : corps PageResult JSON invalide : {erreur}")
if not isinstance(data, dict):
    raise SystemExit(f"{label} : PageResult doit être un objet JSON")
if set(data) != {"rows", "page", "pageSize", "total"}:
    raise SystemExit(
        f"{label} : clés PageResult inattendues {sorted(data)}")
rows = data["rows"]
total = data["total"]
if not isinstance(rows, list):
    raise SystemExit(f"{label} : rows doit être un tableau")
if data["page"] != expected_page:
    raise SystemExit(
        f"{label} : page {data['page']} != {expected_page}")
if data["pageSize"] != expected_size:
    raise SystemExit(
        f"{label} : pageSize {data['pageSize']} != {expected_size}")
if not isinstance(total, int) or isinstance(total, bool) or total < 0:
    raise SystemExit(f"{label} : total doit être un entier positif")
if len(rows) > expected_size or total < len(rows):
    raise SystemExit(
        f"{label} : incohérence rows={len(rows)} total={total} pageSize={expected_size}")
with open(headers_path, encoding='utf-8', errors='replace') as fichier:
    entetes = fichier.read().splitlines()
types = [ligne.split(":", 1)[1].strip().lower() for ligne in entetes
         if ligne.lower().startswith("content-type:")]
if not any("application/json" in valeur and "problem" not in valeur
           for valeur in types):
    raise SystemExit(
        f"{label} : Content-Type application/json absent ({types})")
PY
}

assert_history() {
  local refid="$1"
  local action="$2"
  local objet="$3"
  local label="$4"
  local uid="${5:-$admin_id}"
  [[ "$refid" =~ ^[A-Za-z0-9-]+$ ]] ||
    fail "$label : identifiant de trace invalide '$refid'"
  [[ "$uid" =~ ^[0-9]+$ ]] ||
    fail "$label : identifiant utilisateur invalide '$uid'"
  local where="REFOBJET='$refid' AND ACTION='${action} par ${uid}' AND IDUTILISATEUR=${uid}"
  if [[ -n "$objet" ]]; then
    [[ "$objet" =~ ^[A-Za-z0-9_.-]+$ ]] ||
      fail "$label : nom d'objet de trace invalide '$objet'"
    where="$where AND OBJET='$objet'"
  fi
  local count
  count="$(sql_scalar "SELECT COUNT(*) FROM HISTORIQUE WHERE $where;")"
  [[ "$count" =~ ^[0-9]+$ && "$count" -ge 1 ]] ||
    fail "$label : trace '$action' absente pour $refid (trouvé '$count')"
}

build_acte_payload() {
  local designation="$1"
  local ajoutees="${2:-[]}"
  local modifiees="${3:-[]}"
  local supprimees="${4:-[]}"
  local idlogement="${5:-null}"
  printf '{"parent":{"idtypeacte":"AUTRE","idcommune":"COM001","iddemandeur":"PER001","dateacte":"2026-12-25","dateevenement":"","idlogement":%s,"designation":"%s"},"lignesAjoutees":%s,"lignesModifiees":%s,"lignesSupprimees":%s}' \
    "$idlogement" "$designation" "$ajoutees" "$modifiees" "$supprimees"
}

# --- Authentification et erreurs générales ---------------------------------

expect_problem 401 "GET sans session" --max-time 6 \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25"

expect_problem 401 "GET métadonnées sans session" --max-time 6 \
  "$BASE_URL/api/v1/apj/metadata"

http_request -c "$COOKIE" \
  -H 'Content-Type: application/json' \
  -d "{\"identifiant\":\"$USER\",\"motdepasse\":\"$PASSWORD\"}" \
  "$BASE_URL/api/v1/auth/login"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Connexion administrateur impossible (HTTP $HTTP_CODE)"
assert_json_content_type "Connexion administrateur"
login="$(cat "$HTTP_BODY")"
login_info="$(python3 - "$login" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
uid = str(value.get("id") or "")
token = value.get("csrfToken")
if not uid.isdigit() or not token:
    raise SystemExit("Réponse de connexion incomplète")
print(uid)
print(token)
PY
)"
admin_id="$(printf '%s\n' "$login_info" | sed -n '1p')"
csrf="$(printf '%s\n' "$login_info" | sed -n '2p')"

# Les ressources de référence restent non modifiables, y compris par admin.
expect_problem 403 "POST ressource lecture seule" --max-time 10 -b "$COOKIE" \
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $csrf" \
  -d '{}' "$BASE_URL/api/v1/apj/types-stock"
expect_problem 403 "PUT ressource lecture seule" --max-time 10 -b "$COOKIE" \
  -X PUT -H 'Content-Type: application/json' -H "X-CSRF-Token: $csrf" \
  -d '{}' "$BASE_URL/api/v1/apj/types-stock/FIFO"
expect_problem 403 "DELETE ressource lecture seule" --max-time 10 -b "$COOKIE" \
  -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-stock/FIFO"

http_request --max-time 10 -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/bons-livraison-client?page=1&pageSize=25"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Lecture APJ_BL_CLIENT_CPL indisponible : HTTP $HTTP_CODE ($(cat "$HTTP_BODY"))"

# --- Métadonnées APJ (administrateur) --------------------------------------

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/metadata"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Métadonnées APJ administrateur : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Métadonnées APJ administrateur"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys

value = json.load(open(sys.argv[1], encoding='utf-8'))
if not isinstance(value, dict) or set(value) != {"resources", "lookups"}:
    raise SystemExit(f"Métadonnées : racine inattendue {sorted(value) if isinstance(value, dict) else value}")
resources = value["resources"]
lookups = value["lookups"]
if not isinstance(resources, dict) or not isinstance(lookups, dict):
    raise SystemExit("Métadonnées : resources et lookups doivent être des objets")

expected_resources = {
    "acte-personne", "actes", "communes", "fokontany", "logements", "mariages",
    "personnes", "residences", "sexes", "types-actes", "types-actes-champs",
    "types-actes-necessaires",
}
expected_lookups = {
    "actes", "communes", "fokontany", "logements", "personnes", "sexes", "types-actes",
}
if not expected_resources.issubset(resources):
    raise SystemExit(f"Métadonnées : ressources de base absentes {sorted(expected_resources - set(resources))}")
if not expected_lookups.issubset(lookups):
    raise SystemExit(f"Métadonnées : lookups de base absents {sorted(expected_lookups - set(lookups))}")
for nom in {"bons-livraison-client", "bons-commande-client", "ventes",
            "factures-fournisseur", "stock-engage", "types-stock"}:
    if nom not in resources:
        raise SystemExit(f"Métadonnées : ressource achat/vente/stock absente : {nom}")

resource_keys = {
    "name", "endpoint", "exposed", "capabilities", "fields", "actions",
    "masterDetail", "relations",
}
field_keys = {
    "name", "type", "readable", "writable", "required", "creationOnly",
    "maxLength", "sortable", "filter", "virtual", "lookup", "choices",
}
capability_keys = {"list", "read", "create", "update", "delete"}
action_keys = {"name", "type"}
relation_keys = {"name", "fields", "linkField"}
lookup_keys = {"name", "valueField", "labelField", "searchFields"}
allowed_types = {"string", "number", "date", "boolean", "geoPoints"}
allowed_filters = {"none", "text", "select", "number", "date", "booleen"}


def est_entier_positif(valeur):
    return isinstance(valeur, int) and not isinstance(valeur, bool) and valeur >= 0


for name, resource in resources.items():
    if not isinstance(resource, dict) or set(resource) != resource_keys:
        raise SystemExit(f"Métadonnées : clés de ressource inattendues pour {name}")
    if resource["name"] != name:
        raise SystemExit(f"Métadonnées : name incohérent pour {name}")
    if resource["endpoint"] != f"/apj/{name}":
        raise SystemExit(f"Métadonnées : endpoint inattendu pour {name} : {resource['endpoint']}")
    if not isinstance(resource["exposed"], bool):
        raise SystemExit(f"Métadonnées : exposed non booléen pour {name}")
    capabilities = resource["capabilities"]
    if not isinstance(capabilities, dict) or set(capabilities) != capability_keys:
        raise SystemExit(f"Métadonnées : capabilities inattendues pour {name}")
    if any(not isinstance(valeur, bool) for valeur in capabilities.values()):
        raise SystemExit(f"Métadonnées : capability non booléenne pour {name}")
    if not isinstance(resource["fields"], list) or not resource["fields"]:
        raise SystemExit(f"Métadonnées : fields absents pour {name}")
    for field in resource["fields"]:
        if not isinstance(field, dict) or set(field) != field_keys:
            raise SystemExit(f"Métadonnées : clés de champ inattendues dans {name}")
        if not isinstance(field["name"], str) or not field["name"]:
            raise SystemExit(f"Métadonnées : nom de champ invalide dans {name}")
        if field["type"] not in allowed_types:
            raise SystemExit(f"Métadonnées : type inconnu pour {name}.{field['name']} : {field['type']}")
        for booleen in ("readable", "writable", "required", "creationOnly", "sortable", "virtual"):
            if not isinstance(field[booleen], bool):
                raise SystemExit(f"Métadonnées : {name}.{field['name']}.{booleen} non booléen")
        if not est_entier_positif(field["maxLength"]):
            raise SystemExit(f"Métadonnées : maxLength invalide pour {name}.{field['name']}")
        if field["filter"] not in allowed_filters:
            raise SystemExit(f"Métadonnées : filtre inconnu pour {name}.{field['name']}")
        if field["lookup"] is not None:
            if not isinstance(field["lookup"], str) or field["lookup"] not in lookups:
                raise SystemExit(f"Métadonnées : lookup inconnu pour {name}.{field['name']}")
        choices = field["choices"]
        if choices is not None:
            if not isinstance(choices, list) or not choices or any(
                    not isinstance(item, (str, int)) or isinstance(item, bool)
                    for item in choices):
                raise SystemExit(f"Métadonnées : choices invalides pour {name}.{field['name']}")
    if not isinstance(resource["actions"], list):
        raise SystemExit(f"Métadonnées : actions non tableau pour {name}")
    for action in resource["actions"]:
        if not isinstance(action, dict) or set(action) != action_keys:
            raise SystemExit(f"Métadonnées : clés d'action inattendues dans {name}")
        if not isinstance(action["name"], str) or not action["name"]:
            raise SystemExit(f"Métadonnées : nom d'action invalide dans {name}")
        if action["type"] not in {"valider", "annuler"}:
            raise SystemExit(f"Métadonnées : type d'action inattendu dans {name} : {action['type']}")
    master_detail = resource["masterDetail"]
    if master_detail is not None:
        if (not isinstance(master_detail, dict)
                or set(master_detail) != {"detailResource", "parentLinkField"}):
            raise SystemExit(f"Métadonnées : masterDetail inattendu pour {name}")
    if not isinstance(resource["relations"], list):
        raise SystemExit(f"Métadonnées : relations non tableau pour {name}")
    for relation in resource["relations"]:
        if not isinstance(relation, dict) or set(relation) != relation_keys:
            raise SystemExit(f"Métadonnées : relation sans clés attendues dans {name}")
        if not isinstance(relation["name"], str) or not relation["name"]:
            raise SystemExit(f"Métadonnées : nom de relation invalide dans {name}")
        if not isinstance(relation["linkField"], str) or not relation["linkField"]:
            raise SystemExit(f"Métadonnées : linkField invalide dans {name}")
        if (not isinstance(relation["fields"], list) or not relation["fields"]
                or any(not isinstance(champ, str) or not champ for champ in relation["fields"])):
            raise SystemExit(f"Métadonnées : champs de relation invalides dans {name}")

for name, lookup in lookups.items():
    if not isinstance(lookup, dict) or set(lookup) != lookup_keys:
        raise SystemExit(f"Métadonnées : clés de lookup inattendues pour {name}")
    if lookup["name"] != name:
        raise SystemExit(f"Métadonnées : name incohérent pour le lookup {name}")
    if not isinstance(lookup["valueField"], str) or not lookup["valueField"]:
        raise SystemExit(f"Métadonnées : valueField invalide pour le lookup {name}")
    if not isinstance(lookup["labelField"], str) or not lookup["labelField"]:
        raise SystemExit(f"Métadonnées : labelField invalide pour le lookup {name}")
    if (not isinstance(lookup["searchFields"], list) or not lookup["searchFields"]
            or any(not isinstance(champ, str) or not champ for champ in lookup["searchFields"])):
        raise SystemExit(f"Métadonnées : searchFields invalides pour le lookup {name}")

capacites_admin = {cle: True for cle in capability_keys}
ressources_lecture_seule = {
    "clients", "fournisseurs", "produits", "categories", "modes-paiement",
    "types-achat", "types-fournisseur", "types-magasin", "types-mvt-stock",
    "types-stock", "unites", "historique-prix", "historique-prix-produits",
    "historique-validations-dmd-achat", "stock-engage", "etat-stock",
    "etat-stock-engage", "etat-stock-avec-engagement", "etat-stock-par-entree",
    "etat-stock-par-entree-fournisseur", "etat-stock-par-entree-standard",
}
for name, resource in resources.items():
    if resource["exposed"] is False:
        if any(resource["capabilities"].values()):
            raise SystemExit(f"Métadonnées : capabilities de {name} doivent être false")
        if resource["actions"]:
            raise SystemExit(f"Métadonnées : actions de {name} doivent être absentes")
    else:
        attendu = dict(capacites_admin)
        if name in ressources_lecture_seule:
            attendu.update({"create": False, "update": False, "delete": False})
        if resource["capabilities"] != attendu:
            raise SystemExit(f"Métadonnées : capabilities admin incorrectes pour {name} : {resource['capabilities']}")

for ressource in ("ventes", "bons-livraison-client", "bons-livraison-fournisseur", "transferts-stock"):
    if {action["name"] for action in resources[ressource]["actions"]} != {"valider", "annuler"}:
        raise SystemExit(f"Métadonnées : actions valider/annuler attendues pour {ressource}")
if resources["stock-engage"]["actions"]:
    raise SystemExit("Métadonnées : stock-engage ne doit pas exposer d'action directe")


def champ(ressource, nom):
    trouves = [item for item in resources[ressource]["fields"] if item["name"] == nom]
    if len(trouves) != 1:
        raise SystemExit(f"Métadonnées : champ {ressource}.{nom} absent ou dupliqué")
    return trouves[0]

for ressource, nom in (("bon-livraison-fournisseur-lignes", "idbc_fille"),
                      ("facture-fournisseur-lignes", "idbcdetail")):
    definition = champ(ressource, nom)
    if not definition["writable"] or definition["lookup"] != "lignes-bons-commande-fournisseur":
        raise SystemExit(f"Métadonnées : liaison {ressource}.{nom} non saisissable via lookup")


nom_commune = champ("communes", "nom")
attendu_nom = {
    "name": "nom", "type": "string", "readable": True, "writable": True,
    "required": True, "creationOnly": False, "maxLength": 255, "sortable": True,
    "filter": "text", "virtual": False, "lookup": None, "choices": None,
}
if nom_commune != attendu_nom:
    raise SystemExit(f"Métadonnées : champ communes.nom incorrect : {nom_commune}")

points_communes = champ("communes", "points")
if resources["communes"]["fields"][-1]["name"] != "points":
    raise SystemExit("Métadonnées : points doit être le dernier champ de communes")
if not (points_communes["type"] == "geoPoints" and points_communes["virtual"] is True
        and points_communes["readable"] is True and points_communes["writable"] is True):
    raise SystemExit(f"Métadonnées : champ communes.points incorrect : {points_communes}")
points_fokontany = champ("fokontany", "points")
if not (points_fokontany["type"] == "geoPoints" and points_fokontany["virtual"] is True
        and points_fokontany["readable"] is True and points_fokontany["writable"] is True):
    raise SystemExit(f"Métadonnées : champ fokontany.points incorrect : {points_fokontany}")
points_logement = champ("logements", "points")
if not (points_logement["type"] == "geoPoints" and points_logement["virtual"] is True
        and points_logement["readable"] is True and points_logement["writable"] is False):
    raise SystemExit(f"Métadonnées : champ logements.points incorrect : {points_logement}")

code_type = champ("types-actes", "id")
if not (code_type["required"] is True and code_type["creationOnly"] is True
        and code_type["maxLength"] == 30):
    raise SystemExit(f"Métadonnées : champ types-actes.id incorrect : {code_type}")
operation = champ("types-actes", "operation")
if operation["choices"] != [
        "NAISSANCE", "DECES", "MARIAGE", "DIVORCE", "RESIDENCE",
        "CERTIFICATION", "LEGALISATION", "DEMENAGEMENT", "CIN", "AUTRE"]:
    raise SystemExit(f"Métadonnées : choix operation incorrects : {operation['choices']}")
if not (operation["filter"] == "select" and operation["required"] is True):
    raise SystemExit(f"Métadonnées : champ types-actes.operation incorrect : {operation}")
nomchamp = champ("types-actes-champs", "nomchamp")
if nomchamp["choices"] != [
        "dateevenement", "idlogement", "idacteprecedent", "idactecible", "designation"]:
    raise SystemExit(f"Métadonnées : choix nomchamp incorrects : {nomchamp['choices']}")

if resources["actes"]["actions"] != [
        {"name": "valider", "type": "valider"},
        {"name": "annuler", "type": "annuler"}]:
    raise SystemExit(f"Métadonnées : actions actes incorrectes : {resources['actes']['actions']}")
if resources["types-actes"]["actions"] != []:
    raise SystemExit(
        "Métadonnées : l'action interne enregistrer ne doit pas être publiée "
        f"pour types-actes : {resources['types-actes']['actions']}")
if any(action["name"] == "enregistrer"
       for resource in resources.values()
       for action in resource["actions"]):
    raise SystemExit("Métadonnées : aucune action enregistrer ne doit être publiée")
if resources["actes"]["masterDetail"] != {
        "detailResource": "acte-personne", "parentLinkField": "idacte"}:
    raise SystemExit(f"Métadonnées : masterDetail actes incorrect : {resources['actes']['masterDetail']}")
if resources["logements"]["relations"] != [{
        "name": "occupants",
        "fields": ["idpersonne", "nom", "prenom", "personne"],
        "linkField": "idlogement"}]:
    raise SystemExit(f"Métadonnées : relations logements incorrectes : {resources['logements']['relations']}")

attendus_lookups = {
    ("actes", "idtypeacte"): "types-actes",
    ("actes", "idcommune"): "communes",
    ("actes", "iddemandeur"): "personnes",
    ("actes", "idlogement"): "logements",
    ("actes", "idacteprecedent"): "actes",
    ("actes", "idactecible"): "actes",
    ("fokontany", "idcommune"): "communes",
    ("logements", "idfokontany"): "fokontany",
    ("logements", "idcommune"): "communes",
    ("types-actes-champs", "idtypeacte"): "types-actes",
    ("acte-personne", "idpersonne"): "personnes",
    ("personnes", "idsexe"): "sexes",
    ("personnes", "idpere"): "personnes",
    ("personnes", "idmere"): "personnes",
    ("mariages", "idconjoint1"): "personnes",
    ("mariages", "idconjoint2"): "personnes",
    ("residences", "idpersonne"): "personnes",
    ("residences", "idlogement"): "logements",
}
for (ressource, nom_champ), lookup in attendus_lookups.items():
    if champ(ressource, nom_champ)["lookup"] != lookup:
        raise SystemExit(
            f"Métadonnées : lookup de {ressource}.{nom_champ} différent de {lookup}")
PY

expect_problem 405 "Métadonnées en POST" \
  -b "$COOKIE" -X POST -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/metadata"
assert_header_equals "Allow" "GET" "Métadonnées en POST"

expect_problem 404 "Ressource inconnue" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/inconnue?page=1&pageSize=25"

# --- CRUD Commune, fiche par id, pagination et PageResult ------------------

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune test API temporaire"}' \
  "$BASE_URL/api/v1/apj/communes"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Commune : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création Commune"
commune_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Commune absent")
print(identifiant)
PY
)"
assert_points '[]' "Points Commune créée sans géométrie"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$commune_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "GET Commune par id : HTTP 200 attendu, reçu $HTTP_CODE"
assert_json_content_type "GET Commune par id"
assert_points '[]' "Points Commune lue sans géométrie"
python3 - "$HTTP_BODY" "$commune_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("id") != sys.argv[2] or value.get("nom") != "Commune test API temporaire":
    raise SystemExit("Fiche Commune par id incorrecte")
if "parent" in value or "details" in value:
    raise SystemExit("Une ressource sans détail ne doit pas être encapsulée")
PY

commune_modified="$(
  curl -sS -b "$COOKIE" -X PUT \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{"nom":"Commune test API modifiee"}' \
    "$BASE_URL/api/v1/apj/communes/$commune_id"
)"
python3 - "$commune_modified" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
if value.get("nom") != "Commune test API modifiee":
    raise SystemExit("Modification Commune impossible")
if value.get("points") != []:
    raise SystemExit("La modification Commune doit exposer points vide sans géométrie")
PY
if [[ "$DB_CHECK" == "1" ]]; then
  assert_history "$commune_id" "Insertion" "commune.Commune" "Trace insertion Commune"
  assert_history "$commune_id" "Modification" "commune.Commune" "Trace modification Commune"
fi

# Champs interdits (dont etat/iduser/classe/nomtable) refusés en création et modification.
expect_problem 400 "Création Commune avec champs interdits" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune interdite","etat":11,"iduser":"999","classe":"commune.Commune","nomtable":"commune"}' \
  "$BASE_URL/api/v1/apj/communes"
for key in etat iduser classe nomtable; do
  assert_error_key "$key" "Création Commune avec champs interdits"
done
expect_problem 400 "Modification Commune avec champs interdits" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune ne doit pas changer","etat":11,"iduser":"999","classe":"commune.Commune","nomtable":"commune"}' \
  "$BASE_URL/api/v1/apj/communes/$commune_id"
for key in etat iduser classe nomtable; do
  assert_error_key "$key" "Modification Commune avec champs interdits"
done
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$commune_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Commune après refus de modification"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("nom") != "Commune test API modifiee":
    raise SystemExit("Une modification refusée a modifié la Commune")
PY

# Liste triée, forme PageResult complète et tailles de page.
http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=id&order=asc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Commune triée asc : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Commune triée asc"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
ids = [row["id"] for row in rows]
if ids != sorted(ids):
    raise SystemExit("Le tri ascendant des communes n'est pas appliqué")
if any(not isinstance(row.get("points"), list) for row in rows):
    raise SystemExit("La liste des communes doit exposer points pour chaque ligne")
PY

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=id&order=desc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Commune triée desc : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Commune triée desc"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
ids = [row["id"] for row in json.load(open(sys.argv[1], encoding='utf-8'))["rows"]]
if ids != sorted(ids, reverse=True):
    raise SystemExit("Le tri descendant des communes n'est pas appliqué")
PY

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=50"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Commune pageSize=50 : HTTP $HTTP_CODE"
assert_page_result 1 50 "Liste Commune pageSize=50"

expect_problem 400 "pageSize hors valeurs autorisées" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=10"

expect_problem 400 "Colonne de tri inconnue" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=nom%20DESC--&order=asc"

expect_problem 400 "Sens de tri invalide" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=nom&order=sideways"

expect_problem 400 "Filtre inconnu" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&unknown=value"

# --- Lookups ---------------------------------------------------------------

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/lookups/communes?q=Ana&limit=5"
[[ "$HTTP_CODE" == "200" ]] || fail "Lookup communes : HTTP $HTTP_CODE"
assert_json_content_type "Lookup communes"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
data = json.load(open(sys.argv[1], encoding='utf-8'))
items = data.get("items")
if not isinstance(items, list) or len(items) > 5:
    raise SystemExit("Le lookup communes doit retourner une liste bornée")
for item in items:
    if not isinstance(item.get("value"), str) or not isinstance(item.get("label"), str):
        raise SystemExit("Le format des items de lookup est invalide")
PY

expect_problem 400 "Lookup q trop court" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/lookups/communes?q=A"

expect_problem 400 "Lookup q absent" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/lookups/communes?limit=5"

expect_problem 400 "Lookup q réservé" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/lookups/communes?q=An%25"

expect_problem 400 "Lookup limit hors bornes" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/lookups/communes?q=Ana&limit=101"

expect_problem 404 "Lookup inconnu" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/lookups/inconnue?q=Ana"

expect_problem 405 "Lookup en POST" -b "$COOKIE" --max-time 6 -X POST \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/lookups/communes?q=Ana"
assert_header_equals "Allow" "GET" "Lookup en POST"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/lookups/sexes?q=Mas&limit=5"
[[ "$HTTP_CODE" == "200" ]] || fail "Lookup sexes : HTTP $HTTP_CODE"
assert_json_content_type "Lookup sexes"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
data = json.load(open(sys.argv[1], encoding='utf-8'))
items = data.get("items")
if not isinstance(items, list) or len(items) > 5:
    raise SystemExit("Le lookup sexes doit retourner une liste bornée")
for item in items:
    if not isinstance(item.get("value"), str) or not isinstance(item.get("label"), str):
        raise SystemExit("Le format des items du lookup sexes est invalide")
if {"value": "SEX_M", "label": "Masculin"} not in items:
    raise SystemExit(f"Le lookup sexes n'expose pas SEX_M/Masculin : {items}")
PY

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/lookups/actes?q=Certification&limit=10"
[[ "$HTTP_CODE" == "200" ]] || fail "Lookup actes : HTTP $HTTP_CODE"
assert_json_content_type "Lookup actes"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
data = json.load(open(sys.argv[1], encoding='utf-8'))
items = data.get("items")
if not isinstance(items, list) or len(items) > 10:
    raise SystemExit("Le lookup actes doit retourner une liste bornée")
for item in items:
    if not isinstance(item.get("value"), str) or not isinstance(item.get("label"), str):
        raise SystemExit("Le format des items du lookup actes est invalide")
acte = next((item for item in items if item["value"] == "ACT005"), None)
if acte is None or acte["label"] != "Copie conforme du diplome CEPE":
    raise SystemExit(f"Le lookup actes n'expose pas ACT005/designation : {items}")
PY

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/lookups/actes?q=residence&limit=10"
[[ "$HTTP_CODE" == "200" ]] || fail "Lookup actes libellé de repli : HTTP $HTTP_CODE"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
data = json.load(open(sys.argv[1], encoding='utf-8'))
items = data.get("items")
if not isinstance(items, list):
    raise SystemExit("Le lookup actes doit retourner une liste")
par_valeur = {item.get("value"): item for item in items if isinstance(item, dict)}
for valeur in ("ACT002", "ACT007"):
    item = par_valeur.get(valeur)
    if item is None or not isinstance(item.get("label"), str) or not item["label"]:
        raise SystemExit(f"Le lookup actes n'expose pas {valeur} : {items}")
    if not item["label"].startswith("Certificat de residence"):
        raise SystemExit(f"Libellé de repli inattendu pour {valeur} : {item['label']!r}")
PY

# --- Fokontany : fiche par id et référence bloquant la suppression Commune --

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idcommune\":\"$commune_id\",\"nom\":\"Fokontany test API temporaire\"}" \
  "$BASE_URL/api/v1/apj/fokontany"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Fokontany : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
fokontany_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Fokontany absent")
print(identifiant)
PY
)"
assert_points '[]' "Points Fokontany créé sans géométrie"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/fokontany/$fokontany_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "GET Fokontany par id : HTTP 200 attendu, reçu $HTTP_CODE"
assert_json_content_type "GET Fokontany par id"
assert_points '[]' "Points Fokontany lu sans géométrie"
python3 - "$HTTP_BODY" "$fokontany_id" "$commune_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("id") != sys.argv[2] or value.get("idcommune") != sys.argv[3]:
    raise SystemExit("Fiche Fokontany par id incorrecte")
if value.get("nom") != "Fokontany test API temporaire":
    raise SystemExit("Nom Fokontany par id incorrect")
if not isinstance(value.get("communelib"), str) or value.get("nombrelogements") != 0:
    raise SystemExit("Champs de lecture Fokontany manquants")
PY

expect_problem 409 "Suppression Commune référencée" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/communes/$commune_id"
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$commune_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Une suppression refusée de Commune ne doit pas supprimer la commune"

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/fokontany/$fokontany_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Fokontany temporaire : HTTP 204 attendu, reçu $HTTP_CODE"
fokontany_id_supprime="$fokontany_id"
fokontany_id=""
expect_problem 404 "Fokontany supprimé introuvable" -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/fokontany/$fokontany_id_supprime"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/fokontany?page=1&pageSize=25&idcommune=COM001"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Fokontany filtrée : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Fokontany filtrée"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
if not rows or any(row.get("idcommune") != "COM001" for row in rows):
    raise SystemExit("Le filtre select exact Fokontany ne fonctionne pas")
if any(not isinstance(row.get("points"), list) for row in rows):
    raise SystemExit("La liste des fokontany doit exposer points pour chaque ligne")
PY

# --- Acte maître/détail : création, lecture, erreurs indexées et rollback --

expect_problem 400 "Création Acte avec champs interdits" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"idtypeacte":"AUTRE","idcommune":"COM001","iddemandeur":"PER001","dateacte":"2026-12-25","dateevenement":null,"idlogement":null,"designation":"Acte interdit","etat":11,"iduser":"999","classe":"commune.Acte","nomtable":"acte"},"lignesAjoutees":[{"idpersonne":"PER001"}],"lignesModifiees":[],"lignesSupprimees":[]}' \
  "$BASE_URL/api/v1/apj/actes/actions/save-with-details"
for key in etat iduser classe nomtable; do
  assert_error_key "$key" "Création Acte avec champs interdits"
done

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail temporaire" '[{"idpersonne":"PER001"}]')" \
  "$BASE_URL/api/v1/apj/actes/actions/save-with-details"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création maître/détail : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
acte_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = (value.get("parent") or {}).get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Acte absent")
print(identifiant)
PY
)"
python3 - "$HTTP_BODY" "$admin_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
parent = value.get("parent") or {}
if parent.get("etat") != 1:
    raise SystemExit("L'état initial de l'Acte doit être 1")
if parent.get("iduser") != sys.argv[2]:
    raise SystemExit("L'iduser initial de l'Acte doit être l'utilisateur connecté")
if parent.get("dateevenement") is not None:
    raise SystemExit(f"Une date d'événement vide doit être enregistrée comme nulle : {parent.get('dateevenement')!r}")
details = value.get("details")
if not isinstance(details, list) or not details:
    raise SystemExit("Création maître/détail sans ligne")
if not any(d.get("idpersonne") == "PER001" for d in details):
    raise SystemExit("Ligne PER001 absente de la création maître/détail")
PY

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/actes/$acte_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "GET Acte par id : HTTP 200 attendu, reçu $HTTP_CODE"
assert_json_content_type "GET Acte par id"
python3 - "$HTTP_BODY" "$acte_id" "$admin_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if set(value) != {"parent", "details"}:
    raise SystemExit(f"Fiche maître/détail inattendue : {sorted(value)}")
parent = value["parent"]
if parent.get("id") != sys.argv[2]:
    raise SystemExit("Identifiant du parent maître/détail incorrect")
if parent.get("etat") != 1 or parent.get("iduser") != sys.argv[3]:
    raise SystemExit("Etat/iduser du parent maître/détail incorrects")
if not isinstance(value.get("details"), list) or not value["details"]:
    raise SystemExit("Détails maître/détail absents")
PY

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"idtypeacte":"AUTRE","idcommune":"COM001","iddemandeur":"PER001","dateacte":"2026-12-25","dateevenement":"2026-12-30","idlogement":null,"idacteprecedent":"ACT001","idactecible":"ACT001","designation":"Champs non configures"},"lignesAjoutees":[{"idpersonne":"PER001"}],"lignesModifiees":[],"lignesSupprimees":[]}' \
  "$BASE_URL/api/v1/apj/actes/actions/save-with-details"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Acte avec champs spécifiques non configurés : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
acte_filtre_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
parent = value.get("parent") or {}
for champ in ("dateevenement", "idacteprecedent", "idactecible"):
    if parent.get(champ) is not None:
        raise SystemExit(f"Le champ non configuré {champ} doit être effacé : {parent.get(champ)!r}")
if parent.get("designation") != "Champs non configures":
    raise SystemExit("Le champ configuré designation doit être conservé")
identifiant = parent.get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Acte filtré absent")
print(identifiant)
PY
)"
http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/actes/$acte_filtre_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Acte filtré : HTTP 204 attendu, reçu $HTTP_CODE"
if [[ "$DB_CHECK" == "1" ]]; then
  etat_iduser="$(sql_scalar "SELECT ETAT || '|' || IDUSER FROM ACTE WHERE ID='$acte_id';")"
  [[ "$etat_iduser" == "1|$admin_id" ]] ||
    fail "Acte en base : etat|iduser attendu 1|$admin_id, trouvé '$etat_iduser'"
  assert_history "$acte_id" "Insertion" "commune.Acte" "Trace insertion Acte"
fi

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/actes?page=1&pageSize=25&idtypeacte=AUTRE&dateacte=2026-12-25&montant=0&sort=dateacte&order=desc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Actes filtrée : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Actes filtrée"
python3 - "$HTTP_BODY" "$acte_id" <<'PY'
import json
import sys
ids = [row["id"] for row in json.load(open(sys.argv[1], encoding='utf-8'))["rows"]]
if sys.argv[2] not in ids:
    raise SystemExit("Les filtres Acte type/date/nombre n'incluent pas l'acte créé")
PY

expect_problem 400 "Filtre date Acte invalide" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/actes?page=1&pageSize=25&dateacte=25-12-2026"
assert_error_key "dateacte" "Filtre date Acte invalide"
expect_problem 400 "Filtre nombre Acte invalide" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/actes?page=1&pageSize=25&montant=NaN"
assert_error_key "montant" "Filtre nombre Acte invalide"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '[{"idpersonne":"PER002"}]')" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification maître/détail : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
lines_info="$(python3 - "$HTTP_BODY" "$admin_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
parent = value.get("parent") or {}
if parent.get("designation") != "Test API maître-détail modifié":
    raise SystemExit("Modification maître/détail du parent non appliquée")
if parent.get("etat") != 1 or parent.get("iduser") != sys.argv[2]:
    raise SystemExit("Etat/iduser modifiés après save-with-details")
details = value.get("details")
if not isinstance(details, list):
    raise SystemExit("Détails maître/détail absents")
by_person = {d.get("idpersonne"): d.get("id") for d in details}
if "PER001" not in by_person or "PER002" not in by_person:
    raise SystemExit("Ajout de ligne maître/détail non appliqué")
print(by_person["PER001"])
print(by_person["PER002"])
PY
)"
line_per001_id="$(printf '%s\n' "$lines_info" | sed -n '1p')"
line_per002_id="$(printf '%s\n' "$lines_info" | sed -n '2p')"
[[ "$line_per001_id" =~ ^[A-Za-z0-9-]+$ && "$line_per002_id" =~ ^[A-Za-z0-9-]+$ ]] ||
  fail "Identifiants des lignes maître/détail introuvables"
if [[ "$DB_CHECK" == "1" ]]; then
  assert_history "$acte_id" "Modification" "commune.Acte" "Trace modification Acte"
  assert_history "$line_per002_id" "Insertion" "" "Trace insertion ligne PER002"
fi

expect_problem 400 "Modification Acte avec champs interdits" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"idtypeacte":"AUTRE","idcommune":"COM001","iddemandeur":"PER001","dateacte":"2026-12-25","dateevenement":null,"idlogement":null,"designation":"Ne doit pas changer","etat":11,"iduser":"999","classe":"commune.Acte","nomtable":"acte"},"lignesAjoutees":[],"lignesModifiees":[],"lignesSupprimees":[]}' \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
for key in etat iduser classe nomtable; do
  assert_error_key "$key" "Modification Acte avec champs interdits"
done
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/actes/$acte_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Acte après refus de modification"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if (value.get("parent") or {}).get("designation") != "Test API maître-détail modifié":
    raise SystemExit("Une modification refusée a modifié l'Acte")
PY

# Erreurs de ligne indexées : ajout, modification, doublons, structure, appartenance.
expect_problem 400 "Ajout ligne personne inexistante" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '[{"idpersonne":"PER_INCONNU"}]')" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesAjoutees[0].idpersonne" "Ajout ligne personne inexistante"

expect_problem 400 "Modification ligne personne inexistante" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '[]' "[{\"id\":\"$line_per001_id\",\"idpersonne\":\"PER_INCONNU\"}]")" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesModifiees[0].idpersonne" "Modification ligne personne inexistante"

expect_problem 400 "Doublon de lignes ajoutées" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '[{"idpersonne":"PER003"},{"idpersonne":"PER003"}]')" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesAjoutees[1].idpersonne" "Doublon de lignes ajoutées"

expect_problem 400 "Doublon en base" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '[]' "[{\"id\":\"$line_per001_id\",\"idpersonne\":\"PER002\"}]")" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesModifiees[0].idpersonne" "Doublon en base"

expect_problem 400 "Ligne maître/détail étrangère en modification" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"idtypeacte":"AUTRE","idcommune":"COM001","iddemandeur":"PER001","dateacte":"2026-12-25","dateevenement":null,"idlogement":null,"designation":"Test API maître-détail modifié"},"lignesAjoutees":[],"lignesModifiees":[{"id":"APE999","idpersonne":"PER002"}],"lignesSupprimees":[]}' \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesModifiees[0]" "Ligne maître/détail étrangère en modification"

expect_problem 400 "Ligne ajoutée non objet" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '["PER001"]')" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesAjoutees[0]" "Ligne ajoutée non objet"

expect_problem 400 "Ligne modifiée non objet" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '[]' '["x"]')" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesModifiees[0]" "Ligne modifiée non objet"

expect_problem 400 "Ligne supprimée non chaîne" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '[]' '[]' '[123]')" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesSupprimees[0]" "Ligne supprimée non chaîne"

expect_problem 400 "Ligne supprimée étrangère" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail modifié" '[]' '[]' '["APE999"]')" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesSupprimees[0]" "Ligne supprimée étrangère"

# Échec sur une ligne ajoutée tardive après suppression d'une ligne existante :
# la transaction doit être annulée intégralement (parent, suppression, ajouts).
expect_problem 400 "Rollback maître/détail sur ligne tardive invalide" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "DOIT PAS ETRE APPLIQUE" '[{"idpersonne":"PER003"},{"idpersonne":"PER_INCONNU"}]' '[]' "[\"$line_per001_id\"]")" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
assert_error_key "lignesAjoutees[1].idpersonne" "Rollback maître/détail"
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/actes/$acte_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Acte après rollback"
python3 - "$HTTP_BODY" "$line_per001_id" "$line_per002_id" "$admin_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
parent = value.get("parent") or {}
if parent.get("designation") != "Test API maître-détail modifié":
    raise SystemExit("Le parent a été modifié malgré le rollback")
if parent.get("etat") != 1 or parent.get("iduser") != sys.argv[4]:
    raise SystemExit("Etat/iduser du parent modifiés malgré le rollback")
details = value.get("details") or []
if len(details) != 2:
    raise SystemExit(f"Rollback : 2 lignes attendues, trouvé {len(details)}")
mapping = {d.get("id"): d.get("idpersonne") for d in details}
if mapping != {sys.argv[2]: "PER001", sys.argv[3]: "PER002"}:
    raise SystemExit(f"Rollback : lignes inattendues {mapping}")
PY
if [[ "$DB_CHECK" == "1" ]]; then
  count_children="$(sql_scalar "SELECT COUNT(*) FROM ACTE_PERSONNE WHERE IDACTE='$acte_id';")"
  [[ "$count_children" == "2" ]] ||
    fail "Rollback SQL : 2 lignes ActePersonne attendues, trouvé '$count_children'"
  etat_iduser="$(sql_scalar "SELECT ETAT || '|' || IDUSER FROM ACTE WHERE ID='$acte_id';")"
  [[ "$etat_iduser" == "1|$admin_id" ]] ||
    fail "Rollback SQL : etat|iduser attendu 1|$admin_id, trouvé '$etat_iduser'"
  existing_line="$(sql_scalar "SELECT COUNT(*) FROM ACTE_PERSONNE WHERE ID='$line_per001_id' AND IDACTE='$acte_id';")"
  [[ "$existing_line" == "1" ]] ||
    fail "Rollback SQL : la suppression de ligne n'a pas été annulée"
fi

# Actions explicites.
expect_problem 404 "Action inconnue" -b "$COOKIE" --max-time 6 -X POST \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/inconnue"

expect_problem 405 "Action en GET" -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/valider"

http_request -b "$COOKIE" -X POST \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/annuler"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Action annuler : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
parent = value.get("parent") or {}
if parent.get("etat") != 0:
    raise SystemExit("L'action annuler doit positionner l'état à 0")
if not isinstance(value.get("details"), list):
    raise SystemExit("L'action doit retourner le détail maître/détail")
PY

expect_problem 400 "Valider un acte annulé" -b "$COOKIE" --max-time 6 -X POST \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/valider"
assert_error_key "etat" "Valider un acte annulé"

if [[ "$DB_CHECK" == "1" ]]; then
  http_request -b "$COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d "$(build_acte_payload "Test API validation temporaire" '[{"idpersonne":"PER001"}]')" \
    "$BASE_URL/api/v1/apj/actes/actions/save-with-details"
  [[ "$HTTP_CODE" == "201" ]] ||
    fail "Création Acte à valider : HTTP 201 attendu, reçu $HTTP_CODE"
  acte_valide_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = (value.get("parent") or {}).get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Acte à valider absent")
print(identifiant)
PY
)"
  http_request -b "$COOKIE" -X POST \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/actes/$acte_valide_id/actions/valider"
  [[ "$HTTP_CODE" == "200" ]] ||
    fail "Action valider : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
  python3 - "$HTTP_BODY" "$admin_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
parent = value.get("parent") or {}
if parent.get("etat") != 11:
    raise SystemExit("L'action valider doit positionner l'état à 11")
if parent.get("iduser") != sys.argv[2]:
    raise SystemExit("L'action valider ne doit pas changer l'iduser courant")
if not isinstance(value.get("details"), list) or not value["details"]:
    raise SystemExit("L'action valider doit retourner le détail maître/détail")
PY
  etat_iduser="$(sql_scalar "SELECT ETAT || '|' || IDUSER FROM ACTE WHERE ID='$acte_valide_id';")"
  [[ "$etat_iduser" == "11|$admin_id" ]] ||
    fail "Acte validé en base : etat|iduser attendu 11|$admin_id, trouvé '$etat_iduser'"
  assert_history "$acte_valide_id" "Validation" "commune.Acte" "Trace validation Acte"
  expect_problem 409 "Suppression Acte validé" \
    -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/actes/$acte_valide_id"
  http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/actes/$acte_valide_id"
  [[ "$HTTP_CODE" == "200" ]] ||
    fail "Un refus de suppression ne doit pas supprimer l'Acte validé"
  sql_cleanup_acte "$acte_valide_id"
  reste="$(sql_scalar "SELECT COUNT(*) FROM ACTE WHERE ID='$acte_valide_id';")"
  [[ "$reste" == "0" ]] ||
    fail "Nettoyage SQL de l'Acte validé incomplet"
  acte_valide_id=""
else
  echo "SKIP: action valider réussie, traces et nettoyage SQL (définir APJ_TEST_ORACLE_CONTAINER=oracle)"
fi

# --- Logement : lecture, filtres, coordonnées 0 par défaut, refus de rôle --

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{
    "idfokontany":"FOK001",
    "nom":"Logement test API temporaire",
    "longitude":null,
    "latitude":null
  }' \
  "$BASE_URL/api/v1/apj/logements"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Logement : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
logement_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Logement absent")
if value.get("longitude") != 0 or value.get("latitude") != 0:
    raise SystemExit("Les coordonnées Logement absentes/nulles doivent valoir 0")
print(identifiant)
PY
)"
assert_points '[{"longitude":0,"latitude":0}]' "Points Logement créé à 0"
if [[ "$DB_CHECK" == "1" ]]; then
  coordonnees_creation="$(sql_scalar "SELECT CASE WHEN LONGITUDE = 0 AND LATITUDE = 0 THEN '0|0' ELSE NVL(TO_CHAR(LONGITUDE),'NULL') || '|' || NVL(TO_CHAR(LATITUDE),'NULL') END FROM LOGEMENT WHERE ID='$logement_id';")"
  [[ "$coordonnees_creation" == "0|0" ]] ||
    fail "Coordonnées Logement créées en base : 0|0 attendu, trouvé '$coordonnees_creation'"
fi

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/logements/$logement_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "GET Logement par id : HTTP 200 attendu, reçu $HTTP_CODE"
assert_json_content_type "GET Logement par id"
assert_points '[{"longitude":0,"latitude":0}]' "Points Logement lu à 0"
python3 - "$HTTP_BODY" "$logement_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("id") != sys.argv[2]:
    raise SystemExit("Fiche Logement par id incorrecte")
if value.get("nombrepersonnes") != 0:
    raise SystemExit("La fiche Logement doit exposer le nombre d'occupants actuels")
if value.get("occupants") != []:
    raise SystemExit("La fiche Logement doit exposer une liste vide sans occupant")
PY

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/logements?page=1&pageSize=25&idfokontany=FOK001&nombrepersonnes=0&sort=nombrepersonnes&order=asc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Logements filtrée : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Logements filtrée"
python3 - "$HTTP_BODY" "$logement_id" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
ids = [row["id"] for row in rows]
if sys.argv[2] not in ids:
    raise SystemExit("Le filtre numérique Logement n'inclut pas le logement créé")
for row in rows:
    if not isinstance(row.get("points"), list) or len(row["points"]) != 1:
        raise SystemExit("La liste des logements doit exposer un point par ligne")
created = next(row for row in rows if row["id"] == sys.argv[2])
if created["points"] != [{"longitude": 0, "latitude": 0}]:
    raise SystemExit("Le logement créé doit exposer son point à 0 dans la liste")
PY

expect_problem 400 "Longitude Logement hors limites" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{
    "idfokontany":"FOK001",
    "nom":"Logement test API invalide",
    "longitude":181,
    "latitude":-18.9
  }' \
  "$BASE_URL/api/v1/apj/logements/$logement_id"
assert_error_key "longitude" "Longitude Logement hors limites"

# Champs interdits sur Logement + absence de création.
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/logements?page=1&pageSize=25"
[[ "$HTTP_CODE" == "200" ]] || fail "Total Logements avant champ interdit"
total_logements_avant="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1], encoding="utf-8"))["total"])' "$HTTP_BODY")"
expect_problem 400 "Création Logement avec champs interdits" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"idfokontany":"FOK001","nom":"Logement interdit","longitude":null,"latitude":null,"etat":11,"iduser":"999","classe":"commune.Logement","nomtable":"logement"}' \
  "$BASE_URL/api/v1/apj/logements"
for key in etat iduser classe nomtable; do
  assert_error_key "$key" "Création Logement avec champs interdits"
done
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/logements?page=1&pageSize=25"
[[ "$HTTP_CODE" == "200" ]] || fail "Total Logements après champ interdit"
total_logements_apres="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1], encoding="utf-8"))["total"])' "$HTTP_BODY")"
[[ "$total_logements_avant" == "$total_logements_apres" ]] ||
  fail "Un Logement a été créé malgré les champs interdits"

expect_problem 400 "Modification Logement avec champs interdits" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"idfokontany":"FOK001","nom":"Ne doit pas changer","longitude":null,"latitude":null,"etat":11,"iduser":"999","classe":"commune.Logement","nomtable":"logement"}' \
  "$BASE_URL/api/v1/apj/logements/$logement_id"
for key in etat iduser classe nomtable; do
  assert_error_key "$key" "Modification Logement avec champs interdits"
done

if [[ -n "${APJ_TEST_DENIED_USER:-}" || -n "${APJ_TEST_DENIED_PASSWORD:-}" ]]; then
  [[ -n "${APJ_TEST_DENIED_USER:-}" && -n "${APJ_TEST_DENIED_PASSWORD:-}" ]] ||
    fail "APJ_TEST_DENIED_USER et APJ_TEST_DENIED_PASSWORD doivent être définis ensemble"
  DENIED_COOKIE="$TMP/denied.cookie"
  denied_payload="$(python3 - "$APJ_TEST_DENIED_USER" "$APJ_TEST_DENIED_PASSWORD" <<'PY'
import json
import sys
print(json.dumps({"identifiant": sys.argv[1], "motdepasse": sys.argv[2]}))
PY
)"
  http_request --max-time 10 -c "$DENIED_COOKIE" \
    -H 'Content-Type: application/json' \
    -d "$denied_payload" \
    "$BASE_URL/api/v1/auth/login"
  [[ "$HTTP_CODE" == "200" ]] ||
    fail "Connexion du compte de test refusé impossible (HTTP $HTTP_CODE)"
  denied_login="$(cat "$HTTP_BODY")"
  denied_info="$(python3 - "$denied_login" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
token = value.get("csrfToken")
uid = str(value.get("id") or "")
if not token:
    raise SystemExit("Jeton CSRF absent pour le compte de test refusé")
if not value.get("roles"):
    raise SystemExit("Le compte doit avoir des règles ACTIONROLE pour tester un refus explicite")
if value.get("superutilisateur"):
    raise SystemExit("Le compte de test refusé ne peut pas être superutilisateur")
if not uid.isdigit():
    raise SystemExit("Identifiant du compte de test refusé invalide")
print(uid)
print(token)
PY
)"
  denied_user_id="$(printf '%s\n' "$denied_info" | sed -n '1p')"
  denied_csrf="$(printf '%s\n' "$denied_info" | sed -n '2p')"

  # --- Métadonnées APJ (compte à droits restreints) ------------------------

  http_request --max-time 10 -b "$DENIED_COOKIE" "$BASE_URL/api/v1/apj/metadata"
  [[ "$HTTP_CODE" == "200" ]] ||
    fail "Métadonnées APJ compte refusé : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
  assert_json_content_type "Métadonnées APJ compte refusé"
  python3 - "$HTTP_BODY" <<'PY'
import json
import sys

value = json.load(open(sys.argv[1], encoding='utf-8'))
resources = value.get("resources")
required = {"acte-personne", "actes", "communes", "fokontany", "logements",
            "personnes", "bons-livraison-client", "ventes", "stock-engage"}
if not isinstance(resources, dict) or not required.issubset(resources):
    raise SystemExit("Métadonnées compte refusé : ressources de base absentes")
capacites_lecture = {"list": True, "read": True, "create": False, "update": False, "delete": False}
for name, resource in resources.items():
    capabilities = resource.get("capabilities")
    if resource.get("exposed") is False:
        if capabilities != {"list": False, "read": False, "create": False,
                            "update": False, "delete": False}:
            raise SystemExit(
                f"Métadonnées compte refusé : capabilities {name} incorrectes : {capabilities}")
        if resource.get("actions") != []:
            raise SystemExit(f"Métadonnées compte refusé : actions {name} doivent être vides")
        continue
    if resource.get("exposed") is not True:
        raise SystemExit(f"Métadonnées compte refusé : {name} doit être exposée")
    attendu = dict(capacites_lecture)
    if name == "logements":
        attendu = {"list": True, "read": True, "create": True, "update": True, "delete": False}
    if capabilities != attendu:
        raise SystemExit(
            f"Métadonnées compte refusé : capabilities incorrectes pour {name} : {capabilities}")
    if resource.get("actions") != []:
        raise SystemExit(
            f"Métadonnées compte refusé : actions inattendues pour {name} : {resource.get('actions')}")
if resources["actes"]["actions"] != []:
    raise SystemExit("Métadonnées compte refusé : les actions d'Acte doivent être absentes")
PY

  # Le compte refusé a le droit d'insérer et modifier un Logement, pas de le supprimer.
  http_request --max-time 10 -b "$DENIED_COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $denied_csrf" \
    -d '{"idfokontany":"FOK001","nom":"Logement denied temporaire","longitude":null,"latitude":null}' \
    "$BASE_URL/api/v1/apj/logements"
  [[ "$HTTP_CODE" == "201" ]] ||
    fail "Insertion Logement autorisée pour le rôle de test : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
  denied_logement_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Logement du compte refusé absent")
print(identifiant)
PY
)"
  assert_points '[{"longitude":0,"latitude":0}]' "Points Logement créé par compte refusé"

  http_request --max-time 10 -b "$DENIED_COOKIE" -X PUT \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $denied_csrf" \
    -d '{"idfokontany":"FOK001","nom":"Logement denied modifie","longitude":null,"latitude":null}' \
    "$BASE_URL/api/v1/apj/logements/$denied_logement_id"
  [[ "$HTTP_CODE" == "200" ]] ||
    fail "Modification Logement autorisée pour le rôle de test : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
  python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("nom") != "Logement denied modifie":
    raise SystemExit("Modification Logement autorisée non appliquée")
if value.get("longitude") != 0 or value.get("latitude") != 0:
    raise SystemExit("Les coordonnées à 0 doivent être préservées pour le rôle de test")
if value.get("points") != [{"longitude": 0, "latitude": 0}]:
    raise SystemExit("Les points du Logement doivent être exposés après modification")
PY
  if [[ "$DB_CHECK" == "1" ]]; then
    assert_history "$denied_logement_id" "Insertion" "commune.Logement" \
      "Trace insertion Logement compte refusé" "$denied_user_id"
    assert_history "$denied_logement_id" "Modification" "commune.Logement" \
      "Trace modification Logement compte refusé" "$denied_user_id"
  fi

  expect_problem 403 "Suppression Logement du compte refusé" \
    --max-time 10 -b "$DENIED_COOKIE" -X DELETE \
    -H "X-CSRF-Token: $denied_csrf" \
    "$BASE_URL/api/v1/apj/logements/$denied_logement_id"
  http_request --max-time 10 -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/logements/$denied_logement_id"
  [[ "$HTTP_CODE" == "200" ]] ||
    fail "Un refus de suppression ne doit pas supprimer le Logement du compte refusé"
  if [[ "$DB_CHECK" == "1" ]]; then
    suppressions_refuse="$(sql_scalar "SELECT COUNT(*) FROM HISTORIQUE WHERE REFOBJET='$denied_logement_id' AND ACTION LIKE 'Suppression%';")"
    [[ "$suppressions_refuse" == "0" ]] ||
      fail "Une suppression refusée a créé une trace de suppression"
  fi

  expect_problem 403 "Suppression Logement administrateur refusée au compte refusé" \
    --max-time 10 -b "$DENIED_COOKIE" -X DELETE \
    -H "X-CSRF-Token: $denied_csrf" \
    "$BASE_URL/api/v1/apj/logements/$logement_id"
  http_request --max-time 10 -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/logements/$logement_id"
  [[ "$HTTP_CODE" == "200" ]] ||
    fail "Un refus de suppression ne doit pas supprimer le Logement temporaire"

  expect_problem 403 "Création Commune refusée au compte refusé" \
    --max-time 10 -b "$DENIED_COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $denied_csrf" \
    -d '{"nom":"Commune interdite par role"}' \
    "$BASE_URL/api/v1/apj/communes"

  http_request -b "$COOKIE" -X DELETE \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/logements/$denied_logement_id"
  [[ "$HTTP_CODE" == "204" ]] ||
    fail "Suppression administrateur du Logement du compte refusé : HTTP 204 attendu, reçu $HTTP_CODE"
  if [[ "$DB_CHECK" == "1" ]]; then
    assert_history "$denied_logement_id" "Suppression" "commune.Logement" \
      "Trace suppression Logement compte refusé"
  fi
  denied_logement_id=""
  rm -f "$DENIED_COOKIE"
  DENIED_COOKIE=""
else
  echo "SKIP: test de refus de rôle (définir APJ_TEST_DENIED_USER et APJ_TEST_DENIED_PASSWORD)"
fi

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{
    "idfokontany":"FOK001",
    "nom":"Logement test API modifie temporairement",
    "longitude":null,
    "latitude":null
  }' \
  "$BASE_URL/api/v1/apj/logements/$logement_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification Logement : HTTP 200 attendu, reçu $HTTP_CODE"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("nom") != "Logement test API modifie temporairement":
    raise SystemExit("Modification Logement impossible")
if value.get("longitude") != 0 or value.get("latitude") != 0:
    raise SystemExit("La modification doit laisser les coordonnées nulles à 0")
if value.get("points") != [{"longitude": 0, "latitude": 0}]:
    raise SystemExit("La modification Logement doit exposer points à 0")
PY
# Relire la fiche : le nom modifié est exposé.
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/logements/$logement_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Logement modifié"
python3 - "$HTTP_BODY" "$logement_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("id") != sys.argv[2]:
    raise SystemExit("Fiche Logement relue incorrecte")
if value.get("nom") != "Logement test API modifie temporairement":
    raise SystemExit("Modification Logement impossible")
if value.get("points") != [{"longitude": 0, "latitude": 0}]:
    raise SystemExit("La fiche Logement relue doit exposer points à 0")
PY
if [[ "$DB_CHECK" == "1" ]]; then
  coordonnees="$(sql_scalar "SELECT CASE WHEN LONGITUDE = 0 AND LATITUDE = 0 THEN '0|0' ELSE NVL(TO_CHAR(LONGITUDE),'NULL') || '|' || NVL(TO_CHAR(LATITUDE),'NULL') END FROM LOGEMENT WHERE ID='$logement_id';")"
  [[ "$coordonnees" == "0|0" ]] ||
    fail "Coordonnées Logement en base : 0|0 attendu, trouvé '$coordonnees'"
fi
if [[ "$DB_CHECK" == "1" ]]; then
  assert_history "$logement_id" "Insertion" "commune.Logement" "Trace insertion Logement"
  assert_history "$logement_id" "Modification" "commune.Logement" "Trace modification Logement"
fi

# --- Référence Logement -> Acte, suppression brouillon avec enfants ---------

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "$(build_acte_payload "Test API maître-détail lié au logement" '[]' '[]' '[]' "\"$logement_id\"")" \
  "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Liaison Acte au Logement : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
python3 - "$HTTP_BODY" "$logement_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
parent = value.get("parent") or {}
if parent.get("idlogement") != sys.argv[2]:
    raise SystemExit("L'Acte n'est pas lié au Logement temporaire")
if len(value.get("details") or []) != 2:
    raise SystemExit("La mise à jour du parent ne doit pas supprimer les lignes")
PY

expect_problem 409 "Suppression Logement référencé par un Acte" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/logements/$logement_id"
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/logements/$logement_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Une suppression refusée de Logement ne doit pas supprimer le logement"

deleted_acte_id="$acte_id"
http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/actes/$deleted_acte_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression brouillon Acte avec enfants : HTTP 204 attendu, reçu $HTTP_CODE"
acte_id=""
expect_problem 404 "Acte supprimé introuvable" -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/actes/$deleted_acte_id"
if [[ "$DB_CHECK" == "1" ]]; then
  enfants_restants="$(sql_scalar "SELECT COUNT(*) FROM ACTE_PERSONNE WHERE IDACTE='$deleted_acte_id';")"
  [[ "$enfants_restants" == "0" ]] ||
    fail "Suppression Acte brouillon : lignes enfants restantes='$enfants_restants'"
  assert_history "$deleted_acte_id" "Suppression" "commune.Acte" "Trace suppression Acte"
  assert_history "$line_per001_id" "Suppression" "commune.ActePersonne" \
    "Trace suppression ligne PER001"
  assert_history "$line_per002_id" "Suppression" "commune.ActePersonne" \
    "Trace suppression ligne PER002"
fi

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/logements/$logement_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Logement après Acte : HTTP 204 attendu, reçu $HTTP_CODE"
deleted_logement_id="$logement_id"
logement_id=""
expect_problem 404 "Logement supprimé introuvable" -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/logements/$deleted_logement_id"
if [[ "$DB_CHECK" == "1" ]]; then
  assert_history "$deleted_logement_id" "Suppression" "commune.Logement" \
    "Trace suppression Logement"
fi

# --- Contrôles controlerDelete sur les données de démonstration ------------

expect_problem 409 "Suppression Commune de démonstration référencée" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/communes/COM001"
expect_problem 409 "Suppression Fokontany de démonstration référencé" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/fokontany/FOK001"
expect_problem 409 "Suppression Logement de démonstration référencé" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/logements/LOG001"
expect_problem 409 "Suppression Acte de démonstration validé" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/actes/ACT001"
for chemin in communes/COM001 fokontany/FOK001 logements/LOG001 actes/ACT001; do
  code="$(status_for -b "$COOKIE" "$BASE_URL/api/v1/apj/$chemin")"
  [[ "$code" == "200" ]] ||
    fail "Une suppression refusée a supprimé la donnée de démonstration $chemin (HTTP $code)"
done

# --- Fiches par id inexistantes et suppression finale de la Commune --------

for ressource in communes fokontany logements actes; do
  expect_problem 404 "Fiche $ressource inexistante" -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/$ressource/INCONNU999"
done

deleted_commune_id="$commune_id"
http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/communes/$deleted_commune_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Commune temporaire : HTTP 204 attendu, reçu $HTTP_CODE"
commune_id=""
expect_problem 404 "Commune supprimée introuvable" -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/communes/$deleted_commune_id"
if [[ "$DB_CHECK" == "1" ]]; then
  assert_history "$deleted_commune_id" "Suppression" "commune.Commune" \
    "Trace suppression Commune"
fi

# --- Points géographiques des données de démonstration ---------------------

expected_com001='[{"longitude":47.5,"latitude":-18.95},{"longitude":47.55,"latitude":-18.95},{"longitude":47.55,"latitude":-18.9},{"longitude":47.5,"latitude":-18.9},{"longitude":47.5,"latitude":-18.95}]'
expected_fok001='[{"longitude":47.5,"latitude":-18.95},{"longitude":47.525,"latitude":-18.95},{"longitude":47.525,"latitude":-18.9},{"longitude":47.5,"latitude":-18.9},{"longitude":47.5,"latitude":-18.95}]'
expected_log001='[{"longitude":47.51,"latitude":-18.93}]'

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/COM001"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Commune de démonstration : HTTP $HTTP_CODE"
assert_json_content_type "GET Commune de démonstration"
assert_points "$expected_com001" "Points Commune de démonstration"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=id&order=asc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Communes points : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Communes points"
python3 - "$HTTP_BODY" "$expected_com001" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
row = next((r for r in rows if r.get("id") == "COM001"), None)
if row is None or row.get("points") != json.loads(sys.argv[2]):
    raise SystemExit("Les points de COM001 sont absents ou incorrects dans la liste")
PY

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/fokontany/FOK001"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Fokontany de démonstration : HTTP $HTTP_CODE"
assert_json_content_type "GET Fokontany de démonstration"
assert_points "$expected_fok001" "Points Fokontany de démonstration"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/fokontany?page=1&pageSize=25&idcommune=COM001&sort=id&order=asc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Fokontany points : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Fokontany points"
python3 - "$HTTP_BODY" "$expected_fok001" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
row = next((r for r in rows if r.get("id") == "FOK001"), None)
if row is None or row.get("points") != json.loads(sys.argv[2]):
    raise SystemExit("Les points de FOK001 sont absents ou incorrects dans la liste")
PY

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/logements/LOG001"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Logement de démonstration : HTTP $HTTP_CODE"
assert_json_content_type "GET Logement de démonstration"
assert_points "$expected_log001" "Points Logement de démonstration"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/logements?page=1&pageSize=25&idfokontany=FOK001&sort=id&order=asc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Logements points : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Logements points"
python3 - "$HTTP_BODY" "$expected_log001" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
row = next((r for r in rows if r.get("id") == "LOG001"), None)
if row is None or row.get("points") != json.loads(sys.argv[2]):
    raise SystemExit("Les points de LOG001 sont absents ou incorrects dans la liste")
PY

# --- Points GeoJSON : Commune temporaire, polygones, cas invalides ---------

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points temporaire"}' \
  "$BASE_URL/api/v1/apj/communes"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Commune points : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
geo_commune_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Commune points absent")
print(identifiant)
PY
)"
assert_points '[]' "Points Commune créée sans géométrie"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points temporaire modifiee"}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification Commune points : HTTP 200 attendu, reçu $HTTP_CODE"
assert_points '[]' "Points Commune modifiée sans géométrie"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Commune points : HTTP $HTTP_CODE"
assert_points '[]' "Points Commune relue sans géométrie"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=id&order=asc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Communes avec Commune points : HTTP $HTTP_CODE"
python3 - "$HTTP_BODY" "$geo_commune_id" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
row = next((r for r in rows if r.get("id") == sys.argv[2]), None)
if row is None or row.get("points") != []:
    raise SystemExit("La Commune temporaire doit exposer points vide dans la liste")
PY

valid_commune_points='[{"longitude":47.1,"latitude":-19.1},{"longitude":47.2,"latitude":-19.1},{"longitude":47.2,"latitude":-19.2},{"longitude":47.1,"latitude":-19.1}]'
valid_fokontany_points='[{"longitude":47.3,"latitude":-19.3},{"longitude":47.4,"latitude":-19.3},{"longitude":47.4,"latitude":-19.4},{"longitude":47.3,"latitude":-19.3}]'

# Écriture d'un polygone valide, relecture et liste.
http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"nom\":\"Commune points temporaire avec limite\",\"points\":$valid_commune_points}" \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Écriture points Commune : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Écriture points Commune"
assert_points "$valid_commune_points" "Points Commune écrits"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Commune avec points écrits : HTTP $HTTP_CODE"
assert_points "$valid_commune_points" "Points Commune écrits relus"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=id&order=asc"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Communes avec points écrits : HTTP $HTTP_CODE"
python3 - "$HTTP_BODY" "$geo_commune_id" "$valid_commune_points" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
row = next((r for r in rows if r.get("id") == sys.argv[2]), None)
if row is None or row.get("points") != json.loads(sys.argv[3]):
    raise SystemExit("Les points écrits de la Commune sont absents de la liste")
PY

# points absent en modification : la géométrie est conservée.
http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points temporaire sans champ points"}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification Commune sans points : HTTP 200 attendu, reçu $HTTP_CODE"
assert_points "$valid_commune_points" "Points Commune conservés si absents"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Commune points conservés : HTTP $HTTP_CODE"
assert_points "$valid_commune_points" "Points Commune conservés relus"

# Cas invalides : refus 400 sur points, géométrie existante inchangée.
expect_problem 400 "Points Commune non tableau" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points invalides","points":{"longitude":47.1,"latitude":-19.1}}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "points" "Points Commune non tableau"

expect_problem 400 "Points Commune point non objet" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points invalides","points":[1]}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "points" "Points Commune point non objet"

expect_problem 400 "Points Commune longitude non numérique" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points invalides","points":[{"longitude":"47.1","latitude":-19.1},{"longitude":47.2,"latitude":-19.1},{"longitude":47.2,"latitude":-19.2},{"longitude":47.1,"latitude":-19.1}]}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "points" "Points Commune longitude non numérique"

expect_problem 400 "Points Commune longitude non finie" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points invalides","points":[{"longitude":1e999,"latitude":-19.1},{"longitude":47.2,"latitude":-19.1},{"longitude":47.2,"latitude":-19.2},{"longitude":1e999,"latitude":-19.1}]}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "points" "Points Commune longitude non finie"

expect_problem 400 "Points Commune longitude hors bornes" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points invalides","points":[{"longitude":181,"latitude":-19.1},{"longitude":47.2,"latitude":-19.1},{"longitude":47.2,"latitude":-19.2},{"longitude":181,"latitude":-19.1}]}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "points" "Points Commune longitude hors bornes"

expect_problem 400 "Points Commune latitude hors bornes" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points invalides","points":[{"longitude":47.1,"latitude":-91},{"longitude":47.2,"latitude":-19.1},{"longitude":47.2,"latitude":-19.2},{"longitude":47.1,"latitude":-91}]}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "points" "Points Commune latitude hors bornes"

expect_problem 400 "Points Commune anneau non fermé" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points invalides","points":[{"longitude":47.1,"latitude":-19.1},{"longitude":47.2,"latitude":-19.1},{"longitude":47.2,"latitude":-19.2}]}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "points" "Points Commune anneau non fermé"

expect_problem 400 "Points Commune moins de trois points distincts" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points invalides","points":[{"longitude":47.1,"latitude":-19.1},{"longitude":47.1,"latitude":-19.1},{"longitude":47.2,"latitude":-19.1},{"longitude":47.1,"latitude":-19.1}]}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "points" "Points Commune moins de trois points distincts"

expect_problem 400 "GeoJSON brut refusé sur Commune" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune geojson brute","geojson":{"type":"Polygon","coordinates":[[[47.1,-19.1],[47.2,-19.1],[47.2,-19.2],[47.1,-19.1]]]}}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
assert_error_key "geojson" "GeoJSON brut refusé sur Commune"

expect_problem 400 "GeoJSON brut refusé à la création de Commune" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune geojson brute","geojson":{"type":"Polygon","coordinates":[[[47.1,-19.1],[47.2,-19.1],[47.2,-19.2],[47.1,-19.1]]]}}' \
  "$BASE_URL/api/v1/apj/communes"
assert_error_key "geojson" "GeoJSON brut refusé à la création de Commune"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Commune après refus invalides : HTTP $HTTP_CODE"
assert_points "$valid_commune_points" "Géométrie Commune inchangée après refus"

# Effacement avec un tableau vide puis null.
http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points effacés vides","points":[]}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Effacement points Commune ([]) : HTTP 200 attendu, reçu $HTTP_CODE"
assert_points '[]' "Points Commune effacés par tableau vide"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Commune après effacement [] : HTTP $HTTP_CODE"
assert_points '[]' "Points Commune effacés par [] relus"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"nom\":\"Commune points réécrits\",\"points\":$valid_commune_points}" \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] || fail "Réécriture points Commune : HTTP $HTTP_CODE"
assert_points "$valid_commune_points" "Points Commune réécrits"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Commune points effacés null","points":null}' \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Effacement points Commune (null) : HTTP 200 attendu, reçu $HTTP_CODE"
assert_points '[]' "Points Commune effacés par null"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Commune après effacement null : HTTP $HTTP_CODE"
assert_points '[]' "Points Commune effacés par null relus"

# Fokontany : écriture, conservation si absent, effacement et validation.
http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idcommune\":\"$geo_commune_id\",\"nom\":\"Fokontany points temporaire\",\"points\":$valid_fokontany_points}" \
  "$BASE_URL/api/v1/apj/fokontany"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Fokontany avec points : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création Fokontany avec points"
geo_fokontany_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant:
    raise SystemExit("Identifiant Fokontany points absent")
print(identifiant)
PY
)"
assert_points "$valid_fokontany_points" "Points Fokontany créés"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/fokontany/$geo_fokontany_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Fokontany avec points : HTTP $HTTP_CODE"
assert_points "$valid_fokontany_points" "Points Fokontany relus"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idcommune\":\"$geo_commune_id\",\"nom\":\"Fokontany points temporaire sans champ points\"}" \
  "$BASE_URL/api/v1/apj/fokontany/$geo_fokontany_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification Fokontany sans points : HTTP 200 attendu, reçu $HTTP_CODE"
assert_points "$valid_fokontany_points" "Points Fokontany conservés si absents"

expect_problem 400 "Création Fokontany points non fermés" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idcommune\":\"$geo_commune_id\",\"nom\":\"Fokontany points invalides\",\"points\":[{\"longitude\":47.3,\"latitude\":-19.3},{\"longitude\":47.4,\"latitude\":-19.3},{\"longitude\":47.4,\"latitude\":-19.4}]}" \
  "$BASE_URL/api/v1/apj/fokontany"
assert_error_key "points" "Création Fokontany points non fermés"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idcommune\":\"$geo_commune_id\",\"nom\":\"Fokontany points effacés\",\"points\":[]}" \
  "$BASE_URL/api/v1/apj/fokontany/$geo_fokontany_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Effacement points Fokontany : HTTP 200 attendu, reçu $HTTP_CODE"
assert_points '[]' "Points Fokontany effacés"

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/fokontany/$geo_fokontany_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Fokontany points : HTTP 204 attendu, reçu $HTTP_CODE"
geo_fokontany_id=""

# points refusé sur une autre ressource (Logement).
expect_problem 400 "Points refusés sur Logement" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"points\":$valid_commune_points}" \
  "$BASE_URL/api/v1/apj/logements/LOG001"
assert_error_key "points" "Points refusés sur Logement"

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/logements/LOG001"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Logement après refus points : HTTP $HTTP_CODE"
assert_points "$expected_log001" "Points Logement inchangés après refus"

if [[ "$DB_CHECK" == "1" ]]; then
  multipolygon='{"type":"MultiPolygon","coordinates":[[[[47.0,-19.0],[47.1,-19.0],[47.1,-18.9],[47.0,-18.9],[47.0,-19.0]],[[47.02,-18.98],[47.03,-18.98],[47.03,-18.97],[47.02,-18.98]]],[[[48.0,-20.0],[48.2,-20.0],[48.2,-19.8],[48.0,-20.0]]]]}'
  sql_exec "UPDATE COMMUNE SET GEOJSON = q'~$multipolygon~' WHERE ID='$geo_commune_id';
COMMIT;"
  expected_multi='[{"longitude":47.0,"latitude":-19.0},{"longitude":47.1,"latitude":-19.0},{"longitude":47.1,"latitude":-18.9},{"longitude":47.0,"latitude":-18.9},{"longitude":47.0,"latitude":-19.0},{"longitude":48.0,"latitude":-20.0},{"longitude":48.2,"latitude":-20.0},{"longitude":48.2,"latitude":-19.8},{"longitude":48.0,"latitude":-20.0}]'
  http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
  [[ "$HTTP_CODE" == "200" ]] || fail "GET Commune MultiPolygon : HTTP $HTTP_CODE"
  assert_points "$expected_multi" "Points MultiPolygon sans anneaux intérieurs"

  http_request -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=id&order=asc"
  [[ "$HTTP_CODE" == "200" ]] || fail "Liste Communes MultiPolygon : HTTP $HTTP_CODE"
  python3 - "$HTTP_BODY" "$geo_commune_id" "$expected_multi" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
row = next((r for r in rows if r.get("id") == sys.argv[2]), None)
if row is None or row.get("points") != json.loads(sys.argv[3]):
    raise SystemExit("Les points MultiPolygon sont incorrects dans la liste")
PY

  polygon='{"type":"Polygon","coordinates":[[[46.0,-18.0],[46.5,-18.0],[46.5,-17.5],[46.0,-17.5],[46.0,-18.0]],[[46.1,-17.9],[46.2,-17.9],[46.2,-17.8],[46.1,-17.9]]]}'
  sql_exec "UPDATE COMMUNE SET GEOJSON = q'~$polygon~' WHERE ID='$geo_commune_id';
COMMIT;"
  expected_polygon='[{"longitude":46.0,"latitude":-18.0},{"longitude":46.5,"latitude":-18.0},{"longitude":46.5,"latitude":-17.5},{"longitude":46.0,"latitude":-17.5},{"longitude":46.0,"latitude":-18.0}]'
  http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
  [[ "$HTTP_CODE" == "200" ]] || fail "GET Commune Polygon : HTTP $HTTP_CODE"
  assert_points "$expected_polygon" "Points Polygon sans anneau intérieur"

  sql_exec "UPDATE COMMUNE SET GEOJSON = q'~{invalide~' WHERE ID='$geo_commune_id';
COMMIT;"
  http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
  [[ "$HTTP_CODE" == "200" ]] || fail "GET Commune GeoJSON invalide : HTTP $HTTP_CODE"
  assert_points '[]' "GeoJSON invalide produit une liste vide"

  sql_exec "UPDATE COMMUNE SET GEOJSON = NULL WHERE ID='$geo_commune_id';
COMMIT;"
  http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
  [[ "$HTTP_CODE" == "200" ]] || fail "GET Commune GeoJSON NULL : HTTP $HTTP_CODE"
  assert_points '[]' "GeoJSON NULL produit une liste vide"
fi

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/communes/$geo_commune_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Commune points : HTTP 204 attendu, reçu $HTTP_CODE"
geo_commune_id=""

# --- Catalogue de référence : SEXE ------------------------------------------

expect_problem 400 "Création sexe sans libellé" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{}' \
  "$BASE_URL/api/v1/apj/sexes"
assert_error_key "libelle" "Création sexe sans libellé"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"libelle":"Sexe test API temporaire"}' \
  "$BASE_URL/api/v1/apj/sexes"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création sexe : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création sexe"
sexe_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant.startswith("SEX"):
    raise SystemExit(f"Identifiant sexe généré invalide : {identifiant!r}")
if value.get("libelle") != "Sexe test API temporaire":
    raise SystemExit(f"Sexe créé incorrect : {value}")
print(identifiant)
PY
)"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"libelle":"Sexe test API modifie"}' \
  "$BASE_URL/api/v1/apj/sexes/$sexe_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification sexe : HTTP 200 attendu, reçu $HTTP_CODE"
python3 - "$HTTP_BODY" "$sexe_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value != {"id": sys.argv[2], "libelle": "Sexe test API modifie"}:
    raise SystemExit(f"Sexe modifié incorrect : {value}")
PY

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/sexes/$sexe_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET sexe modifié : HTTP $HTTP_CODE"
python3 - "$HTTP_BODY" "$sexe_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("id") != sys.argv[2] or value.get("libelle") != "Sexe test API modifie":
    raise SystemExit(f"Fiche sexe incorrecte : {value}")
PY

expect_problem 409 "Suppression sexe de démonstration référencé" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/sexes/SEX_M"
[[ "$(status_for -b "$COOKIE" "$BASE_URL/api/v1/apj/sexes/SEX_M")" == "200" ]] ||
  fail "Une suppression refusée a supprimé le sexe de démonstration SEX_M"

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/sexes/$sexe_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression sexe temporaire : HTTP 204 attendu, reçu $HTTP_CODE"
expect_problem 404 "Sexe supprimé introuvable" -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/sexes/$sexe_id"
sexe_id=""

# --- Catalogue de référence : TYPE_ACTE -------------------------------------

expect_problem 400 "Création TYPE_ACTE sans identifiant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Type sans code","operation":"AUTRE","prix":0}' \
  "$BASE_URL/api/v1/apj/types-actes"
assert_error_key "id" "Création TYPE_ACTE sans identifiant"

expect_problem 400 "Création TYPE_ACTE opération invalide" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"id":"TEST_INVALIDE","nom":"Type invalide","operation":"INCONNUE","prix":0}' \
  "$BASE_URL/api/v1/apj/types-actes"
assert_error_key "operation" "Création TYPE_ACTE opération invalide"

expect_problem 400 "Création TYPE_ACTE prix négatif" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"id":"TEST_INVALIDE","nom":"Type invalide","operation":"AUTRE","prix":-1}' \
  "$BASE_URL/api/v1/apj/types-actes"
assert_error_key "prix" "Création TYPE_ACTE prix négatif"

expect_problem 400 "Création TYPE_ACTE personnesmin nul" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"id":"TEST_INVALIDE","nom":"Type invalide","operation":"AUTRE","prix":0,"personnesmin":0}' \
  "$BASE_URL/api/v1/apj/types-actes"
assert_error_key "personnesmin" "Création TYPE_ACTE personnesmin nul"

expect_problem 400 "Création TYPE_ACTE cible invalide" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"id":"TEST_INVALIDE","nom":"Type invalide","operation":"AUTRE","prix":0,"ciblepossible":2}' \
  "$BASE_URL/api/v1/apj/types-actes"
assert_error_key "ciblepossible" "Création TYPE_ACTE cible invalide"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"id":"TEST_TYPE_A","nom":"Type test A","operation":"AUTRE","prix":1200,"dureevaliditemois":12,"personnesmax":3,"ageminimum":18}' \
  "$BASE_URL/api/v1/apj/types-actes"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création TYPE_ACTE A : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création TYPE_ACTE A"
type_acte_a_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
attendu = {
    "id": "TEST_TYPE_A",
    "nom": "Type test A",
    "operation": "AUTRE",
    "prix": 1200.0,
    "dureevaliditemois": 12,
    "personnesmin": 1,
    "personnesmax": 3,
    "ageminimum": 18,
    "ciblepossible": 0,
}
if value != attendu:
    raise SystemExit(f"TYPE_ACTE créé incorrect : {value}")
print(value["id"])
PY
)"

expect_problem 409 "Création TYPE_ACTE identifiant en double" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"id":"TEST_TYPE_A","nom":"Type test A doublon","operation":"AUTRE","prix":0}' \
  "$BASE_URL/api/v1/apj/types-actes"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"id":"TEST_TYPE_B","nom":"Type test B","operation":"AUTRE","prix":0}' \
  "$BASE_URL/api/v1/apj/types-actes"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création TYPE_ACTE B : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
type_acte_b_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
attendu = {
    "id": "TEST_TYPE_B",
    "nom": "Type test B",
    "operation": "AUTRE",
    "prix": 0.0,
    "dureevaliditemois": None,
    "personnesmin": 1,
    "personnesmax": None,
    "ageminimum": None,
    "ciblepossible": 0,
}
if value != attendu:
    raise SystemExit(f"TYPE_ACTE B créé incorrect : {value}")
print(value["id"])
PY
)"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Type test A modifie","operation":"AUTRE","prix":1300}' \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_a_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification TYPE_ACTE sans id : HTTP 200 attendu, reçu $HTTP_CODE"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
attendu = {
    "id": "TEST_TYPE_A",
    "nom": "Type test A modifie",
    "operation": "AUTRE",
    "prix": 1300.0,
    "dureevaliditemois": 12,
    "personnesmin": 1,
    "personnesmax": 3,
    "ageminimum": 18,
    "ciblepossible": 0,
}
if value != attendu:
    raise SystemExit(f"TYPE_ACTE modifié avec champs omis incorrect : {value}")
PY

expect_problem 400 "Modification TYPE_ACTE avec id" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"id":"TEST_TYPE_A","nom":"Ne doit pas changer","operation":"AUTRE","prix":1300}' \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_a_id"
assert_error_key "id" "Modification TYPE_ACTE avec id"
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes/$type_acte_a_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET TYPE_ACTE après refus id"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("nom") != "Type test A modifie" or value.get("id") != "TEST_TYPE_A":
    raise SystemExit("Une modification refusée avec id a modifié TYPE_ACTE")
PY

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Type test A nulls","operation":"AUTRE","prix":1300,"dureevaliditemois":null,"personnesmax":null,"ageminimum":null}' \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_a_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification TYPE_ACTE champs null : HTTP 200 attendu, reçu $HTTP_CODE"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
attendu = {
    "id": "TEST_TYPE_A",
    "nom": "Type test A nulls",
    "operation": "AUTRE",
    "prix": 1300.0,
    "dureevaliditemois": None,
    "personnesmin": 1,
    "personnesmax": None,
    "ageminimum": None,
    "ciblepossible": 0,
}
if value != attendu:
    raise SystemExit(f"TYPE_ACTE avec nulls incorrect : {value}")
PY
if [[ "$DB_CHECK" == "1" ]]; then
  nulls_db="$(sql_scalar "SELECT NVL(TRIM(TO_CHAR(DUREEVALIDITEMOIS)),'NULL') || '|' || NVL(TRIM(TO_CHAR(PERSONNESMAX)),'NULL') || '|' || NVL(TRIM(TO_CHAR(AGEMINIMUM)),'NULL') FROM TYPE_ACTE WHERE ID='$type_acte_a_id';")"
  [[ "$nulls_db" == "NULL|NULL|NULL" ]] ||
    fail "TYPE_ACTE nullables en base : NULL|NULL|NULL attendu, trouvé '$nulls_db'"
fi

expect_problem 400 "Modification TYPE_ACTE personnesmin null" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Type test A nulls","operation":"AUTRE","prix":1300,"personnesmin":null}' \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_a_id"
assert_error_key "personnesmin" "Modification TYPE_ACTE personnesmin null"

expect_problem 409 "Suppression TYPE_ACTE de démonstration référencé" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes/NAISSANCE"
[[ "$(status_for -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes/NAISSANCE")" == "200" ]] ||
  fail "Une suppression refusée a supprimé TYPE_ACTE NAISSANCE"

# --- Catalogue de référence : TYPE_ACTE_CHAMP -------------------------------

expect_problem 400 "Création TYPE_ACTE_CHAMP champ inconnu" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypeacte\":\"$type_acte_a_id\",\"nomchamp\":\"champ_inconnu\",\"obligatoire\":0}" \
  "$BASE_URL/api/v1/apj/types-actes-champs"
assert_error_key "nomchamp" "Création TYPE_ACTE_CHAMP champ inconnu"

expect_problem 400 "Création TYPE_ACTE_CHAMP type inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"idtypeacte":"TEST_TYPE_INCONNU","nomchamp":"dateevenement","obligatoire":0}' \
  "$BASE_URL/api/v1/apj/types-actes-champs"
assert_error_key "idtypeacte" "Création TYPE_ACTE_CHAMP type inexistant"

expect_problem 400 "Création TYPE_ACTE_CHAMP obligatoire invalide" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypeacte\":\"$type_acte_a_id\",\"nomchamp\":\"dateevenement\",\"obligatoire\":2}" \
  "$BASE_URL/api/v1/apj/types-actes-champs"
assert_error_key "obligatoire" "Création TYPE_ACTE_CHAMP obligatoire invalide"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypeacte\":\"$type_acte_a_id\",\"nomchamp\":\"dateevenement\",\"obligatoire\":1}" \
  "$BASE_URL/api/v1/apj/types-actes-champs"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création TYPE_ACTE_CHAMP : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création TYPE_ACTE_CHAMP"
type_acte_champ_id="$(python3 - "$HTTP_BODY" "$type_acte_a_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant.startswith("TAC"):
    raise SystemExit(f"Identifiant TYPE_ACTE_CHAMP invalide : {identifiant!r}")
attendu = {
    "id": identifiant,
    "idtypeacte": sys.argv[2],
    "nomchamp": "dateevenement",
    "obligatoire": 1,
}
if value != attendu:
    raise SystemExit(f"TYPE_ACTE_CHAMP créé incorrect : {value}")
print(identifiant)
PY
)"

expect_problem 400 "Création TYPE_ACTE_CHAMP doublon" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypeacte\":\"$type_acte_a_id\",\"nomchamp\":\"dateevenement\",\"obligatoire\":0}" \
  "$BASE_URL/api/v1/apj/types-actes-champs"
assert_error_key "nomchamp" "Création TYPE_ACTE_CHAMP doublon"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/types-actes-champs?page=1&pageSize=25&idtypeacte=$type_acte_a_id"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste TYPE_ACTE_CHAMP filtrée : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste TYPE_ACTE_CHAMP filtrée"
python3 - "$HTTP_BODY" "$type_acte_champ_id" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
if not any(row.get("id") == sys.argv[2] for row in rows):
    raise SystemExit("TYPE_ACTE_CHAMP créé absent de la liste filtrée")
PY

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypeacte\":\"$type_acte_a_id\",\"nomchamp\":\"dateevenement\",\"obligatoire\":0}" \
  "$BASE_URL/api/v1/apj/types-actes-champs/$type_acte_champ_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification TYPE_ACTE_CHAMP sur lui-même : HTTP 200 attendu, reçu $HTTP_CODE"
python3 - "$HTTP_BODY" "$type_acte_champ_id" "$type_acte_a_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
attendu = {
    "id": sys.argv[2],
    "idtypeacte": sys.argv[3],
    "nomchamp": "dateevenement",
    "obligatoire": 0,
}
if value != attendu:
    raise SystemExit(f"TYPE_ACTE_CHAMP modifié incorrect : {value}")
PY

# --- Catalogue de référence : TYPE_ACTE_NECESSAIRE --------------------------

expect_problem 400 "Création TYPE_ACTE_NECESSAIRE même type" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypemere\":\"$type_acte_a_id\",\"idtyperequis\":\"$type_acte_a_id\"}" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires"
assert_error_key "idtyperequis" "Création TYPE_ACTE_NECESSAIRE même type"

expect_problem 400 "Création TYPE_ACTE_NECESSAIRE mère inexistante" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypemere\":\"TEST_TYPE_INCONNU\",\"idtyperequis\":\"$type_acte_b_id\"}" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires"
assert_error_key "idtypemere" "Création TYPE_ACTE_NECESSAIRE mère inexistante"

expect_problem 400 "Création TYPE_ACTE_NECESSAIRE requis inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypemere\":\"$type_acte_a_id\",\"idtyperequis\":\"TEST_TYPE_INCONNU\"}" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires"
assert_error_key "idtyperequis" "Création TYPE_ACTE_NECESSAIRE requis inexistant"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypemere\":\"$type_acte_a_id\",\"idtyperequis\":\"$type_acte_b_id\"}" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création TYPE_ACTE_NECESSAIRE : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création TYPE_ACTE_NECESSAIRE"
type_acte_necessaire_id="$(python3 - "$HTTP_BODY" "$type_acte_a_id" "$type_acte_b_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant.startswith("TNE"):
    raise SystemExit(f"Identifiant TYPE_ACTE_NECESSAIRE invalide : {identifiant!r}")
attendu = {
    "id": identifiant,
    "idtypemere": sys.argv[2],
    "idtyperequis": sys.argv[3],
}
if value != attendu:
    raise SystemExit(f"TYPE_ACTE_NECESSAIRE créé incorrect : {value}")
print(identifiant)
PY
)"

expect_problem 400 "Création TYPE_ACTE_NECESSAIRE doublon" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypemere\":\"$type_acte_a_id\",\"idtyperequis\":\"$type_acte_b_id\"}" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires"
assert_error_key "idtyperequis" "Création TYPE_ACTE_NECESSAIRE doublon"

expect_problem 400 "Création TYPE_ACTE_NECESSAIRE cycle" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypemere\":\"$type_acte_b_id\",\"idtyperequis\":\"$type_acte_a_id\"}" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires"
assert_error_key "idtyperequis" "Création TYPE_ACTE_NECESSAIRE cycle"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires?page=1&pageSize=25&idtypemere=$type_acte_a_id"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste TYPE_ACTE_NECESSAIRE filtrée : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste TYPE_ACTE_NECESSAIRE filtrée"
python3 - "$HTTP_BODY" "$type_acte_necessaire_id" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
if not any(row.get("id") == sys.argv[2] for row in rows):
    raise SystemExit("TYPE_ACTE_NECESSAIRE créé absent de la liste filtrée")
PY

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idtypemere\":\"$type_acte_a_id\",\"idtyperequis\":\"$type_acte_b_id\"}" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires/$type_acte_necessaire_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification TYPE_ACTE_NECESSAIRE sur lui-même : HTTP 200 attendu, reçu $HTTP_CODE"

expect_problem 409 "Suppression TYPE_ACTE mère configurée" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_a_id"
expect_problem 409 "Suppression TYPE_ACTE requise configurée" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_b_id"

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes-champs/$type_acte_champ_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression TYPE_ACTE_CHAMP : HTTP 204 attendu, reçu $HTTP_CODE"
type_acte_champ_id=""
http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires/$type_acte_necessaire_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression TYPE_ACTE_NECESSAIRE : HTTP 204 attendu, reçu $HTTP_CODE"
type_acte_necessaire_id=""
http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_a_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression TYPE_ACTE A : HTTP 204 attendu, reçu $HTTP_CODE"
type_acte_a_id=""
http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_b_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression TYPE_ACTE B : HTTP 204 attendu, reçu $HTTP_CODE"
type_acte_b_id=""

# --- Action agrégée TYPE_ACTE : enregistrer (création/modification/rollback) --

type_acte_action_id="TEST_TYPE_AGG"
http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"id":"TEST_TYPE_AGG","nom":"Type agrégé","operation":"AUTRE","prix":800},"champs":[{"nomchamp":"designation","obligatoire":1},{"nomchamp":"dateevenement","obligatoire":0}],"necessaires":[{"idtyperequis":"NAISSANCE"}]}' \
  "$BASE_URL/api/v1/apj/types-actes/actions/enregistrer"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Action TYPE_ACTE enregistrer création : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Action TYPE_ACTE enregistrer création"
python3 - "$HTTP_HEADERS" <<'PY'
import sys
with open(sys.argv[1], encoding='utf-8', errors='replace') as fichier:
    entetes = fichier.read().splitlines()
locations = [ligne.split(':', 1)[1].strip() for ligne in entetes
             if ligne.lower().startswith('location:')]
if not any(loc.endswith('/api/v1/apj/types-actes/TEST_TYPE_AGG') for loc in locations):
    raise SystemExit(f"Action TYPE_ACTE enregistrer création : Location incorrecte {locations}")
PY
type_acte_action_children="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
parent = value.get("parent")
attendu = {
    "id": "TEST_TYPE_AGG",
    "nom": "Type agrégé",
    "operation": "AUTRE",
    "prix": 800.0,
    "dureevaliditemois": None,
    "personnesmin": 1,
    "personnesmax": None,
    "ageminimum": None,
    "ciblepossible": 0,
}
if parent != attendu:
    raise SystemExit(f"Action TYPE_ACTE enregistrer : parent incorrect {parent}")
champs = value.get("champs")
if not isinstance(champs, list) or len(champs) != 2:
    raise SystemExit(f"Action TYPE_ACTE enregistrer : champs incorrects {champs}")
for ligne in champs:
    if set(ligne) != {"id", "idtypeacte", "nomchamp", "obligatoire"}:
        raise SystemExit(f"Action TYPE_ACTE enregistrer : clés de champ inattendues {ligne}")
    if not isinstance(ligne["id"], str) or not ligne["id"].startswith("TAC"):
        raise SystemExit(f"Action TYPE_ACTE enregistrer : id de champ invalide {ligne}")
    if ligne["idtypeacte"] != "TEST_TYPE_AGG":
        raise SystemExit(f"Action TYPE_ACTE enregistrer : idtypeacte incorrect {ligne}")
if {(c["nomchamp"], c["obligatoire"]) for c in champs} != {
        ("designation", 1), ("dateevenement", 0)}:
    raise SystemExit(f"Action TYPE_ACTE enregistrer : champs configurés incorrects {champs}")
if [c["id"] for c in champs] != sorted(c["id"] for c in champs):
    raise SystemExit("Action TYPE_ACTE enregistrer : champs non triés par id")
necessaires = value.get("necessaires")
if not isinstance(necessaires, list) or len(necessaires) != 1:
    raise SystemExit(f"Action TYPE_ACTE enregistrer : nécessaires incorrects {necessaires}")
ligne = necessaires[0]
if set(ligne) != {"id", "idtypemere", "idtyperequis"}:
    raise SystemExit(f"Action TYPE_ACTE enregistrer : clés de nécessaire inattendues {ligne}")
if (not isinstance(ligne["id"], str) or not ligne["id"].startswith("TNE")
        or ligne["idtypemere"] != "TEST_TYPE_AGG" or ligne["idtyperequis"] != "NAISSANCE"):
    raise SystemExit(f"Action TYPE_ACTE enregistrer : nécessaire incorrect {ligne}")
print(champs[0]["id"])
print(necessaires[0]["id"])
PY
)"
old_agg_champ_id="$(printf '%s\n' "$type_acte_action_children" | sed -n '1p')"
old_agg_necessaire_id="$(printf '%s\n' "$type_acte_action_children" | sed -n '2p')"

if [[ "$DB_CHECK" == "1" ]]; then
  counts_db="$(sql_scalar "SELECT (SELECT COUNT(*) FROM TYPE_ACTE_CHAMP WHERE IDTYPEACTE='$type_acte_action_id') || '|' || (SELECT COUNT(*) FROM TYPE_ACTE_NECESSAIRE WHERE IDTYPEMERE='$type_acte_action_id') FROM DUAL;")"
  [[ "$counts_db" == "2|1" ]] ||
    fail "Action TYPE_ACTE enregistrer création : enfants en base $counts_db au lieu de 2|1"
fi

# Création réduite au parent seul : champs et nécessaires absents = vides.
type_acte_simple_id="TEST_TYPE_AGG_SIMPLE"
http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"id":"TEST_TYPE_AGG_SIMPLE","nom":"Type agrégé simple","operation":"AUTRE","prix":0}}' \
  "$BASE_URL/api/v1/apj/types-actes/actions/enregistrer"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Action TYPE_ACTE enregistrer parent seul : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("champs") != [] or value.get("necessaires") != []:
    raise SystemExit(f"Action TYPE_ACTE enregistrer : enfants absents doivent être vides {value}")
if (value.get("parent") or {}).get("id") != "TEST_TYPE_AGG_SIMPLE":
    raise SystemExit(f"Action TYPE_ACTE enregistrer : parent simple incorrect {value.get('parent')}")
PY
http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_simple_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression TYPE_ACTE simple : HTTP 204 attendu, reçu $HTTP_CODE"
type_acte_simple_id=""

expect_problem 400 "Action TYPE_ACTE enregistrer clé inconnue et parent absent" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"inconnu":1}' \
  "$BASE_URL/api/v1/apj/types-actes/actions/enregistrer"
assert_error_key "inconnu" "Action TYPE_ACTE enregistrer clé inconnue"
assert_error_key "parent" "Action TYPE_ACTE enregistrer parent absent"

expect_problem 400 "Action TYPE_ACTE enregistrer structures invalides" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":[],"champs":{},"necessaires":"x"}' \
  "$BASE_URL/api/v1/apj/types-actes/actions/enregistrer"
for key in parent champs necessaires; do
  assert_error_key "$key" "Action TYPE_ACTE enregistrer structures invalides"
done

expect_problem 400 "Action TYPE_ACTE enregistrer erreurs indexées" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"id":"TEST_TYPE_AGG_INVALIDE","nom":"","operation":"INCONNUE","prix":-1},"champs":[{"nomchamp":"inconnu","obligatoire":2},{"idtypeacte":"X"},123],"necessaires":[null]}' \
  "$BASE_URL/api/v1/apj/types-actes/actions/enregistrer"
for key in parent.nom champs[1].idtypeacte champs[1].nomchamp "champs[2]" \
    "necessaires[0]"; do
  assert_error_key "$key" "Action TYPE_ACTE enregistrer erreurs indexées"
done

expect_problem 400 "Action TYPE_ACTE enregistrer opération invalide" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"id":"TEST_TYPE_AGG_INVALIDE","nom":"Type invalide","operation":"INCONNUE","prix":0},"champs":[],"necessaires":[]}' \
  "$BASE_URL/api/v1/apj/types-actes/actions/enregistrer"
assert_error_key "parent.operation" "Action TYPE_ACTE enregistrer opération invalide"
expect_problem 404 "Action TYPE_ACTE enregistrer rollback opération" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes/TEST_TYPE_AGG_INVALIDE"

expect_problem 400 "Action TYPE_ACTE enregistrer doublon de champ" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"id":"TEST_TYPE_AGG_INVALIDE","nom":"Type invalide","operation":"AUTRE","prix":0},"champs":[{"nomchamp":"designation","obligatoire":1},{"nomchamp":"designation","obligatoire":0}]}' \
  "$BASE_URL/api/v1/apj/types-actes/actions/enregistrer"
assert_error_key "champs[1].nomchamp" "Action TYPE_ACTE enregistrer doublon de champ"
expect_problem 404 "Action TYPE_ACTE enregistrer rollback doublon" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes/TEST_TYPE_AGG_INVALIDE"

expect_problem 400 "Action TYPE_ACTE enregistrer nécessaire inconnu" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"id":"TEST_TYPE_AGG_INVALIDE","nom":"Type invalide","operation":"AUTRE","prix":0},"champs":[],"necessaires":[{"idtyperequis":"TEST_TYPE_INCONNU"}]}' \
  "$BASE_URL/api/v1/apj/types-actes/actions/enregistrer"
assert_error_key "necessaires[0].idtyperequis" "Action TYPE_ACTE enregistrer nécessaire inconnu"
expect_problem 404 "Action TYPE_ACTE enregistrer rollback nécessaire" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes/TEST_TYPE_AGG_INVALIDE"

expect_problem 404 "Action TYPE_ACTE enregistrer modification inexistante" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"nom":"Absent","operation":"AUTRE","prix":0}}' \
  "$BASE_URL/api/v1/apj/types-actes/TEST_TYPE_INCONNU/actions/enregistrer"

# Modification en échec sur l'auto-dépendance : le parent modifié, la
# suppression des anciens enfants et les nouveaux ajouts doivent être annulés.
expect_problem 400 "Action TYPE_ACTE enregistrer auto-dépendance" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"nom":"Ne doit pas etre applique","operation":"AUTRE","prix":999},"champs":[{"nomchamp":"designation","obligatoire":1}],"necessaires":[{"idtyperequis":"TEST_TYPE_AGG"}]}' \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_action_id/actions/enregistrer"
assert_error_key "necessaires[0].idtyperequis" "Action TYPE_ACTE enregistrer auto-dépendance"
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes/$type_acte_action_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET TYPE_ACTE après rollback modification"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("nom") != "Type agrégé" or value.get("prix") != 800.0:
    raise SystemExit(f"Action TYPE_ACTE rollback modification : parent altéré {value}")
PY
http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/types-actes-champs?page=1&pageSize=25&idtypeacte=$type_acte_action_id"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste TYPE_ACTE_CHAMP après rollback modification"
python3 - "$HTTP_BODY" "$old_agg_champ_id" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
if len(rows) != 2 or not any(row.get("id") == sys.argv[2] for row in rows):
    raise SystemExit(f"Action TYPE_ACTE rollback modification : champs altérés {rows}")
PY
http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/types-actes-necessaires?page=1&pageSize=25&idtypemere=$type_acte_action_id"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste TYPE_ACTE_NECESSAIRE après rollback modification"
python3 - "$HTTP_BODY" "$old_agg_necessaire_id" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
if len(rows) != 1 or rows[0].get("id") != sys.argv[2]:
    raise SystemExit(f"Action TYPE_ACTE rollback modification : nécessaires altérés {rows}")
PY

# Modification réussie : les collections sont intégralement remplacées.
http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"nom":"Type agrégé modifié","operation":"AUTRE","prix":1200,"personnesmin":2},"champs":[{"nomchamp":"idactecible","obligatoire":1}],"necessaires":[{"idtyperequis":"CERTIFICATION"}]}' \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_action_id/actions/enregistrer"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Action TYPE_ACTE enregistrer modification : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Action TYPE_ACTE enregistrer modification"
type_acte_action_children="$(python3 - "$HTTP_BODY" "$old_agg_champ_id" "$old_agg_necessaire_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
old_champ, old_necessaire = sys.argv[2], sys.argv[3]
parent = value.get("parent")
attendu = {
    "id": "TEST_TYPE_AGG",
    "nom": "Type agrégé modifié",
    "operation": "AUTRE",
    "prix": 1200.0,
    "dureevaliditemois": None,
    "personnesmin": 2,
    "personnesmax": None,
    "ageminimum": None,
    "ciblepossible": 0,
}
if parent != attendu:
    raise SystemExit(f"Action TYPE_ACTE modification : parent incorrect {parent}")
champs = value.get("champs")
if not isinstance(champs, list) or len(champs) != 1:
    raise SystemExit(f"Action TYPE_ACTE modification : champs incorrects {champs}")
c = champs[0]
if (c.get("id") == old_champ or c.get("idtypeacte") != "TEST_TYPE_AGG"
        or c.get("nomchamp") != "idactecible" or c.get("obligatoire") != 1):
    raise SystemExit(f"Action TYPE_ACTE modification : champ incorrect {c}")
necessaires = value.get("necessaires")
if not isinstance(necessaires, list) or len(necessaires) != 1:
    raise SystemExit(f"Action TYPE_ACTE modification : nécessaires incorrects {necessaires}")
n = necessaires[0]
if (n.get("id") == old_necessaire or n.get("idtypemere") != "TEST_TYPE_AGG"
        or n.get("idtyperequis") != "CERTIFICATION"):
    raise SystemExit(f"Action TYPE_ACTE modification : nécessaire incorrect {n}")
print(c["id"])
print(n["id"])
PY
)"
new_agg_champ_id="$(printf '%s\n' "$type_acte_action_children" | sed -n '1p')"
new_agg_necessaire_id="$(printf '%s\n' "$type_acte_action_children" | sed -n '2p')"
expect_problem 404 "Ancien champ TYPE_ACTE remplacé supprimé" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes-champs/$old_agg_champ_id"
expect_problem 404 "Ancien nécessaire TYPE_ACTE remplacé supprimé" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes-necessaires/$old_agg_necessaire_id"
if [[ "$DB_CHECK" == "1" ]]; then
  counts_db="$(sql_scalar "SELECT (SELECT COUNT(*) FROM TYPE_ACTE_CHAMP WHERE IDTYPEACTE='$type_acte_action_id') || '|' || (SELECT COUNT(*) FROM TYPE_ACTE_NECESSAIRE WHERE IDTYPEMERE='$type_acte_action_id') FROM DUAL;")"
  [[ "$counts_db" == "1|1" ]] ||
    fail "Action TYPE_ACTE enregistrer modification : enfants en base $counts_db au lieu de 1|1"
  ancien_db="$(sql_scalar "SELECT (SELECT COUNT(*) FROM TYPE_ACTE_CHAMP WHERE ID='$old_agg_champ_id') || '|' || (SELECT COUNT(*) FROM TYPE_ACTE_NECESSAIRE WHERE ID='$old_agg_necessaire_id') FROM DUAL;")"
  [[ "$ancien_db" == "0|0" ]] ||
    fail "Action TYPE_ACTE enregistrer modification : anciens enfants encore en base $ancien_db"
fi

# Modification sans tableaux : les deux collections sont vidées.
http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"parent":{"nom":"Type agrégé vidé","operation":"AUTRE","prix":1300}}' \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_action_id/actions/enregistrer"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Action TYPE_ACTE enregistrer vidage : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("champs") != [] or value.get("necessaires") != []:
    raise SystemExit(f"Action TYPE_ACTE vidage : enfants non vidés {value}")
if (value.get("parent") or {}).get("nom") != "Type agrégé vidé":
    raise SystemExit(f"Action TYPE_ACTE vidage : parent incorrect {value.get('parent')}")
PY
expect_problem 404 "Champ TYPE_ACTE supprimé par vidage" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes-champs/$new_agg_champ_id"
expect_problem 404 "Nécessaire TYPE_ACTE supprimé par vidage" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/types-actes-necessaires/$new_agg_necessaire_id"

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/types-actes/$type_acte_action_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression TYPE_ACTE agrégé : HTTP 204 attendu, reçu $HTTP_CODE"
type_acte_action_id=""

# --- API REST des personnes -------------------------------------------------

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne test A","prenom":"   ","idsexe":"SEX_M","datenaissance":"1990-05-10","lieunaissance":"   ","idpere":"","idmere":null}' \
  "$BASE_URL/api/v1/apj/personnes"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Personne A : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création Personne A"
personne_a_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant.startswith("PER"):
    raise SystemExit(f"Identifiant Personne A invalide : {identifiant!r}")
for champ in ("prenom", "lieunaissance", "idpere", "idmere", "datedeces"):
    if value.get(champ) is not None:
        raise SystemExit(f"Personne A : {champ} doit être null ({value.get(champ)!r})")
if value.get("nom") != "Personne test A":
    raise SystemExit(f"Personne A nom incorrect : {value.get('nom')!r}")
if value.get("idsexe") != "SEX_M" or value.get("sexelib") != "Masculin":
    raise SystemExit(f"Personne A sexe incorrect : {value}")
if value.get("statutlib") != "Vivant":
    raise SystemExit(f"Personne A statut incorrect : {value.get('statutlib')!r}")
print(identifiant)
PY
)"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne test B","prenom":"Berthe","idsexe":"SEX_F","datenaissance":"1992-06-15","lieunaissance":"Antananarivo","idpere":null,"idmere":null}' \
  "$BASE_URL/api/v1/apj/personnes"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Personne B : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
personne_b_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant.startswith("PER"):
    raise SystemExit(f"Identifiant Personne B invalide : {identifiant!r}")
if value.get("nom") != "Personne test B" or value.get("prenom") != "Berthe":
    raise SystemExit(f"Personne B incorrecte : {value}")
print(identifiant)
PY
)"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne test C","idsexe":"SEX_F","datenaissance":"1970-01-01"}' \
  "$BASE_URL/api/v1/apj/personnes"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Personne C : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
personne_c_id="$(python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant.startswith("PER"):
    raise SystemExit(f"Identifiant Personne C invalide : {identifiant!r}")
print(identifiant)
PY
)"

expect_problem 400 "Création Personne sans champs obligatoires" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{}' \
  "$BASE_URL/api/v1/apj/personnes"
for key in nom idsexe datenaissance; do
  assert_error_key "$key" "Création Personne sans champs obligatoires"
done

expect_problem 400 "Création Personne sexe inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne invalide","idsexe":"SEX_INCONNU","datenaissance":"2000-01-01"}' \
  "$BASE_URL/api/v1/apj/personnes"
assert_error_key "idsexe" "Création Personne sexe inexistant"

expect_problem 400 "Création Personne date invalide" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne invalide","idsexe":"SEX_M","datenaissance":"10/05/1990"}' \
  "$BASE_URL/api/v1/apj/personnes"
assert_error_key "datenaissance" "Création Personne date invalide"

expect_problem 400 "Création Personne parent inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne invalide","idsexe":"SEX_M","datenaissance":"2000-01-01","idpere":"PER_INCONNU"}' \
  "$BASE_URL/api/v1/apj/personnes"
assert_error_key "idpere" "Création Personne parent inexistant"

expect_problem 400 "Création Personne père et mère identiques" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne invalide","idsexe":"SEX_M","datenaissance":"2000-01-01","idpere":"PER001","idmere":"PER001"}' \
  "$BASE_URL/api/v1/apj/personnes"
assert_error_key "idmere" "Création Personne père et mère identiques"

expect_problem 400 "Création Personne parent né après l'enfant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne invalide","idsexe":"SEX_M","datenaissance":"2000-01-01","idpere":"PER003"}' \
  "$BASE_URL/api/v1/apj/personnes"
assert_error_key "idpere" "Création Personne parent né après l'enfant"

expect_problem 400 "Création Personne avec datedeces" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne invalide","idsexe":"SEX_M","datenaissance":"2000-01-01","datedeces":"2020-01-01"}' \
  "$BASE_URL/api/v1/apj/personnes"
assert_error_key "datedeces" "Création Personne avec datedeces"

expect_problem 400 "Modification Personne avec datedeces" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"nom\":\"Personne test A\",\"prenom\":null,\"idsexe\":\"SEX_M\",\"datenaissance\":\"1990-05-10\",\"lieunaissance\":null,\"idpere\":null,\"idmere\":null,\"datedeces\":\"2020-01-01\"}" \
  "$BASE_URL/api/v1/apj/personnes/$personne_a_id"
assert_error_key "datedeces" "Modification Personne avec datedeces"
http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/personnes/$personne_a_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Personne A après refus datedeces"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("nom") != "Personne test A" or value.get("datedeces") is not None:
    raise SystemExit("Une modification refusée avec datedeces a modifié la Personne")
PY

expect_problem 400 "Modification Personne comme son propre parent" \
  -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"nom\":\"Personne test A\",\"idsexe\":\"SEX_M\",\"datenaissance\":\"1990-05-10\",\"idpere\":\"$personne_a_id\"}" \
  "$BASE_URL/api/v1/apj/personnes/$personne_a_id"
assert_error_key "idpere" "Modification Personne comme son propre parent"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"nom":"Personne test A modifiee","prenom":"Aline","idsexe":"SEX_F","datenaissance":"1990-05-10","lieunaissance":"Antananarivo","idpere":null,"idmere":null}' \
  "$BASE_URL/api/v1/apj/personnes/$personne_a_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification Personne A : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
python3 - "$HTTP_BODY" "$personne_a_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("id") != sys.argv[2]:
    raise SystemExit("Identifiant Personne A modifié")
if value.get("nom") != "Personne test A modifiee" or value.get("prenom") != "Aline":
    raise SystemExit(f"Modification Personne A non appliquée : {value}")
if value.get("idsexe") != "SEX_F" or value.get("sexelib") != "Feminin":
    raise SystemExit(f"Sexe Personne A modifié incorrect : {value}")
if value.get("lieunaissance") != "Antananarivo" or value.get("datedeces") is not None:
    raise SystemExit(f"Champs de lecture Personne A incorrects : {value}")
PY

expect_problem 409 "Suppression Personne de démonstration référencée" \
  -b "$COOKIE" -X DELETE -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/personnes/PER001"
[[ "$(status_for -b "$COOKIE" "$BASE_URL/api/v1/apj/personnes/PER001")" == "200" ]] ||
  fail "Une suppression refusée a supprimé la Personne PER001"

if [[ "$DB_CHECK" == "1" ]]; then
  sql_exec "UPDATE PERSONNE SET DATEDECES = DATE '2000-01-01' WHERE ID='$personne_c_id';
COMMIT;"
  expect_problem 400 "Création Personne avec mère décédée avant naissance" \
    -b "$COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d "{\"nom\":\"Enfant test C\",\"idsexe\":\"SEX_M\",\"datenaissance\":\"2001-01-01\",\"idmere\":\"$personne_c_id\"}" \
    "$BASE_URL/api/v1/apj/personnes"
  assert_error_key "idmere" "Création Personne avec mère décédée avant naissance"
fi

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/personnes/$personne_c_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Personne C temporaire : HTTP 204 attendu, reçu $HTTP_CODE"
personne_c_id=""

# --- API REST des résidences ------------------------------------------------

expect_problem 400 "Création Résidence sans champs obligatoires" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{}' \
  "$BASE_URL/api/v1/apj/residences"
for key in idpersonne idlogement datedebut; do
  assert_error_key "$key" "Création Résidence sans champs obligatoires"
done

expect_problem 400 "Création Résidence personne inexistante" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{"idpersonne":"PER_INCONNU","idlogement":"LOG001","datedebut":"2020-01-01"}' \
  "$BASE_URL/api/v1/apj/residences"
assert_error_key "idpersonne" "Création Résidence personne inexistante"

expect_problem 400 "Création Résidence logement inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG_INCONNU\",\"datedebut\":\"2020-01-01\"}" \
  "$BASE_URL/api/v1/apj/residences"
assert_error_key "idlogement" "Création Résidence logement inexistant"

expect_problem 400 "Création Résidence acte inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG001\",\"datedebut\":\"2020-01-01\",\"idactedebut\":\"ACT_INCONNU\"}" \
  "$BASE_URL/api/v1/apj/residences"
assert_error_key "idactedebut" "Création Résidence acte inexistant"

expect_problem 400 "Création Résidence datefin avant datedebut" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG001\",\"datedebut\":\"2020-01-01\",\"datefin\":\"2019-12-31\"}" \
  "$BASE_URL/api/v1/apj/residences"
assert_error_key "datefin" "Création Résidence datefin avant datedebut"

expect_problem 400 "Création Résidence datefin invalide" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG001\",\"datedebut\":\"2020-01-01\",\"datefin\":\"31/12/2020\"}" \
  "$BASE_URL/api/v1/apj/residences"
assert_error_key "datefin" "Création Résidence datefin invalide"

expect_problem 400 "Création Résidence datée avant la naissance" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG001\",\"datedebut\":\"1989-12-31\"}" \
  "$BASE_URL/api/v1/apj/residences"
assert_error_key "datedebut" "Création Résidence datée avant la naissance"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG001\",\"datedebut\":\"2020-01-01\",\"datefin\":\"\",\"idactedebut\":\"ACT001\"}" \
  "$BASE_URL/api/v1/apj/residences"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Résidence : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création Résidence"
residence_id="$(python3 - "$HTTP_BODY" "$personne_a_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant.startswith("RES"):
    raise SystemExit(f"Identifiant Résidence invalide : {identifiant!r}")
if value.get("idpersonne") != sys.argv[2] or value.get("idlogement") != "LOG001":
    raise SystemExit(f"Résidence créée incorrecte : {value}")
if value.get("datedebut") != "2020-01-01" or value.get("datefin") is not None:
    raise SystemExit(f"Dates Résidence incorrectes : {value}")
if value.get("idactedebut") != "ACT001":
    raise SystemExit(f"Acte de début Résidence incorrect : {value}")
if value.get("nom") != "Personne test A modifiee" or value.get("prenom") != "Aline":
    raise SystemExit(f"Champs calculés Personne Résidence incorrects : {value}")
if value.get("logementlib") != "Lot 12 Ambohipo":
    raise SystemExit(f"Logement calculé Résidence incorrect : {value}")
if value.get("typeactelib") != "Acte de naissance":
    raise SystemExit(f"Type d'acte calculé Résidence incorrect : {value}")
print(identifiant)
PY
)"

expect_problem 400 "Création Résidence doublon date pour la personne" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG001\",\"datedebut\":\"2020-01-01\",\"datefin\":\"2020-12-31\"}" \
  "$BASE_URL/api/v1/apj/residences"
assert_error_key "datedebut" "Création Résidence doublon date pour la personne"

expect_problem 400 "Création Résidence ouverte en conflit" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG001\",\"datedebut\":\"2021-01-01\",\"datefin\":null}" \
  "$BASE_URL/api/v1/apj/residences"
assert_error_key "datefin" "Création Résidence ouverte en conflit"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idpersonne\":\"$personne_a_id\",\"idlogement\":\"LOG002\",\"datedebut\":\"2020-01-01\",\"datefin\":null,\"idactedebut\":null}" \
  "$BASE_URL/api/v1/apj/residences/$residence_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification Résidence sur elle-même : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
python3 - "$HTTP_BODY" "$residence_id" "$personne_a_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("id") != sys.argv[2] or value.get("idpersonne") != sys.argv[3]:
    raise SystemExit(f"Identité Résidence modifiée incorrecte : {value}")
if value.get("idlogement") != "LOG002" or value.get("logementlib") != "Lot 45 Ambohipo":
    raise SystemExit(f"Logement Résidence modifié incorrect : {value}")
if value.get("datedebut") != "2020-01-01" or value.get("datefin") is not None:
    raise SystemExit(f"Dates Résidence modifiée incorrectes : {value}")
if value.get("idactedebut") is not None or value.get("typeactelib") is not None:
    raise SystemExit(f"Acte de début Résidence modifié incorrect : {value}")
PY

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/residences/$residence_id"
[[ "$HTTP_CODE" == "200" ]] || fail "GET Résidence par id : HTTP $HTTP_CODE"
assert_json_content_type "GET Résidence par id"
python3 - "$HTTP_BODY" "$residence_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
if value.get("id") != sys.argv[2] or value.get("idlogement") != "LOG002":
    raise SystemExit(f"Fiche Résidence incorrecte : {value}")
PY

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/residences?page=1&pageSize=25&idpersonne=$personne_a_id"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Résidences filtrée : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Résidences filtrée"
python3 - "$HTTP_BODY" "$residence_id" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
if len(rows) != 1 or rows[0].get("id") != sys.argv[2]:
    raise SystemExit(f"Liste Résidences filtrée incorrecte : {rows}")
PY

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/residences/$residence_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Résidence temporaire : HTTP 204 attendu, reçu $HTTP_CODE"
deleted_residence_id="$residence_id"
residence_id=""
expect_problem 404 "Résidence supprimée introuvable" -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/residences/$deleted_residence_id"

# --- API REST des mariages --------------------------------------------------

expect_problem 400 "Création Mariage sans champs obligatoires" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d '{}' \
  "$BASE_URL/api/v1/apj/mariages"
for key in idconjoint1 idconjoint2 datedebut; do
  assert_error_key "$key" "Création Mariage sans champs obligatoires"
done

expect_problem 400 "Création Mariage avec conjoints identiques" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"$personne_a_id\",\"datedebut\":\"2023-01-10\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "idconjoint2" "Création Mariage avec conjoints identiques"

expect_problem 400 "Création Mariage premier conjoint inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"PER_INCONNU\",\"idconjoint2\":\"$personne_b_id\",\"datedebut\":\"2023-01-10\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "idconjoint1" "Création Mariage premier conjoint inexistant"

expect_problem 400 "Création Mariage second conjoint inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"PER_INCONNU\",\"datedebut\":\"2023-01-10\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "idconjoint2" "Création Mariage second conjoint inexistant"

expect_problem 400 "Création Mariage date invalide" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"$personne_b_id\",\"datedebut\":\"10/01/2023\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "datedebut" "Création Mariage date invalide"

expect_problem 400 "Création Mariage acte de début inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"$personne_b_id\",\"datedebut\":\"2023-01-10\",\"idactedebut\":\"ACT_INCONNU\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "idactedebut" "Création Mariage acte de début inexistant"

expect_problem 400 "Création Mariage acte de fin inexistant" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"$personne_b_id\",\"datedebut\":\"2023-01-10\",\"idactefin\":\"ACT_INCONNU\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "idactefin" "Création Mariage acte de fin inexistant"

expect_problem 400 "Création Mariage actes de début et fin identiques" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"$personne_b_id\",\"datedebut\":\"2023-01-10\",\"idactedebut\":\"ACT001\",\"idactefin\":\"ACT001\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "idactefin" "Création Mariage actes de début et fin identiques"

http_request -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"$personne_b_id\",\"datedebut\":\"2023-01-10\",\"idactedebut\":\"ACT001\",\"idactefin\":null}" \
  "$BASE_URL/api/v1/apj/mariages"
[[ "$HTTP_CODE" == "201" ]] ||
  fail "Création Mariage : HTTP 201 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Création Mariage"
mariage_id="$(python3 - "$HTTP_BODY" "$personne_a_id" "$personne_b_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
identifiant = value.get("id")
if not isinstance(identifiant, str) or not identifiant.startswith("MAR"):
    raise SystemExit(f"Identifiant Mariage invalide : {identifiant!r}")
attendu = {
    "id": identifiant,
    "idconjoint1": sys.argv[2],
    "idconjoint2": sys.argv[3],
    "datedebut": "2023-01-10",
    "idactedebut": "ACT001",
    "idactefin": None,
}
if value != attendu:
    raise SystemExit(f"Mariage créé incorrect : {value}")
print(identifiant)
PY
)"

expect_problem 400 "Création Mariage conjoint1 déjà marié" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"PER003\",\"datedebut\":\"2023-02-01\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "idconjoint1" "Création Mariage conjoint1 déjà marié"

expect_problem 400 "Création Mariage conjoint2 déjà marié" \
  -b "$COOKIE" \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"PER003\",\"idconjoint2\":\"$personne_b_id\",\"datedebut\":\"2023-02-01\"}" \
  "$BASE_URL/api/v1/apj/mariages"
assert_error_key "idconjoint2" "Création Mariage conjoint2 déjà marié"

http_request -b "$COOKIE" -X PUT \
  -H 'Content-Type: application/json' \
  -H "X-CSRF-Token: $csrf" \
  -d "{\"idconjoint1\":\"$personne_a_id\",\"idconjoint2\":\"$personne_b_id\",\"datedebut\":\"2023-01-15\",\"idactedebut\":\"ACT001\",\"idactefin\":null}" \
  "$BASE_URL/api/v1/apj/mariages/$mariage_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Modification Mariage sur lui-même : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
python3 - "$HTTP_BODY" "$mariage_id" "$personne_a_id" "$personne_b_id" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
attendu = {
    "id": sys.argv[2],
    "idconjoint1": sys.argv[3],
    "idconjoint2": sys.argv[4],
    "datedebut": "2023-01-15",
    "idactedebut": "ACT001",
    "idactefin": None,
}
if value != attendu:
    raise SystemExit(f"Mariage modifié incorrect : {value}")
PY

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/mariages?page=1&pageSize=25&idconjoint1=$personne_a_id"
[[ "$HTTP_CODE" == "200" ]] || fail "Liste Mariages filtrée : HTTP $HTTP_CODE"
assert_page_result 1 25 "Liste Mariages filtrée"
python3 - "$HTTP_BODY" "$mariage_id" <<'PY'
import json
import sys
rows = json.load(open(sys.argv[1], encoding='utf-8'))["rows"]
if len(rows) != 1 or rows[0].get("id") != sys.argv[2]:
    raise SystemExit(f"Liste Mariages filtrée incorrecte : {rows}")
PY

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/mariages/$mariage_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Mariage temporaire : HTTP 204 attendu, reçu $HTTP_CODE"
deleted_mariage_id="$mariage_id"
mariage_id=""
expect_problem 404 "Mariage supprimé introuvable" -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/mariages/$deleted_mariage_id"

http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/personnes/$personne_a_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Personne A temporaire : HTTP 204 attendu, reçu $HTTP_CODE"
personne_a_id=""
http_request -b "$COOKIE" -X DELETE \
  -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/personnes/$personne_b_id"
[[ "$HTTP_CODE" == "204" ]] ||
  fail "Suppression Personne B temporaire : HTTP 204 attendu, reçu $HTTP_CODE"
personne_b_id=""

# --- Tableau de bord --------------------------------------------------------

expect_problem 401 "Dashboard sans session" --max-time 6 \
  "$BASE_URL/api/v1/apj/dashboard?du=2024-01-01&au=2024-12-31"

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/dashboard?du=2024-01-01&au=2024-12-31"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Dashboard : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
assert_json_content_type "Dashboard"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
attendu = {
    "libelle": None,
    "du": "2024-01-01",
    "au": "2024-12-31",
    "totalActes": 4,
    "totalMontant": 17000,
    "montantMoyen": 4250,
    "nbVentes": 0,
    "totalVentes": 0,
    "nbAchats": 0,
    "totalAchats": 0,
    "nbLignesStock": 0,
    "valeurStock": 0,
    "parJour": [
        {"jour": "2024-01-15", "nb": 1, "montant": 2000},
        {"jour": "2024-02-10", "nb": 1, "montant": 3000},
        {"jour": "2024-03-20", "nb": 1, "montant": 2000},
        {"jour": "2024-04-05", "nb": 1, "montant": 10000},
    ],
    "parType": [
        {"idtypeacte": "CIN", "libelle": "Carte d'identite nationale",
         "nb": 1, "montant": 10000},
        {"idtypeacte": "RESIDENCE", "libelle": "Certificat de residence",
         "nb": 2, "montant": 4000},
        {"idtypeacte": "CERTIFICATION", "libelle": "Certification",
         "nb": 1, "montant": 3000},
    ],
    "parCommune": [
        {"idcommune": "COM003", "communelib": "Commune d'Ambatobe",
         "libelle": "Commune d'Ambatobe", "nb": 1, "montant": 10000},
        {"idcommune": "COM001", "communelib": "Commune d'Analamahitsy",
         "libelle": "Commune d'Analamahitsy", "nb": 2, "montant": 5000},
        {"idcommune": "COM004", "communelib": "Commune d'Ankadikely",
         "libelle": "Commune d'Ankadikely", "nb": 1, "montant": 2000},
        {"idcommune": "COM002", "communelib": "Commune d'Ivandry",
         "libelle": "Commune d'Ivandry", "nb": 0, "montant": 0},
        {"idcommune": "COM005", "communelib": "Commune de Talatamaty",
         "libelle": "Commune de Talatamaty", "nb": 0, "montant": 0},
    ],
}
if value != attendu:
    raise SystemExit(f"Dashboard par défaut incorrect : {value}")
PY

http_request -b "$COOKIE" \
  "$BASE_URL/api/v1/apj/dashboard?du=2024-01-01&au=2024-12-31&ordre=ASC"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "Dashboard ordre ASC : HTTP 200 attendu, reçu $HTTP_CODE ($(cat "$HTTP_BODY"))"
python3 - "$HTTP_BODY" <<'PY'
import json
import sys
value = json.load(open(sys.argv[1], encoding='utf-8'))
attendus = [
    ("COM002", "Commune d'Ivandry", 0, 0),
    ("COM005", "Commune de Talatamaty", 0, 0),
    ("COM004", "Commune d'Ankadikely", 1, 2000),
    ("COM001", "Commune d'Analamahitsy", 2, 5000),
    ("COM003", "Commune d'Ambatobe", 1, 10000),
]
obtenus = [
    (item.get("idcommune"), item.get("communelib"),
     item.get("nb"), item.get("montant"))
    for item in value.get("parCommune", [])
]
if obtenus != attendus:
    raise SystemExit(f"Dashboard ordre ASC incorrect : {obtenus}")
if value.get("parType") != [
        {"idtypeacte": "CIN", "libelle": "Carte d'identite nationale",
         "nb": 1, "montant": 10000},
        {"idtypeacte": "RESIDENCE", "libelle": "Certificat de residence",
         "nb": 2, "montant": 4000},
        {"idtypeacte": "CERTIFICATION", "libelle": "Certification",
         "nb": 1, "montant": 3000}]:
    raise SystemExit("Dashboard ASC : parType doit rester trié par montant")
PY

expect_problem 400 "Dashboard paramètres obligatoires absents" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/dashboard"
assert_error_key "du" "Dashboard paramètres obligatoires absents"
assert_error_key "au" "Dashboard paramètres obligatoires absents"

expect_problem 400 "Dashboard date du invalide" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/dashboard?du=01-01-2024&au=2024-12-31"
assert_error_key "du" "Dashboard date du invalide"

expect_problem 400 "Dashboard période inversée" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/dashboard?du=2024-12-31&au=2024-01-01"
assert_error_key "au" "Dashboard période inversée"

expect_problem 400 "Dashboard ordre invalide" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/dashboard?du=2024-01-01&au=2024-12-31&ordre=sideways"
assert_error_key "ordre" "Dashboard ordre invalide"

expect_problem 400 "Dashboard paramètre inconnu" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/dashboard?du=2024-01-01&au=2024-12-31&inconnu=1"
assert_error_key "inconnu" "Dashboard paramètre inconnu"

expect_problem 400 "Dashboard paramètre du répété" \
  -b "$COOKIE" "$BASE_URL/api/v1/apj/dashboard?du=2024-01-01&du=2024-01-02&au=2024-12-31"
assert_error_key "du" "Dashboard paramètre du répété"

expect_problem 405 "Dashboard en POST" \
  -b "$COOKIE" -X POST -H "X-CSRF-Token: $csrf" \
  "$BASE_URL/api/v1/apj/dashboard?du=2024-01-01&au=2024-12-31"
assert_header_equals "Allow" "GET" "Dashboard en POST"

# --- Nettoyage des anciennes pages JSP et ressources statiques --------------

for chemin in index.jsp pages/deconnexion.jsp assets/js/app.js; do
  code="$(status_for "$BASE_URL/$chemin")"
  [[ "$code" == "404" ]] ||
    fail "L'ancienne ressource /$chemin doit être supprimée (HTTP $code)"
done
webapp_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/src/main/webapp" && pwd)"
fichiers_webapp="$(cd "$webapp_dir" && find . -type f | sed 's#^\./##' | sort)"
[[ "$fichiers_webapp" == "WEB-INF/web.xml" ]] ||
  fail "backend/src/main/webapp doit ne contenir que WEB-INF/web.xml ($fichiers_webapp)"

echo "API smoke tests: OK"
