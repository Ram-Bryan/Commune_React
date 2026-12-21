#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/java" ]; then
    export PATH="$JAVA_HOME/bin:$PATH"
fi

if ! command -v ant >/dev/null 2>&1; then
    echo "ERROR: ant est requis." >&2
    exit 1
fi

if ! ls lib/*.jar >/dev/null 2>&1; then
    echo "ERROR: aucun jar dans backend/lib/." >&2
    echo "Dépose apj-core.jar, gson*.jar et ojdbc*.jar dans backend/lib/ (voir backend/lib/README.md)." >&2
    exit 1
fi

DEPLOY_DIR="${1:-${DEPLOY_DIR:-}}"
if [ -n "$DEPLOY_DIR" ]; then
    ant -f build.xml deploy -Ddeploy.dir="$DEPLOY_DIR"
else
    ant -f build.xml war
fi
