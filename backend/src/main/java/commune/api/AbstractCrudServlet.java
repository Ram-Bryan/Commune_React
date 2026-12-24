package commune.api;

import bean.ClassMAPTable;
import bean.ValidationException;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import user.AuthException;
import user.UserEJBBean;

import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.Reader;
import java.net.URLDecoder;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;

/**
 * Socle REST CRUD pour les ressources APJ simples.
 *
 * Le servlet ne porte que le transport HTTP/JSON et la traduction des erreurs.
 * Les filtres de recherche sont des propriétés du modèle APJ, les écritures
 * passent par la façade (droits, transactions, validations du modèle).
 */
public abstract class AbstractCrudServlet<T extends ClassMAPTable> extends HttpServlet {

    private static final long serialVersionUID = 1L;
    private static final List<Integer> TAILLES_PAGE = Arrays.asList(25, 50, 100, 200);
    private static final Gson GSON = new GsonBuilder().disableHtmlEscaping()
            .serializeNulls().create();

    protected abstract T nouveauModele() throws Exception;

    protected T nouveauFiltreLecture() throws Exception {
        return nouveauModele();
    }

    protected abstract T construireFiltre(HttpServletRequest req) throws Exception;

    protected abstract String[] champsEcriture(boolean creation);

    protected abstract void appliquerEcriture(T cible, RequeteJson body, boolean creation)
            throws Exception;

    protected abstract JsonObject versJson(T objet);

    protected String champValidationDefaut() {
        return "global";
    }

    protected ApjRestService creerService(UserEJBBean utilisateur) {
        return new ApjRestService(utilisateur);
    }

    protected T creerDansTransaction(T cible, RequeteJson body, ApjRestService service,
            Connection connection) throws Exception {
        Object cree = service.creer(cible, connection);
        if (!(cree instanceof ClassMAPTable)) {
            throw new IllegalStateException("La création APJ n'a pas retourné d'objet.");
        }
        return cast((ClassMAPTable) cree);
    }

    protected T modifierDansTransaction(T cible, RequeteJson body, ApjRestService service,
            Connection connection) throws Exception {
        Object resultat = service.modifier(cible, connection);
        if (!(resultat instanceof ClassMAPTable)) {
            throw new IllegalStateException("La modification APJ n'a pas retourné d'objet.");
        }
        return cast((ClassMAPTable) resultat);
    }

    protected void supprimerDansTransaction(T existant, ApjRestService service,
            Connection connection) throws Exception {
        service.supprimer(existant, connection);
    }

