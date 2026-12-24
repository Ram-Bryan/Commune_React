package commune.api;

import bean.ValidationException;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonPrimitive;
import user.AuthException;
import user.UserEJBBean;

import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.Reader;
import java.net.URLDecoder;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * API REST des communes : /api/v1/communes et /api/v1/communes/{id}.
 *
 * Contrat : api/commune-v1.openapi.yaml.
 */
public class CommuneServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;
    private static final int LONGUEUR_NOM_MAX = 255;
    private static final List<Integer> TAILLES_PAGE = Arrays.asList(25, 50, 100, 200);
    private static final Gson GSON = new GsonBuilder().disableHtmlEscaping().create();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action() {
            @Override
            public void executer(CommuneService service) throws Exception {
                String id = identifiant(req);
                if (id == null) {
                    rechercher(req, resp, service);
                } else {
                    obtenir(id, resp, service);
                }
            }
        });
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action() {
            @Override
            public void executer(CommuneService service) throws Exception {
                if (identifiant(req) != null) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                }
                creer(req, resp, service);
            }
        });
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action() {
            @Override
            public void executer(CommuneService service) throws Exception {
                String id = identifiant(req);
                if (id == null) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                }
                modifier(req, resp, id, service);
            }
        });
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action() {
            @Override
            public void executer(CommuneService service) throws Exception {
                String id = identifiant(req);
                if (id == null) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                }
                supprimer(resp, id, service);
            }
        });
    }

    private interface Action {
        void executer(CommuneService service) throws Exception;
    }

    private void traiter(HttpServletRequest req, HttpServletResponse resp, Action action) {
        try {
            req.setCharacterEncoding("UTF-8");
            UserEJBBean utilisateur = SessionApj.exiger(req);
            action.executer(new CommuneService(utilisateur));
        } catch (ApiException e) {
            ecrireProbleme(resp, e);
        } catch (AuthException e) {
            ecrireProbleme(resp, e.isAuthentifie() ? ApiException.interdit() : ApiException.nonAuthentifie());
        } catch (ValidationException e) {
            ecrireProbleme(resp, ApiException.champInvalide("nom", messageValidation(e)));
        } catch (SQLException e) {
            log("Erreur base de données sur " + req.getMethod() + " " + req.getRequestURI(), e);
            ecrireProbleme(resp, ApiException.interne());
        } catch (Exception e) {
            log("Erreur inattendue sur " + req.getMethod() + " " + req.getRequestURI(), e);
            ecrireProbleme(resp, ApiException.interne());
        }
    }

    private void rechercher(HttpServletRequest req, HttpServletResponse resp, CommuneService service)
            throws IOException, ApiException, Exception {
        int page = lirePage(req.getParameter("page"));
        int pageSize = lirePageSize(req.getParameter("pageSize"));
        String nom = req.getParameter("nom");
        String sort = req.getParameter("sort");
        String order = req.getParameter("order");
        if (nom != null) {
            nom = nom.trim();
            if (nom.length() > LONGUEUR_NOM_MAX) {
                throw ApiException.requeteInvalide(
                        "Le paramètre nom ne doit pas dépasser " + LONGUEUR_NOM_MAX + " caractères.");
            }
        }
        CommuneService.PageResult resultat = service.rechercher(nom, page, pageSize, sort, order);

        JsonArray rows = new JsonArray();
        for (CommuneService.CommuneRow row : resultat.getRows()) {
            rows.add(communeJson(row));
        }
        JsonObject body = new JsonObject();
        body.add("rows", rows);
        body.addProperty("page", page);
        body.addProperty("pageSize", pageSize);
        body.addProperty("total", resultat.getTotal());
        ecrireJson(resp, HttpServletResponse.SC_OK, body);
    }

    private void obtenir(String id, HttpServletResponse resp, CommuneService service)
            throws IOException, ApiException, Exception {
        CommuneService.CommuneRow commune = service.obtenir(id);
        if (commune == null) {
            throw introuvable(id);
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, communeJson(commune));
    }

    private void creer(HttpServletRequest req, HttpServletResponse resp, CommuneService service)
            throws IOException, ApiException, Exception {
        String nom = lireNom(req);
        CommuneService.CommuneRow commune;
        try {
            commune = service.creer(nom);
        } catch (ValidationException e) {
            throw ApiException.champInvalide("nom", messageValidation(e));
        } catch (Exception e) {
            if (estViolationIntegrite(e)) {
                throw ApiException.conflit("Impossible de créer la commune (conflit d'intégrité).");
            }
            throw e;
        }
        resp.setHeader("Location", req.getContextPath() + req.getServletPath() + "/" + encoderSegment(commune.getId()));
        ecrireJson(resp, HttpServletResponse.SC_CREATED, communeJson(commune));
    }

    private void modifier(HttpServletRequest req, HttpServletResponse resp, String id, CommuneService service)
            throws IOException, ApiException, Exception {
        String nom = lireNom(req);
        CommuneService.CommuneRow commune;
        try {
            commune = service.modifier(id, nom);
        } catch (ValidationException e) {
            throw ApiException.champInvalide("nom", messageValidation(e));
        }
        if (commune == null) {
            throw introuvable(id);
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, communeJson(commune));
    }

    private void supprimer(HttpServletResponse resp, String id, CommuneService service)
            throws ApiException, Exception {
        boolean supprimee;
        try {
            supprimee = service.supprimer(id);
        } catch (ValidationException e) {
            throw ApiException.conflit(
                    "La commune \"" + id + "\" est référencée et ne peut pas être supprimée.");
        } catch (Exception e) {
            if (CommuneService.estReferencee(e)) {
                throw ApiException.conflit(
                        "La commune \"" + id + "\" est référencée et ne peut pas être supprimée.");
            }
            throw e;
        }
        if (!supprimee) {
            throw introuvable(id);
        }
        resp.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    private String lireNom(HttpServletRequest req) throws IOException, ApiException {
        JsonObject body = lireCorps(req);
        Map<String, List<String>> errors = new LinkedHashMap<String, List<String>>();

        for (Map.Entry<String, JsonElement> entree : body.entrySet()) {
            String cle = entree.getKey();
            if (!"nom".equals(cle)) {
                errors.put(cle, java.util.Collections.singletonList("Champ non autorisé."));
            }
        }

        String nom = null;
        JsonElement element = body.get("nom");
        if (element == null || !element.isJsonPrimitive() || !((JsonPrimitive) element).isString()) {
            errors.put("nom", java.util.Collections.singletonList("Le nom est obligatoire."));
        } else {
            // Le contenu (nettoyage, longueur, non-vacuité) est validé par le modèle APJ.
            nom = element.getAsString();
        }

        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
        return nom;
    }

    private JsonObject lireCorps(HttpServletRequest req) throws IOException, ApiException {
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

    private int lirePage(String brut) throws ApiException {
        if (brut == null) {
            return 1;
        }
        try {
            int page = Integer.parseInt(brut.trim());
            if (page < 1) {
                throw new NumberFormatException();
            }
            return page;
        } catch (NumberFormatException e) {
            throw ApiException.requeteInvalide(
                    "Le paramètre page doit être un entier supérieur ou égal à 1.");
        }
    }

    private int lirePageSize(String brut) throws ApiException {
        if (brut == null) {
            return 25;
        }
        try {
            int pageSize = Integer.parseInt(brut.trim());
            if (TAILLES_PAGE.contains(pageSize)) {
                return pageSize;
            }
        } catch (NumberFormatException ignore) {
            // Message commun ci-dessous.
        }
        throw ApiException.requeteInvalide(
                "Le paramètre pageSize doit valoir " + TAILLES_PAGE.get(0) + ", "
                        + TAILLES_PAGE.get(1) + ", " + TAILLES_PAGE.get(2) + ", "
                        + TAILLES_PAGE.get(3) + ".");
    }

    /**
     * Retourne null pour la collection (/communes ou /communes/), sinon l'id décodé.
     */
    private String identifiant(HttpServletRequest req) throws ApiException {
        String pathInfo = req.getPathInfo();
        if (pathInfo == null || pathInfo.isEmpty() || "/".equals(pathInfo)) {
            return null;
        }
        if (!pathInfo.startsWith("/")) {
            throw ApiException.introuvable("Ressource inconnue.");
        }
        String reste = pathInfo.substring(1);
        if (reste.isEmpty()) {
            return null;
        }
        if (reste.contains("/")) {
            throw ApiException.introuvable("Ressource inconnue.");
        }
        try {
            return URLDecoder.decode(reste, "UTF-8");
        } catch (Exception e) {
            throw ApiException.introuvable("Identifiant invalide.");
        }
    }

    private static ApiException introuvable(String id) {
        return ApiException.introuvable("La commune \"" + id + "\" est introuvable.");
    }

    private static String messageValidation(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if (courante instanceof ValidationException) {
                ValidationException validation = (ValidationException) courante;
                if (validation.getMessageavalider() != null && !validation.getMessageavalider().trim().isEmpty()) {
                    return validation.getMessageavalider();
                }
            }
            if (courante.getMessage() != null && !courante.getMessage().trim().isEmpty()) {
                return courante.getMessage();
            }
            courante = courante.getCause();
        }
        return "Valeur invalide.";
    }

    private static boolean estViolationIntegrite(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if (courante instanceof SQLException && ((SQLException) courante).getErrorCode() == 1) {
                return true;
            }
            String message = courante.getMessage();
            if (message != null && (message.contains("ORA-00001")
                    || message.contains("ORA-02291")
                    || message.contains("ORA-02292"))) {
                return true;
            }
            if (courante instanceof SQLException
                    && ((SQLException) courante).getNextException() != null
                    && ((SQLException) courante).getNextException() != courante.getCause()) {
                courante = ((SQLException) courante).getNextException();
            } else {
                courante = courante.getCause();
            }
        }
        return false;
    }

    private static JsonObject communeJson(CommuneService.CommuneRow commune) {
        JsonObject json = new JsonObject();
        json.addProperty("id", commune.getId());
        json.addProperty("nom", commune.getNom());
        return json;
    }

    private static String encoderSegment(String valeur) {
        try {
            return java.net.URLEncoder.encode(valeur, "UTF-8").replace("+", "%20");
        } catch (Exception e) {
            return valeur;
        }
    }

    private static void ecrireJson(HttpServletResponse resp, int status, JsonElement body) throws IOException {
        resp.setStatus(status);
        resp.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json; charset=UTF-8");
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
