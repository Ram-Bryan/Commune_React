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

logement_created="$(
  curl -sS -b "$COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{
      "idfokontany":"FOK001",
      "nom":"Logement test API temporaire",
      "longitude":null,
      "latitude":null
    }' \
    "$BASE_URL/api/v1/apj/logements"
)"
logement_id="$(python3 - "$logement_created" <<'PY'
import json
import sys
print(json.loads(sys.argv[1]).get("id", ""))
PY
)"
[[ -n "$logement_id" ]] ||
  fail "Création Logement avec coordonnées nulles impossible"

python3 - "$logement_created" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
if value.get("longitude") is not None or value.get("latitude") is not None:
    raise SystemExit("Les coordonnées Logement doivent rester nulles")
PY

logement_detail="$(
  curl -sS -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/logements/$logement_id"
)"
python3 - "$logement_detail" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
if value.get("nombrepersonnes") != 0:
    raise SystemExit("La fiche Logement doit exposer le nombre d'occupants actuels")
if value.get("occupants") != []:
    raise SystemExit("La fiche Logement doit exposer une liste vide sans occupant")
PY

logement_invalid_status="$(
  curl -sS -o /dev/null -w '%{http_code}' -b "$COOKIE" \
    -X PUT \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{
      "idfokontany":"FOK001",
      "nom":"Logement test API invalide",
      "longitude":181,
      "latitude":-18.9
    }' \
    "$BASE_URL/api/v1/apj/logements/$logement_id"
)"
[[ "$logement_invalid_status" == "400" ]] ||
  fail "Longitude hors limites doit retourner 400, reçu $logement_invalid_status"

logement_delete_status="$(
  curl -sS -o /dev/null -w '%{http_code}' -b "$COOKIE" -X DELETE \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/logements/$logement_id"
)"
[[ "$logement_delete_status" == "204" ]] ||
  fail "Suppression Logement doit retourner 204, reçu $logement_delete_status"

echo "API smoke tests: OK"
