#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${APJ_TEST_BASE_URL:-http://localhost:4200}"
USER="${APJ_TEST_USER:-admin}"
PASSWORD="${APJ_TEST_PASSWORD:-test}"
logement_id=""
commune_legacy_id=""

COOKIE="$(mktemp)"
DENIED_COOKIE=""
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
  if [[ -n "$commune_legacy_id" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/communes/$commune_legacy_id" >/dev/null 2>&1 || true
  fi
  if [[ -n "$logement_id" ]]; then
    curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
      -H "X-CSRF-Token: $csrf" \
      "$BASE_URL/api/v1/apj/logements/$logement_id" >/dev/null 2>&1 || true
  fi
  curl -sS -o /dev/null -b "$COOKIE" -X DELETE \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/communes/$commune_id" >/dev/null 2>&1 || true
  if [[ -n "$DENIED_COOKIE" ]]; then
    rm -f "$DENIED_COOKIE"
  fi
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

commune_legacy_list_status="$(
  status_for --max-time 10 -b "$COOKIE" \
    "$BASE_URL/api/v1/communes?page=1&pageSize=25"
)"
[[ "$commune_legacy_list_status" == "200" ]] ||
  fail "La liste de l'ancien endpoint Commune doit retourner 200, reçu $commune_legacy_list_status"

commune_legacy_created="$(
  curl -sS --max-time 10 -b "$COOKIE" \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{"nom":"Commune test API historique temporaire"}' \
    "$BASE_URL/api/v1/communes"
)"
commune_legacy_id="$(python3 - "$commune_legacy_created" <<'PY'
import json
import sys
print(json.loads(sys.argv[1])["id"])
PY
)"
[[ -n "$commune_legacy_id" ]] ||
  fail "Création via l'ancien endpoint Commune impossible"

commune_legacy_modified="$(
  curl -sS --max-time 10 -b "$COOKIE" -X PUT \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{"nom":"Commune historique modifiee temporairement"}' \
    "$BASE_URL/api/v1/communes/$commune_legacy_id"
)"
python3 - "$commune_legacy_modified" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
if value.get("nom") != "Commune historique modifiee temporairement":
    raise SystemExit("Modification via l'ancien endpoint Commune impossible")
PY

commune_legacy_delete_status="$(
  status_for --max-time 10 -b "$COOKIE" -X DELETE \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/communes/$commune_legacy_id"
)"
[[ "$commune_legacy_delete_status" == "204" ]] ||
  fail "Suppression via l'ancien endpoint Commune doit retourner 204, reçu $commune_legacy_delete_status"
commune_legacy_id=""

communes_triees="$(
  curl -sS -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=id&order=asc"
)"
python3 - "$communes_triees" <<'PY'
import json
import sys
ids = [row["id"] for row in json.loads(sys.argv[1])["rows"]]
if ids != sorted(ids):
    raise SystemExit("Le tri ascendant des communes n'est pas appliqué")
PY

communes_triees_desc="$(
  curl -sS -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=id&order=desc"
)"
python3 - "$communes_triees_desc" <<'PY'
import json
import sys
ids = [row["id"] for row in json.loads(sys.argv[1])["rows"]]
if ids != sorted(ids, reverse=True):
    raise SystemExit("Le tri descendant des communes n'est pas appliqué")
PY

sort_invalide_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=nom%20DESC--&order=asc"
)"
[[ "$sort_invalide_status" == "400" ]] ||
  fail "Colonne de tri inconnue doit retourner 400, reçu $sort_invalide_status"

ordre_invalide_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&sort=nom&order=sideways"
)"
[[ "$ordre_invalide_status" == "400" ]] ||
  fail "Sens de tri invalide doit retourner 400, reçu $ordre_invalide_status"

filtre_inconnu_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/communes?page=1&pageSize=25&unknown=value"
)"
[[ "$filtre_inconnu_status" == "400" ]] ||
  fail "Filtre inconnu doit retourner 400, reçu $filtre_inconnu_status"

fokontany_filtre="$(
  curl -sS -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/fokontany?page=1&pageSize=25&idcommune=COM001"
)"
python3 - "$fokontany_filtre" <<'PY'
import json
import sys
rows = json.loads(sys.argv[1])["rows"]
if not rows or any(row.get("idcommune") != "COM001" for row in rows):
    raise SystemExit("Le filtre select exact Fokontany ne fonctionne pas")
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

