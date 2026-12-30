#!/usr/bin/env bash
set -euo pipefail

# Smoke-tests en lecture seule des ressources APJ achat/vente/stock.
# Usage : APJ_TEST_BASE_URL=http://localhost:8080/commune ./backend/test-achat-vente-api.sh

export APJ_TEST_BASE_URL="${APJ_TEST_BASE_URL:-http://localhost:8080/commune}"
export APJ_TEST_USER="${APJ_TEST_USER:-admin}"
export APJ_TEST_PASSWORD="${APJ_TEST_PASSWORD:-test}"

python3 - <<'PY'
import datetime
import http.cookiejar
import json
import os
import urllib.error
import urllib.parse
import urllib.request

base = os.environ["APJ_TEST_BASE_URL"].rstrip("/") + "/api/v1"
client = urllib.request.build_opener(
    urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

def request(path, method="GET", body=None, csrf=None):
    headers = {}
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")
    if csrf:
        headers["X-CSRF-Token"] = csrf
    req = urllib.request.Request(base + path, data=data, headers=headers, method=method)
    try:
        with client.open(req, timeout=20) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()

def json_request(path, method="GET", body=None, csrf=None):
    status, raw = request(path, method, body, csrf)
    try:
        value = json.loads(raw)
    except Exception as error:
        raise AssertionError(f"{method} {path}: HTTP {status}, JSON invalide: {error}")
    return status, value

status, login = json_request("/auth/login", "POST", {
    "identifiant": os.environ["APJ_TEST_USER"],
    "motdepasse": os.environ["APJ_TEST_PASSWORD"],
})
assert status == 200, f"Login admin: HTTP {status}: {login}"
csrf = login.get("csrfToken")
assert csrf, "Jeton CSRF absent de la réponse login"

status, metadata = json_request("/apj/metadata")
assert status == 200, f"Métadonnées: HTTP {status}: {metadata}"
resources = metadata["resources"]
lookups = metadata["lookups"]
assert "bons-livraison-client" in resources, "Ressource APJ_BL_CLIENT_CPL absente"
assert "factures-fournisseur" in resources and "ventes" in resources

checked = 0
failures = []
rows = {}
for name, definition in resources.items():
    if not definition.get("exposed"):
        continue
    path = "/apj/" + urllib.parse.quote(name, safe="") + "?page=1&pageSize=25"
    code, result = json_request(path)
    checked += 1
    if code != 200:
        failures.append(f"liste {name}: HTTP {code}: {result}")
    else:
        rows[name] = result.get("rows", [])

for name in lookups:
    if name in {"lots-disponibles", "lignes-vente"}:
        continue
    path = "/apj/lookups/" + urllib.parse.quote(name, safe="")
    path += "?" + urllib.parse.urlencode({"q": "ab", "limit": 5})
    code, result = json_request(path)
    checked += 1
    if code != 200:
        failures.append(f"lookup {name}: HTTP {code}: {result}")

ventes = rows.get("ventes", [])
if ventes:
    path = "/apj/lookups/lignes-vente?" + urllib.parse.urlencode({
        "q": "ab", "limit": 5, "idvente": ventes[0].get("id", "")})
    code, result = json_request(path)
    checked += 1
    if code != 200:
        failures.append(f"lookup lignes-vente: HTTP {code}: {result}")
else:
    print("SKIP lookup lignes-vente: aucune vente de référence")

code, products = json_request("/apj/produits?page=1&pageSize=200")
code, stores = json_request("/apj/magasins?page=1&pageSize=200")
products = products.get("rows", []) if code == 200 else []
stores = stores.get("rows", []) if code == 200 else []
product = next((p for p in products if (p.get("typestock") or "").upper() != "CUMP"), None)
if product and stores:
    path = "/apj/lookups/lots-disponibles?" + urllib.parse.urlencode({
        "q": "ab", "limit": 5,
        "idproduit": product.get("id", ""),
        "idmagasin": stores[0].get("id", "")})
    code, result = json_request(path)
    checked += 1
    if code != 200:
        failures.append(f"lookup lots-disponibles: HTTP {code}: {result}")
else:
    print("SKIP lookup lots-disponibles: aucun produit non-CUMP ou magasin")

today = datetime.date.today().isoformat()
start = today[:8] + "01"
code, result = json_request(f"/apj/dashboard?du={start}&au={today}")
checked += 1
if code != 200:
    failures.append(f"dashboard: HTTP {code}: {result}")

code, result = json_request("/apj/types-stock", "POST", {}, csrf)
checked += 1
if code != 403:
    failures.append(f"protection lecture seule types-stock: HTTP {code}, 403 attendu: {result}")

print(f"Vérifications APJ réussies: {checked} requêtes; "
      f"{sum(bool(v.get('exposed')) for v in resources.values())} ressources, "
      f"{len(lookups)} lookups déclarés.")
if failures:
    for failure in failures:
        print("FAIL " + failure)
    raise SystemExit(1)
print("PASS")
PY
