# Dépendances du backend

Les jars ne sont pas versionnés (voir `.gitignore`). Déposer ici les dépendances
nécessaires à la compilation et à l'exécution :

## `backend/lib/` — empaquetés dans le WAR

| Jar | Rôle |
|---|---|
| `apj-core.jar` | Framework APJ (`bean.*`, `utilitaire.*`, `affichage.*`, `user.*`) |
| `apj-core2.jar` | Complément APJ (`utilisateur.ActionRole`, etc.) |
| `gson-*.jar` | Sérialisation JSON (APJ et API REST) |
| `ojdbc8.jar` ou `ojdbc17.jar` | Driver Oracle, à choisir selon le JDK utilisé |
| `httpclient-4.3.4.jar` | Client HTTP référencé par `apj-core.jar` |
| `httpcore-4.3.2.jar` | Dépendance de `httpclient` |
| `httpmime-4.3.jar` | Dépendance multipart de `httpclient` |
| `commons-logging-1.1.1.jar` | Dépendance de journalisation de `httpclient` |
| `commons-codec-1.11.jar` | Dépendance d'encodage de `httpclient` |

## `backend/lib/provided/` — compilation uniquement, non copiés dans le WAR

| Jar | Rôle |
|---|---|
| `javax.servlet-api-*.jar` | API Servlet (`javax.servlet`, fournie par Tomcat/WildFly) |
| `javax.ejb.jar` | API EJB (`javax.ejb.Remote` utilisé par `UserEJBRemote`) |
| `jsp-api-*.jar` | API JSP si nécessaire à la compilation |

> Le squelette utilise `javax.servlet` (Java EE / Tomcat 9). Ne pas utiliser
> `jakarta.servlet-api` sans migrer les imports et le conteneur.

> Les classes de `apj-core.jar` référencent Apache HttpClient à l'exécution,
> y compris pendant l'authentification APJ. Sans ces jars, le WAR peut compiler
> mais échouer avec `NoClassDefFoundError`.
