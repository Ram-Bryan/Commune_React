package commune.api;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonPrimitive;
import historique.MapUtilisateur;
import user.AuthException;
import user.UserEJBBean;
import utilisateur.ActionRole;

import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import java.io.Reader;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Authentification JSON sur session HTTP (cookie JSESSIONID).
 *
 * Routes :
 * - POST /api/v1/auth/login  : ouvre la session APJ (attribut "u").
 * - POST /api/v1/auth/logout : ferme la session APJ.
 * - GET  /api/v1/auth/me     : retourne l'utilisateur et ses rôles courants.
 */
public class AuthServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;
    private static final Gson GSON = new GsonBuilder().disableHtmlEscaping().create();
    private static final int DUREE_SESSION_SECONDES = 216000;

    private interface Action {
        void executer() throws Exception;
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action() {
            @Override
            public void executer() throws Exception {
                String operation = operation(req);
                if ("me".equals(operation)) {
                    UserEJBBean utilisateur = SessionApj.exiger(req);
                    ecrireJson(resp, HttpServletResponse.SC_OK,
                            utilisateurJson(utilisateur, req.getSession(false)));
                } else if ("login".equals(operation) || "logout".equals(operation)) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                } else {
                    throw ApiException.introuvable("Ressource inconnue.");
                }
            }
        });
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action() {
            @Override
            public void executer() throws Exception {
                String operation = operation(req);
                if ("login".equals(operation)) {
                    connecter(req, resp);
                } else if ("logout".equals(operation)) {
                    deconnecter(req, resp);
                } else if ("me".equals(operation)) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                } else {
                    throw ApiException.introuvable("Ressource inconnue.");
                }
            }
        });
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action() {
            @Override
            public void executer() throws ApiException {
                throw ApiException.methodeNonAutorisee(req.getMethod());
            }
        });
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action() {
            @Override
            public void executer() throws ApiException {
                throw ApiException.methodeNonAutorisee(req.getMethod());
            }
        });
    }

    private void traiter(HttpServletRequest req, HttpServletResponse resp, Action action) {
        try {
            req.setCharacterEncoding("UTF-8");
            action.executer();
        } catch (ApiException e) {
            ecrireProbleme(resp, e);
        } catch (AuthException e) {
            ecrireProbleme(resp, e.isAuthentifie() ? ApiException.interdit() : ApiException.nonAuthentifie());
        } catch (Exception e) {
            log("Erreur inattendue sur " + req.getMethod() + " " + req.getRequestURI(), e);
            ecrireProbleme(resp, ApiException.interne());
        }
    }

    private void connecter(HttpServletRequest req, HttpServletResponse resp)
            throws IOException, ApiException {
        JsonObject body = lireCorps(req);
        Map<String, List<String>> errors = new LinkedHashMap<String, List<String>>();
        for (Map.Entry<String, JsonElement> entree : body.entrySet()) {
            String cle = entree.getKey();
            if (!"identifiant".equals(cle) && !"motdepasse".equals(cle)) {
                errors.put(cle, Collections.singletonList("Champ non autorisé."));
            }
        }
        String identifiant = lireChaine(body, "identifiant", errors);
        String motdepasse = lireChaine(body, "motdepasse", errors);
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }

        UserEJBBean bean = new UserEJBBean();
        try {
            bean.testLogin(identifiant, motdepasse, null, null);
        } catch (AuthException e) {
            throw ApiException.identifiantsInvalides();
        } catch (Exception e) {
            String message = e.getMessage();
            if (message != null && (message.toLowerCase().contains("identifiant")
                    || message.toLowerCase().contains("mot de passe")
                    || message.toLowerCase().contains("cryptage"))) {
                throw ApiException.identifiantsInvalides();
            }
            log("Erreur pendant la connexion APJ", e);
            throw ApiException.interne();
        }

        HttpSession session = req.getSession(true);
        try {
            req.changeSessionId();
        } catch (IllegalStateException ignore) {
            // Session déjà renouvelée par le conteneur.
        }
        session.setMaxInactiveInterval(DUREE_SESSION_SECONDES);
        session.setAttribute(SessionApj.ATTRIBUT_UTILISATEUR, bean);
        SessionApj.nouveauJetonCsrf(session);
        ecrireJson(resp, HttpServletResponse.SC_OK, utilisateurJson(bean, session));
    }

    private void deconnecter(HttpServletRequest req, HttpServletResponse resp) {
        HttpSession session = req.getSession(false);
        if (session != null) {
            Object valeur = session.getAttribute(SessionApj.ATTRIBUT_UTILISATEUR);
            if (valeur instanceof UserEJBBean) {
                ((UserEJBBean) valeur).ejbRemove();
            }
            session.removeAttribute(SessionApj.ATTRIBUT_UTILISATEUR);
            session.invalidate();
        }
        resp.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    private static String lireChaine(JsonObject body, String champ, Map<String, List<String>> errors) {
        JsonElement element = body.get(champ);
        if (element == null || !element.isJsonPrimitive() || !((JsonPrimitive) element).isString()) {
            errors.put(champ, Collections.singletonList("Le champ " + champ + " est obligatoire."));
            return null;
        }
        String valeur = element.getAsString();
        if (valeur.trim().isEmpty()) {
            errors.put(champ, Collections.singletonList("Le champ " + champ + " est obligatoire."));
            return null;
        }
        return "identifiant".equals(champ) ? valeur.trim() : valeur;
    }

    private static JsonObject lireCorps(HttpServletRequest req) throws IOException, ApiException {
        try (Reader reader = req.getReader()) {
            JsonElement element;
            try {
                element = GSON.fromJson(reader, JsonElement.class);
            } catch (JsonParseException e) {
                throw ApiException.requeteInvalide("Le corps de la requête doit être un objet JSON valide.");
            }
            if (element == null || !element.isJsonObject()) {
                throw ApiException.requeteInvalide("Le corps de la requête doit être un objet JSON.");
            }
            return element.getAsJsonObject();
        }
    }

    private static String operation(HttpServletRequest req) throws ApiException {
        String pathInfo = req.getPathInfo();
        if (pathInfo == null || pathInfo.isEmpty() || "/".equals(pathInfo)) {
            return null;
        }
        if (!pathInfo.startsWith("/")) {
            return null;
        }
        String reste = pathInfo.substring(1);
        if (reste.isEmpty() || reste.contains("/")) {
            return null;
        }
        return reste;
    }

    private static JsonObject utilisateurJson(UserEJBBean bean, HttpSession session) {
        MapUtilisateur utilisateur = bean.getUser();
        JsonObject json = new JsonObject();
        if (utilisateur != null) {
            json.addProperty("id", utilisateur.getTuppleID());
            json.addProperty("loginuser", utilisateur.getLoginuser());
            json.addProperty("nomuser", utilisateur.getNomuser());
            json.addProperty("idrole", utilisateur.getIdrole());
            json.addProperty("rang", utilisateur.getRang());
        }
        json.addProperty("superutilisateur", bean.isSuperUser());

        JsonArray roles = new JsonArray();
        ActionRole[] actionRoles = bean.getActionRole();
        if (actionRoles != null) {
            for (ActionRole role : actionRoles) {
                if (role == null) {
                    continue;
                }
                JsonObject roleJson = new JsonObject();
                ajouter(roleJson, "id", role.getId());
                ajouter(roleJson, "nomtableobjet", role.getNomTableObjet());
                ajouter(roleJson, "action", role.getAction());
                roleJson.addProperty("roleminimum", role.getRoleminimum());
                ajouter(roleJson, "direction", role.getDirection());
                ajouter(roleJson, "groupeTable", role.getGroupeTable());
                roles.add(roleJson);
            }
        }
        json.add("roles", roles);
        Object csrfToken = session == null ? null : session.getAttribute(SessionApj.ATTRIBUT_CSRF);
        if (csrfToken instanceof String) {
            json.addProperty("csrfToken", (String) csrfToken);
        }
        return json;
    }

    private static void ajouter(JsonObject objet, String cle, String valeur) {
        if (valeur != null) {
            objet.addProperty(cle, valeur);
        }
    }

    private static void ecrireJson(HttpServletResponse resp, int status, JsonElement body) throws IOException {
        resp.setStatus(status);
        resp.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json; charset=UTF-8");
        resp.setHeader("Cache-Control", "no-store");
        resp.getWriter().write(GSON.toJson(body));
    }

    private static void ecrireProbleme(HttpServletResponse resp, ApiException e) {
        try {
            if (!resp.isCommitted()) {
                resp.resetBuffer();
                resp.setStatus(e.getStatus());
                resp.setCharacterEncoding("UTF-8");
                resp.setContentType("application/problem+json; charset=UTF-8");
                resp.getWriter().write(GSON.toJson(e.versJson()));
            }
        } catch (IOException ignore) {
            // Réponse déjà compromise.
        }
    }
}
