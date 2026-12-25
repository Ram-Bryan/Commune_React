#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${APJ_TEST_BASE_URL:-http://localhost:4200}"
USER="${APJ_TEST_USER:-admin}"
PASSWORD="${APJ_TEST_PASSWORD:-test}"

COOKIE="$(mktemp)"
trap 'rm -f "$COOKIE"' EXIT

fail() {
  echo "FAIL: $*" >&2
  exit 1
}

status_for() {
  curl -sS -o /dev/null -w '%{http_code}' "$@"
}

unauthenticated="$(status_for --max-time 6 "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25")"
[[ "$unauthenticated" == "401" ]] ||
  fail "GET sans session doit retourner 401, reçu $unauthenticated"

login="$(
  curl -sS -c "$COOKIE" \
    -H 'Content-Type: application/json' \
    -d "{\"identifiant\":\"$USER\",\"motdepasse\":\"$PASSWORD\"}" \
    "$BASE_URL/api/v1/auth/login"
)"
csrf="$(python3 - "$login" <<'PY'
import json
import sys
print(json.loads(sys.argv[1])["csrfToken"])
PY
)"

unknown_status="$(status_for -b "$COOKIE" --max-time 6 \
  "$BASE_URL/api/v1/apj/inconnue?page=1&pageSize=25")"
[[ "$unknown_status" == "404" ]] ||
  fail "Ressource inconnue doit retourner 404, reçu $unknown_status"

commune_created="$(
  curl -sS -b "$COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{"nom":"Commune test API temporaire"}' \
    "$BASE_URL/api/v1/apj/communes"
)"
commune_id="$(python3 - "$commune_created" <<'PY'
import json
import sys
print(json.loads(sys.argv[1])["id"])
PY
)"

cleanup() {
  curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/communes/$commune_id" >/dev/null 2>&1 || true
}
trap 'cleanup; rm -f "$COOKIE"' EXIT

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

invalid_status="$(
  curl -sS -o /dev/null -w '%{http_code}' -b "$COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{
      "parent":{
        "idtypeacte":"AUTRE",
        "idcommune":"COM001",
        "iddemandeur":"PER001",
        "dateacte":"2026-12-25",
        "dateevenement":null,
        "idlogement":null,
        "designation":"Test API temporaire"
      },
      "lignesAjoutees":[],
      "lignesModifiees":[{"id":"APE999","idpersonne":"PER002"}],
      "lignesSupprimees":[]
    }' \
    "$BASE_URL/api/v1/apj/actes/ACT001/actions/save-with-details"
)"
[[ "$invalid_status" == "400" ]] ||
  fail "Ligne maître/détail étrangère doit retourner 400, reçu $invalid_status"

acte_created="$(
  curl -sS -b "$COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{
      "parent":{
        "idtypeacte":"AUTRE",
        "idcommune":"COM001",
        "iddemandeur":"PER001",
        "dateacte":"2026-12-25",
        "dateevenement":null,
        "idlogement":null,
        "designation":"Test API maître-détail temporaire"
      },
      "lignesAjoutees":[{"idpersonne":"PER001"}],
      "lignesModifiees":[],
      "lignesSupprimees":[]
    }' \
    "$BASE_URL/api/v1/apj/actes/actions/save-with-details"
)"
acte_id="$(python3 - "$acte_created" <<'PY'
import json
import sys
print(json.loads(sys.argv[1])["parent"]["id"])
PY
)"

cleanup_acte() {
  curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/actes/$acte_id" >/dev/null 2>&1 || true
}
trap 'cleanup_acte; cleanup; rm -f "$COOKIE"' EXIT

python3 - "$acte_created" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
details = value.get("details")
if not isinstance(details, list) or not details:
    raise SystemExit("Création maître/détail sans ligne")
PY

echo "API smoke tests: OK"
