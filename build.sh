#!/usr/bin/env bash
set -e

# ---- Defaults (override by exporting before running the script) ----
#  export WILDFLY_HOME="${WILDFLY_HOME:-/home/bryan/Softwares/Wildfly/wildfly-10}"
export WILDFLY_HOME="${WILDFLY_HOME:-/home/itu/Softwares/wildfly/wildfly-10}"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-8-openjdk-amd64}"

# Refuse to build with the wrong JDK
if [ ! -x "$JAVA_HOME/bin/javac" ]; then
    echo "ERROR: javac not found in $JAVA_HOME" >&2
    exit 1
fi

JAVAC_VERSION=$("$JAVA_HOME/bin/javac" -version 2>&1)
case "$JAVAC_VERSION" in
    1.8.*|javac\ 1.8.*) ;;
    *) echo "WARNING: expected JDK 8, got: $JAVAC_VERSION" >&2 ;;
esac

export PATH="$JAVA_HOME/bin:$PATH"

# Default deploy.dir if not specified
DEPLOY_DIR="${1:-$WILDFLY_HOME/standalone/deployments}"

# Compiler et déployer le projet
ant -f build.xml -Ddeploy.dir="$DEPLOY_DIR"

# Exécuter les tests du Main sans démarrer WildFly
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EJB_JAR="$ROOT_DIR/build-file/ear/arbiochem-ejb.jar"
LIBS="$ROOT_DIR/build-file/lib/*"

if [ ! -f "$EJB_JAR" ]; then
    echo "ERROR: JAR EJB introuvable: $EJB_JAR" >&2
    exit 1
fi

echo ""
echo "Exécution de main.Main avec le framework compilé..."
"$JAVA_HOME/bin/java" -cp "$EJB_JAR:$LIBS" main.Main