actes_filtres="$(
  curl -sS -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/actes?page=1&pageSize=25&idtypeacte=AUTRE&dateacte=2026-12-25&montant=0&sort=dateacte&order=desc"
)"
python3 - "$actes_filtres" "$acte_id" <<'PY'
import json
import sys
ids = [row["id"] for row in json.loads(sys.argv[1])["rows"]]
if sys.argv[2] not in ids:
    raise SystemExit("Les filtres Acte type/date/nombre n'incluent pas l'acte créé")
PY

date_invalide_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/actes?page=1&pageSize=25&dateacte=25-12-2026"
)"
[[ "$date_invalide_status" == "400" ]] ||
  fail "Date de filtre invalide doit retourner 400, reçu $date_invalide_status"

nombre_invalide_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/actes?page=1&pageSize=25&montant=NaN"
)"
[[ "$nombre_invalide_status" == "400" ]] ||
  fail "Nombre de filtre invalide doit retourner 400, reçu $nombre_invalide_status"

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

logements_filtres="$(
  curl -sS -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/logements?page=1&pageSize=25&idfokontany=FOK001&nombrepersonnes=0&sort=nombrepersonnes&order=asc"
)"
python3 - "$logements_filtres" "$logement_id" <<'PY'
import json
import sys
ids = [row["id"] for row in json.loads(sys.argv[1])["rows"]]
if sys.argv[2] not in ids:
    raise SystemExit("Le filtre numérique Logement n'inclut pas le logement créé")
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

if [[ -n "${APJ_TEST_DENIED_USER:-}" || -n "${APJ_TEST_DENIED_PASSWORD:-}" ]]; then
  [[ -n "${APJ_TEST_DENIED_USER:-}" && -n "${APJ_TEST_DENIED_PASSWORD:-}" ]] ||
    fail "APJ_TEST_DENIED_USER et APJ_TEST_DENIED_PASSWORD doivent être définis ensemble"
  DENIED_COOKIE="$(mktemp)"
  denied_payload="$(python3 - "$APJ_TEST_DENIED_USER" "$APJ_TEST_DENIED_PASSWORD" <<'PY'
import json
import sys
print(json.dumps({"identifiant": sys.argv[1], "motdepasse": sys.argv[2]}))
PY
)"
  denied_login="$(
    curl -sS --max-time 10 -c "$DENIED_COOKIE" \
      -H 'Content-Type: application/json' \
      -d "$denied_payload" \
      "$BASE_URL/api/v1/auth/login"
  )"
  denied_csrf="$(python3 - "$denied_login" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
token = value.get("csrfToken")
if not token:
    raise SystemExit("Connexion du compte de test refusé impossible")
if not value.get("roles"):
    raise SystemExit("Le compte doit avoir des règles ACTIONROLE pour tester un refus explicite")
if value.get("superutilisateur"):
    raise SystemExit("Le compte de test refusé ne peut pas être superutilisateur")
print(token)
PY
)"
  denied_delete_status="$(
    status_for --max-time 10 -b "$DENIED_COOKIE" -X DELETE \
      -H "X-CSRF-Token: $denied_csrf" \
      "$BASE_URL/api/v1/apj/logements/$logement_id"
  )"
  [[ "$denied_delete_status" == "403" ]] ||
    fail "Suppression Logement sans droit doit retourner 403, reçu $denied_delete_status"

  logement_after_denial_status="$(
    status_for --max-time 10 -b "$COOKIE" "$BASE_URL/api/v1/apj/logements/$logement_id"
  )"
  [[ "$logement_after_denial_status" == "200" ]] ||
    fail "Un refus de suppression ne doit pas supprimer le Logement temporaire"
else
  echo "SKIP: test de refus de rôle (définir APJ_TEST_DENIED_USER et APJ_TEST_DENIED_PASSWORD)"
fi

logement_modified="$(
  curl -sS -b "$COOKIE" -X PUT \
    -H 'Content-Type: application/json' \
    -H "X-CSRF-Token: $csrf" \
    -d '{
      "idfokontany":"FOK001",
      "nom":"Logement test API modifie temporairement",
      "longitude":null,
      "latitude":null
    }' \
    "$BASE_URL/api/v1/apj/logements/$logement_id"
)"
python3 - "$logement_modified" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
if value.get("nom") != "Logement test API modifie temporairement":
    raise SystemExit("Modification Logement impossible")
if value.get("longitude") is not None or value.get("latitude") is not None:
    raise SystemExit("La modification doit préserver les coordonnées nulles")
PY

logement_delete_status="$(
  curl -sS -o /dev/null -w '%{http_code}' -b "$COOKIE" -X DELETE \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/logements/$logement_id"
)"
[[ "$logement_delete_status" == "204" ]] ||
  fail "Suppression Logement doit retourner 204, reçu $logement_delete_status"

echo "API smoke tests: OK"
