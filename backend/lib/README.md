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

## `backend/lib/provided/` — compilation uniquement, non copiés dans le WAR

| Jar | Rôle |
|---|---|
| `javax.servlet-api-*.jar` | API Servlet (`javax.servlet`, fournie par Tomcat/WildFly) |
| `javax.ejb.jar` | API EJB (`javax.ejb.Remote` utilisé par `UserEJBRemote`) |
| `jsp-api-*.jar` | API JSP si nécessaire à la compilation |

> Le squelette utilise `javax.servlet` (Java EE / Tomcat 9). Ne pas utiliser
> `jakarta.servlet-api` sans migrer les imports et le conteneur.
