#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-8-openjdk-amd64}"
export PATH="$JAVA_HOME/bin:$PATH"
TOMCAT_DIR="${TOMCAT_DIR:-/home/bryan/Softwares/Tomcat/tomcat-9}"

ant -f "$ROOT_DIR/build-tomcat.xml" deploy
"$TOMCAT_DIR/bin/catalina.sh" start
printf '\nCommune: http://localhost:8088/commune/\n'
