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

BASE_URL="${APJ_TEST_BASE_URL:-http://localhost:4200}"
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
  printf '{"parent":{"idtypeacte":"AUTRE","idcommune":"COM001","iddemandeur":"PER001","dateacte":"2026-12-25","dateevenement":null,"idlogement":%s,"designation":"%s"},"lignesAjoutees":%s,"lignesModifiees":%s,"lignesSupprimees":%s}' \
    "$idlogement" "$designation" "$ajoutees" "$modifiees" "$supprimees"
}

# --- Authentification et erreurs générales ---------------------------------

expect_problem 401 "GET sans session" --max-time 6 \
  "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25"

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

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/communes/$commune_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "GET Commune par id : HTTP 200 attendu, reçu $HTTP_CODE"
assert_json_content_type "GET Commune par id"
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
ids = [row["id"] for row in json.load(open(sys.argv[1], encoding='utf-8'))["rows"]]
if ids != sorted(ids):
    raise SystemExit("Le tri ascendant des communes n'est pas appliqué")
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

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/fokontany/$fokontany_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "GET Fokontany par id : HTTP 200 attendu, reçu $HTTP_CODE"
assert_json_content_type "GET Fokontany par id"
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
if [[ "$DB_CHECK" == "1" ]]; then
  coordonnees_creation="$(sql_scalar "SELECT CASE WHEN LONGITUDE = 0 AND LATITUDE = 0 THEN '0|0' ELSE NVL(TO_CHAR(LONGITUDE),'NULL') || '|' || NVL(TO_CHAR(LATITUDE),'NULL') END FROM LOGEMENT WHERE ID='$logement_id';")"
  [[ "$coordonnees_creation" == "0|0" ]] ||
    fail "Coordonnées Logement créées en base : 0|0 attendu, trouvé '$coordonnees_creation'"
fi

http_request -b "$COOKIE" "$BASE_URL/api/v1/apj/logements/$logement_id"
[[ "$HTTP_CODE" == "200" ]] ||
  fail "GET Logement par id : HTTP 200 attendu, reçu $HTTP_CODE"
assert_json_content_type "GET Logement par id"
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
ids = [row["id"] for row in json.load(open(sys.argv[1], encoding='utf-8'))["rows"]]
if sys.argv[2] not in ids:
    raise SystemExit("Le filtre numérique Logement n'inclut pas le logement créé")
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

echo "API smoke tests: OK"
