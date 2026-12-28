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
    echo "Dépose apj-core.jar, apj-core2.jar, gson*.jar et ojdbc*.jar dans backend/lib/ (voir backend/lib/README.md)." >&2
    exit 1
fi

# Usage : ./build.sh [--no-deploy] [dossier_webapps]
# Priorité : argument > DEPLOY_DIR > CATALINA_HOME/TOMCAT_HOME/TOMCAT_9_HOME > Tomcat local.
WAR_ONLY=0
if [ "${1:-}" = "--no-deploy" ] || [ "${1:-}" = "--war-only" ]; then
    WAR_ONLY=1
    shift
fi

DEPLOY_DIR="${1:-${DEPLOY_DIR:-}}"
if [ "$WAR_ONLY" -eq 0 ] && [ -z "$DEPLOY_DIR" ]; then
    for tomcat in "${CATALINA_HOME:-}" "${TOMCAT_HOME:-}" "${TOMCAT_9_HOME:-}" "$HOME/Dev/L3/S5/Tomcat_9"; do
        if [ -n "$tomcat" ] && [ -d "$tomcat/webapps" ]; then
            DEPLOY_DIR="$tomcat/webapps"
            break
        fi
    done
fi

if [ "$WAR_ONLY" -eq 0 ] && [ -n "$DEPLOY_DIR" ]; then
    if [ -d "$DEPLOY_DIR/commune" ]; then
        rm -rf "$DEPLOY_DIR/commune"
    fi
    ant -f build.xml deploy -Ddeploy.dir="$DEPLOY_DIR"
    echo "WAR copié dans $DEPLOY_DIR/commune.war"
else
    ant -f build.xml war
    echo "WAR généré uniquement (déploiement ignoré)."
fi
