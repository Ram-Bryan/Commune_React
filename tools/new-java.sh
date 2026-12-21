#!/usr/bin/env bash
set -euo pipefail

# Crée un squelette de projet APJ Java (structure jar-based).
# Usage: ./tools/new-java.sh [nom-projet]
# Les fichiers sont créés vides: à remplir manuellement.

PROJECT_NAME="${1:-monprojet-java}"
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET="$BASE_DIR/$PROJECT_NAME"

if [ -e "$TARGET" ]; then
  echo "Erreur: '$TARGET' existe deja." >&2
  exit 1
fi

echo "Creation du squelette APJ Java dans: $TARGET"

# Dossiers
mkdir -p "$TARGET/lib"
mkdir -p "$TARGET/sql"
mkdir -p "$TARGET/src/main/resources"
mkdir -p "$TARGET/src/main/java/user"
mkdir -p "$TARGET/src/main/java/metier/exemple"
mkdir -p "$TARGET/src/main/webapp/WEB-INF/lib"
mkdir -p "$TARGET/src/main/webapp/apjplugins"
mkdir -p "$TARGET/src/main/webapp/assets/css"
mkdir -p "$TARGET/src/main/webapp/assets/js"
mkdir -p "$TARGET/src/main/webapp/assets/img"
mkdir -p "$TARGET/src/main/webapp/pages/elements"
mkdir -p "$TARGET/src/main/webapp/pages/popup"
mkdir -p "$TARGET/src/main/webapp/pages/exemple"

# Fichiers (vides)
touch "$TARGET/pom.xml"
touch "$TARGET/README.md"
touch "$TARGET/.gitignore"

touch "$TARGET/sql/00-apj-core.sql"
touch "$TARGET/sql/01-apj-sequences.sql"
touch "$TARGET/sql/02-metier.sql"

touch "$TARGET/src/main/resources/apj.properties"

touch "$TARGET/src/main/java/user/UserEJB.java"
touch "$TARGET/src/main/java/user/UserEJBBean.java"
touch "$TARGET/src/main/java/user/CreateObject.java"
touch "$TARGET/src/main/java/user/UpdateObject.java"
touch "$TARGET/src/main/java/user/ValiderObject.java"

touch "$TARGET/src/main/java/metier/exemple/Exemple.java"
touch "$TARGET/src/main/java/metier/exemple/ExempleFille.java"

touch "$TARGET/src/main/webapp/index.jsp"
touch "$TARGET/src/main/webapp/WEB-INF/web.xml"

touch "$TARGET/src/main/webapp/apjplugins/champdate.js"
touch "$TARGET/src/main/webapp/apjplugins/champcalcul.js"
touch "$TARGET/src/main/webapp/apjplugins/champautocomplete.js"
touch "$TARGET/src/main/webapp/apjplugins/addLine.js"
touch "$TARGET/src/main/webapp/apjplugins/moreAction.js"

touch "$TARGET/src/main/webapp/assets/css/app.css"
touch "$TARGET/src/main/webapp/assets/js/app.js"

touch "$TARGET/src/main/webapp/pages/module.jsp"
touch "$TARGET/src/main/webapp/pages/moduleLeger.jsp"
touch "$TARGET/src/main/webapp/pages/modulePopup.jsp"
touch "$TARGET/src/main/webapp/pages/security-login.jsp"
touch "$TARGET/src/main/webapp/pages/testLogin.jsp"
touch "$TARGET/src/main/webapp/pages/deconnexion.jsp"
touch "$TARGET/src/main/webapp/pages/index.jsp"
touch "$TARGET/src/main/webapp/pages/apresTarif.jsp"
touch "$TARGET/src/main/webapp/pages/apresMultiple.jsp"

touch "$TARGET/src/main/webapp/pages/popup/apresPopup.jsp"

touch "$TARGET/src/main/webapp/pages/elements/header.jsp"
touch "$TARGET/src/main/webapp/pages/elements/menu.jsp"
touch "$TARGET/src/main/webapp/pages/elements/footer.jsp"
touch "$TARGET/src/main/webapp/pages/elements/css.jsp"
touch "$TARGET/src/main/webapp/pages/elements/js.jsp"

touch "$TARGET/src/main/webapp/pages/exemple/exemple-saisie.jsp"
touch "$TARGET/src/main/webapp/pages/exemple/exemple-fiche.jsp"
touch "$TARGET/src/main/webapp/pages/exemple/exemple-liste.jsp"

# Marqueurs pour les jars a deposer manuellement
touch "$TARGET/lib/.put-apj-core-jar-here"
touch "$TARGET/src/main/webapp/WEB-INF/lib/.put-apj-core-and-ojdbc-jars-here"

echo
echo "Squelette cree."
echo "Prochaines etapes:"
echo "  1. Lire tools/new-java.md (guide de remplissage)"
echo "  2. Copier apj-core.jar dans $PROJECT_NAME/lib/ (et/ou WEB-INF/lib selon ton build)"
echo "  3. Copier le driver DB (ojdbc) dans WEB-INF/lib/ si besoin"
echo "  4. Remplir les fichiers vides"