    protected boolean executerActionPost(HttpServletRequest req, HttpServletResponse resp,
            ApjRestService service) throws Exception {
        return false;
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action<T>() {
            @Override
            public void executer(ApjRestService service) throws Exception {
                String id = identifiant(req);
                if (id == null) {
                    rechercher(req, resp, service);
                } else {
                    obtenir(resp, id, service);
                }
            }
        });
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action<T>() {
            @Override
            public void executer(ApjRestService service) throws Exception {
                if (executerActionPost(req, resp, service)) {
                    return;
                }
                if (identifiant(req) != null) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                }
                creer(req, resp, service);
            }
        });
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp, new Action<T>() {
            @Override
            public void executer(ApjRestService service) throws Exception {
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
        traiter(req, resp, new Action<T>() {
            @Override
            public void executer(ApjRestService service) throws Exception {
                String id = identifiant(req);
                if (id == null) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                }
                supprimer(resp, id, service);
            }
        });
    }

    private interface Action<T> {
        void executer(ApjRestService service) throws Exception;
    }

    private void traiter(HttpServletRequest req, HttpServletResponse resp, Action<T> action) {
        try {
            req.setCharacterEncoding("UTF-8");
            UserEJBBean utilisateur = SessionApj.exiger(req);
            action.executer(creerService(utilisateur));
        } catch (ApiException e) {
            ecrireProbleme(resp, e);
        } catch (AuthException e) {
            ecrireProbleme(resp, e.isAuthentifie() ? ApiException.interdit() : ApiException.nonAuthentifie());
        } catch (ValidationException e) {
            ecrireProbleme(resp, validation(e));
        } catch (SQLException e) {
            log("Erreur base de données sur " + req.getMethod() + " " + req.getRequestURI(), e);
            ecrireProbleme(resp, ApiException.interne());
        } catch (Exception e) {
            log("Erreur inattendue sur " + req.getMethod() + " " + req.getRequestURI(), e);
            ecrireProbleme(resp, ApiException.interne());
        }
    }

    private void rechercher(HttpServletRequest req, HttpServletResponse resp, ApjRestService service)
            throws Exception {
        int page = lirePage(req.getParameter("page"));
        int pageSize = lirePageSize(req.getParameter("pageSize"));
        T filtre = construireFiltre(req);
        ApjRestService.PageResult resultat = service.dansTransaction(
                connection -> service.rechercher(filtre, page, pageSize, connection));

        JsonArray rows = new JsonArray();
        for (ClassMAPTable row : resultat.getRows()) {
            rows.add(versJson(cast(row)));
        }
        JsonObject body = new JsonObject();
        body.add("rows", rows);
        body.addProperty("page", page);
        body.addProperty("pageSize", pageSize);
        body.addProperty("total", resultat.getTotal());
        ecrireJson(resp, HttpServletResponse.SC_OK, body);
    }

    private void obtenir(HttpServletResponse resp, String id, ApjRestService service)
            throws Exception {
        ClassMAPTable objet = service.dansTransaction(
                connection -> service.obtenir(nouveauFiltreLecture(), id, connection));
        if (objet == null) {
            throw introuvable(id);
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, versJson(cast(objet)));
    }

    private void creer(HttpServletRequest req, HttpServletResponse resp, ApjRestService service)
            throws Exception {
        JsonObject payload = lireCorps(req);
        T cible = nouveauModele();
        RequeteJson body = new RequeteJson(payload, champsEcriture(true));
        try {
            appliquerEcriture(cible, body, true);
            body.verifier();
            T resultat = service.dansTransaction(connection -> {
                return creerDansTransaction(cible, body, service, connection);
            });
            resp.setHeader("Location",
                    req.getContextPath() + req.getServletPath() + "/"
                            + encoderSegment(resultat.getTuppleID()));
            ecrireJson(resp, HttpServletResponse.SC_CREATED, versJson(resultat));
        } catch (ValidationException e) {
            throw validation(e);
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            if (ApjRestService.estValidation(e)) {
                throw validation(e);
            }
            if (ApjRestService.estViolationIntegrite(e)) {
                throw ApiException.conflit("Impossible de créer la ressource (conflit d'intégrité).");
            }
            throw e;
        }
    }

    private void modifier(HttpServletRequest req, HttpServletResponse resp, String id,
            ApjRestService service) throws Exception {
        JsonObject payload = lireCorps(req);
        RequeteJson body = new RequeteJson(payload, champsEcriture(false));
        try {
            T modifie = service.dansTransaction(connection -> {
                ClassMAPTable existant = service.obtenir(nouveauModele(), id, connection);
                if (existant == null) {
                    return null;
                }
                T cible = cast(existant);
                appliquerEcriture(cible, body, false);
                body.verifier();
                return modifierDansTransaction(cible, body, service, connection);
            });
            if (modifie == null) {
                throw introuvable(id);
            }
            ecrireJson(resp, HttpServletResponse.SC_OK, versJson(modifie));
        } catch (ValidationException e) {
            throw validation(e);
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            if (ApjRestService.estValidation(e)) {
                throw validation(e);
            }
            if (ApjRestService.estViolationIntegrite(e)) {
                throw ApiException.conflit("Impossible de modifier la ressource (conflit d'intégrité).");
            }
            throw e;
        }
    }

    private void supprimer(HttpServletResponse resp, String id, ApjRestService service)
            throws Exception {
        try {
            boolean supprime = service.dansTransaction(connection -> {
                ClassMAPTable existant = service.obtenir(nouveauModele(), id, connection);
                if (existant == null) {
                    return false;
                }
                supprimerDansTransaction(cast(existant), service, connection);
                return true;
            });
            if (!supprime) {
                throw introuvable(id);
            }
        } catch (ValidationException e) {
            throw ApiException.conflit(ApjRestService.messageValidation(e));
        } catch (Exception e) {
            if (ApjRestService.estValidation(e)) {
                throw ApiException.conflit(ApjRestService.messageValidation(e));
            }
            if (ApjRestService.estReferencee(e) || ApjRestService.estViolationIntegrite(e)) {
                throw ApiException.conflit(
                        "La ressource \"" + id + "\" est référencée et ne peut pas être supprimée.");
            }
            throw e;
        }
        resp.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    private ApiException validation(Throwable e) {
        String champ = ApjRestService.champValidation(e);
        if (champ == null || champ.trim().isEmpty()) {
            champ = champValidationDefaut();
        }
        return ApiException.champInvalide(champ, ApjRestService.messageValidation(e));
    }

    private ApiException introuvable(String id) {
        return ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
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

    protected int lirePage(String brut) throws ApiException {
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

    protected int lirePageSize(String brut) throws ApiException {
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

    protected String lireFiltreTexte(HttpServletRequest req, String nom, int maxLongueur)
            throws ApiException {
        String brut = req.getParameter(nom);
        if (brut == null) {
            return null;
        }
        String valeur = brut.trim();
        if (valeur.length() > maxLongueur) {
            throw ApiException.requeteInvalide(
                    "Le paramètre " + nom + " ne doit pas dépasser "
                            + maxLongueur + " caractères.");
        }
        return valeur;
    }

    protected String lireFiltreExact(HttpServletRequest req, String nom, int maxLongueur)
            throws ApiException {
        String valeur = lireFiltreTexte(req, nom, maxLongueur);
        if (valeur != null && valeur.isEmpty()) {
            throw ApiException.requeteInvalide(
                    "Le paramètre " + nom + " ne doit pas être vide.");
        }
        return valeur;
    }

    protected String lireFiltreEnum(HttpServletRequest req, String nom, int maxLongueur,
            String[] valeursAutorisees) throws ApiException {
        String valeur = lireFiltreExact(req, nom, maxLongueur);
        if (valeur == null) {
            return null;
        }
        for (String autorisee : valeursAutorisees) {
            if (autorisee.equals(valeur)) {
                return valeur;
            }
        }
        throw ApiException.requeteInvalide("Le paramètre " + nom + " est invalide.");
    }

    protected Integer lireFiltreEntier(HttpServletRequest req, String nom, int... valeursAutorisees)
            throws ApiException {
        String brut = req.getParameter(nom);
        if (brut == null) {
            return null;
        }
        try {
            int valeur = Integer.parseInt(brut.trim());
            for (int autorisee : valeursAutorisees) {
                if (autorisee == valeur) {
                    return Integer.valueOf(valeur);
                }
            }
        } catch (NumberFormatException ignore) {
            // Message commun ci-dessous.
        }
        StringBuilder attendus = new StringBuilder();
        for (int i = 0; i < valeursAutorisees.length; i++) {
            if (i > 0) {
                attendus.append(i == valeursAutorisees.length - 1 ? " ou " : ", ");
            }
            attendus.append(valeursAutorisees[i]);
        }
        throw ApiException.requeteInvalide(
                "Le paramètre " + nom + " doit valoir " + attendus + ".");
    }

    /**
     * Retourne null pour la collection (/ressource ou /ressource/), sinon l'id décodé.
     */
    protected String identifiant(HttpServletRequest req) throws ApiException {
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

    @SuppressWarnings("unchecked")
    private T cast(ClassMAPTable objet) {
        return (T) objet;
    }

    protected static String encoderSegment(String valeur) {
        try {
            return java.net.URLEncoder.encode(valeur, "UTF-8").replace("+", "%20");
        } catch (Exception e) {
            return valeur;
        }
    }

    protected static void ecrireJson(HttpServletResponse resp, int status, JsonElement body)
            throws IOException {
        resp.setStatus(status);
        resp.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json; charset=UTF-8");
        resp.getWriter().write(GSON.toJson(body));
    }

    protected static void ecrireProbleme(HttpServletResponse resp, ApiException e) {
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
