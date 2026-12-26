#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${APJ_TEST_BASE_URL:-http://localhost:4200}"
USER="${APJ_TEST_USER:-admin}"
PASSWORD="${APJ_TEST_PASSWORD:-test}"
logement_id=""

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

lookup_communes="$(
  curl -sS -b "$COOKIE" \
    "$BASE_URL/api/v1/apj/lookups/communes?q=Ana&limit=5"
)"
python3 - "$lookup_communes" <<'PY'
import json
import sys
data = json.loads(sys.argv[1])
items = data.get("items")
if not isinstance(items, list) or len(items) > 5:
    raise SystemExit("Le lookup communes doit retourner une liste bornée")
for item in items:
    if not isinstance(item.get("value"), str) or not isinstance(item.get("label"), str):
        raise SystemExit("Le format des items de lookup est invalide")
PY

lookup_q_court_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/lookups/communes?q=A"
)"
[[ "$lookup_q_court_status" == "400" ]] ||
  fail "Un terme de lookup trop court doit retourner 400, reçu $lookup_q_court_status"

lookup_q_absent_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/lookups/communes?limit=5"
)"
[[ "$lookup_q_absent_status" == "400" ]] ||
  fail "Un lookup sans q doit retourner 400, reçu $lookup_q_absent_status"

lookup_q_reserve_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/lookups/communes?q=An%25"
)"
[[ "$lookup_q_reserve_status" == "400" ]] ||
  fail "Un terme de lookup réservé doit retourner 400, reçu $lookup_q_reserve_status"

lookup_limit_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/lookups/communes?q=Ana&limit=101"
)"
[[ "$lookup_limit_status" == "400" ]] ||
  fail "Une limite de lookup hors bornes doit retourner 400, reçu $lookup_limit_status"

lookup_inconnu_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/lookups/inconnue?q=Ana"
)"
[[ "$lookup_inconnu_status" == "404" ]] ||
  fail "Un lookup inconnu doit retourner 404, reçu $lookup_inconnu_status"

lookup_post_status="$(
  status_for -b "$COOKIE" --max-time 6 -X POST \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/lookups/communes?q=Ana"
)"
[[ "$lookup_post_status" == "405" ]] ||
  fail "Un lookup en POST doit retourner 405, reçu $lookup_post_status"

lookup_post_allow="$(
  curl -sS -D - -o /dev/null -b "$COOKIE" --max-time 6 -X POST \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/lookups/communes?q=Ana" \
    | tr -d '\r' | awk 'tolower($1) == "allow:" {print $2}'
)"
[[ "$lookup_post_allow" == "GET" ]] ||
  fail "Un lookup en POST doit annoncer Allow: GET, reçu '$lookup_post_allow'"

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

acte_updated="$(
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
        "designation":"Test API maître-détail modifié"
      },
      "lignesAjoutees":[{"idpersonne":"PER002"}],
      "lignesModifiees":[],
      "lignesSupprimees":[]
    }' \
    "$BASE_URL/api/v1/apj/actes/$acte_id/actions/save-with-details"
)"
python3 - "$acte_updated" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
parent = value.get("parent") or {}
if parent.get("designation") != "Test API maître-détail modifié":
    raise SystemExit("Modification maître/détail du parent non appliquée")
details = value.get("details")
if not isinstance(details, list) or not any(d.get("idpersonne") == "PER002" for d in details):
    raise SystemExit("Ajout de ligne maître/détail non appliqué")
PY

action_inconnue_status="$(
  status_for -b "$COOKIE" --max-time 6 -X POST \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/actes/$acte_id/actions/inconnue"
)"
[[ "$action_inconnue_status" == "404" ]] ||
  fail "Action inconnue doit retourner 404, reçu $action_inconnue_status"

action_get_status="$(
  status_for -b "$COOKIE" --max-time 6 \
    "$BASE_URL/api/v1/apj/actes/$acte_id/actions/valider"
)"
[[ "$action_get_status" == "405" ]] ||
  fail "Action en GET doit retourner 405, reçu $action_get_status"

acte_annule="$(
  curl -sS -b "$COOKIE" -X POST \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/actes/$acte_id/actions/annuler"
)"
python3 - "$acte_annule" <<'PY'
import json
import sys
value = json.loads(sys.argv[1])
parent = value.get("parent") or {}
if parent.get("etat") != 0:
    raise SystemExit("L'action annuler doit positionner l'état à 0")
if not isinstance(value.get("details"), list):
    raise SystemExit("L'action doit retourner le détail maître/détail")
PY

action_etat_invalide_status="$(
  status_for -b "$COOKIE" --max-time 6 -X POST \
    -H "X-CSRF-Token: $csrf" \
    "$BASE_URL/api/v1/apj/actes/$acte_id/actions/valider"
)"
[[ "$action_etat_invalide_status" == "400" ]] ||
  fail "Valider un acte annulé doit retourner 400, reçu $action_etat_invalide_status"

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
