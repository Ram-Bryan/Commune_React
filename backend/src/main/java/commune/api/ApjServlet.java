package commune.api;

import bean.ClassMAPTable;
import bean.ValidationException;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonPrimitive;
import commune.Commune;
import commune.CommuneLib;
import commune.Fokontany;
import commune.FokontanyLib;
import user.AuthException;
import user.UserEJBBean;

import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.Reader;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * API CRUD générique limitée à un registre explicite de ressources APJ.
 *
 * Les noms d'URL, les classes Java, les champs modifiables et les champs
 * filtrables sont déclarés côté serveur. Aucun nom de classe ou SQL n'est lu
 * depuis la requête.
 */
public class ApjServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;
    private static final Gson GSON = new GsonBuilder().disableHtmlEscaping().serializeNulls().create();
    private static final List<Integer> TAILLES_PAGE = Arrays.asList(25, 50, 100, 200);
    private static final Map<String, ResourceDefinition> RESSOURCES = creerRessources();

    private interface ModeleFactory {
        ClassMAPTable creer() throws Exception;
    }

    private interface FiltreFactory {
        ClassMAPTable creer() throws Exception;
    }

    private interface ChampWriter {
        void appliquer(ClassMAPTable cible, RequeteJson body) throws Exception;
    }

    private static class ResourceDefinition {
        private final ModeleFactory modele;
        private final FiltreFactory filtre;
        private final ChampWriter ecriture;
        private final Set<String> champsEcriture;
        private final Set<String> champsFiltrage;

        ResourceDefinition(ModeleFactory modele, FiltreFactory filtre, ChampWriter ecriture,
                String[] champsEcriture, String[] champsFiltrage) {
            this.modele = modele;
            this.filtre = filtre;
            this.ecriture = ecriture;
            this.champsEcriture = Collections.unmodifiableSet(
                    new LinkedHashSet<String>(Arrays.asList(champsEcriture)));
            this.champsFiltrage = Collections.unmodifiableSet(
                    new LinkedHashSet<String>(Arrays.asList(champsFiltrage)));
        }
    }

    private static Map<String, ResourceDefinition> creerRessources() {
        Map<String, ResourceDefinition> ressources =
                new LinkedHashMap<String, ResourceDefinition>();

        ressources.put("communes", new ResourceDefinition(
                new ModeleFactory() {
                    public ClassMAPTable creer() throws Exception {
                        return new Commune();
                    }
                },
                new FiltreFactory() {
                    public ClassMAPTable creer() throws Exception {
                        return new CommuneLib();
                    }
                },
                new ChampWriter() {
                    public void appliquer(ClassMAPTable cible, RequeteJson body) throws Exception {
                        String nom = body.chaineObligatoire("nom");
                        body.verifier();
                        if (nom.length() > 255) {
                            throw ApiException.champInvalide(
                                    "nom", "Le nom ne doit pas dépasser 255 caractères.");
                        }
                        ((Commune) cible).setNom(nom.trim());
                    }
                },
                new String[]{"nom"},
                new String[]{"nom"}));

        ressources.put("fokontany", new ResourceDefinition(
                new ModeleFactory() {
                    public ClassMAPTable creer() throws Exception {
                        return new Fokontany();
                    }
                },
                new FiltreFactory() {
                    public ClassMAPTable creer() throws Exception {
                        return new FokontanyLib();
                    }
                },
                new ChampWriter() {
                    public void appliquer(ClassMAPTable cible, RequeteJson body) throws Exception {
                        String idcommune = body.chaineObligatoire("idcommune");
                        String nom = body.chaineObligatoire("nom");
                        body.verifier();
                        if (idcommune.length() > 255) {
                            throw ApiException.champInvalide(
                                    "idcommune", "L'identifiant de commune est trop long.");
                        }
                        if (nom.length() > 255) {
                            throw ApiException.champInvalide(
                                    "nom", "Le nom ne doit pas dépasser 255 caractères.");
                        }
                        Fokontany modele = (Fokontany) cible;
                        modele.setIdcommune(idcommune.trim());
                        modele.setNom(nom.trim());
                    }
                },
                new String[]{"idcommune", "nom"},
                new String[]{"nom", "idcommune"}));

        return Collections.unmodifiableMap(ressources);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) {
        executer(req, resp, new Action() {
            public void executer(UserEJBBean utilisateur, Route route,
                    ResourceDefinition resource) throws Exception {
                if (route.id == null) {
                    rechercher(req, resp, utilisateur, resource);
                } else if (route.resteAction != null) {
                    throw ApiException.introuvable("Route APJ inconnue.");
                } else {
                    obtenir(req, resp, utilisateur, resource, route.id);
                }
            }
        });
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) {
        executer(req, resp, new Action() {
            public void executer(UserEJBBean utilisateur, Route route,
                    ResourceDefinition resource) throws Exception {
                if (route.id != null) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                }
                creer(req, resp, utilisateur, resource);
            }
        });
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) {
        executer(req, resp, new Action() {
            public void executer(UserEJBBean utilisateur, Route route,
                    ResourceDefinition resource) throws Exception {
                if (route.id == null) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                }
                modifier(req, resp, utilisateur, resource, route.id);
            }
        });
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) {
        executer(req, resp, new Action() {
            public void executer(UserEJBBean utilisateur, Route route,
                    ResourceDefinition resource) throws Exception {
                if (route.id == null) {
                    throw ApiException.methodeNonAutorisee(req.getMethod());
                }
                supprimer(resp, utilisateur, resource, route.id);
            }
        });
    }

    private interface Action {
        void executer(UserEJBBean utilisateur, Route route,
                ResourceDefinition resource) throws Exception;
    }

    private static class Route {
        private final String resource;
        private final String id;
        private final String resteAction;

        Route(String resource, String id, String resteAction) {
            this.resource = resource;
            this.id = id;
            this.resteAction = resteAction;
        }
    }

    private void executer(HttpServletRequest req, HttpServletResponse resp, Action action) {
        try {
            req.setCharacterEncoding("UTF-8");
            UserEJBBean utilisateur = SessionApj.exiger(req);
            Route route = lireRoute(req);
            ResourceDefinition resource = RESSOURCES.get(route.resource);
            if (resource == null) {
                throw ApiException.introuvable("Ressource APJ inconnue.");
            }
            action.executer(utilisateur, route, resource);
        } catch (ApiException e) {
            ecrireProbleme(resp, e);
        } catch (AuthException e) {
            ecrireProbleme(resp,
                    e.isAuthentifie() ? ApiException.interdit() : ApiException.nonAuthentifie());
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

    private Route lireRoute(HttpServletRequest req) throws ApiException {
        String path = req.getPathInfo();
        if (path == null || path.isEmpty() || "/".equals(path)) {
            throw ApiException.introuvable("Ressource APJ inconnue.");
        }
        String[] segments = path.substring(1).split("/");
        if (segments.length < 1 || segments.length > 3) {
            throw ApiException.introuvable("Route APJ inconnue.");
        }
        String resource = segments[0];
        String id = segments.length >= 2 && !segments[1].isEmpty()
                ? decoderSegment(segments[1]) : null;
        String reste = segments.length == 3 ? segments[2] : null;
        if (id != null && !id.matches("[A-Za-z0-9-]{1,128}")) {
            throw ApiException.requeteInvalide("Identifiant APJ invalide.");
        }
        return new Route(resource, id, reste);
    }

    private void rechercher(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, ResourceDefinition resource) throws Exception {
        int page = lirePage(req.getParameter("page"));
        int pageSize = lirePageSize(req.getParameter("pageSize"));
        ClassMAPTable filtre = resource.filtre.creer();

        for (String champ : resource.champsFiltrage) {
            String valeur = req.getParameter(champ);
            if (valeur != null) {
                valeur = valeur.trim();
                if (valeur.isEmpty()) {
                    throw ApiException.requeteInvalide(
                            "Le filtre " + champ + " ne peut pas être vide.");
                }
                if (valeur.length() > 255) {
                    throw ApiException.requeteInvalide(
                            "Le filtre " + champ + " ne doit pas dépasser 255 caractères.");
                }
                if (champ.equals("nom")) {
                    setEchappe(filtre, champ, valeur);
                } else {
                    setEchappe(filtre, champ, valeur);
                }
            }
        }

        ApjRestService service = new ApjRestService(utilisateur);
        ApjRestService.PageResult resultat = service.dansTransaction(
                connection -> service.rechercher(filtre, page, pageSize, connection));

        JsonArray rows = new JsonArray();
        for (ClassMAPTable row : resultat.getRows()) {
            rows.add(versJson(row));
        }
        JsonObject body = new JsonObject();
        body.add("rows", rows);
        body.addProperty("page", page);
        body.addProperty("pageSize", pageSize);
        body.addProperty("total", resultat.getTotal());
        ecrireJson(resp, HttpServletResponse.SC_OK, body);
    }

    private void obtenir(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, ResourceDefinition resource, String id)
            throws Exception {
        ApjRestService service = new ApjRestService(utilisateur);
        ClassMAPTable objet = service.dansTransaction(
                connection -> service.obtenir(resource.filtre.creer(), id, connection));
        if (objet == null) {
            throw ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, versJson(objet));
    }

    private void creer(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, ResourceDefinition resource) throws Exception {
        JsonObject payload = lireCorps(req);
        RequeteJson body = new RequeteJson(
                payload, resource.champsEcriture.toArray(new String[0]));
        ClassMAPTable cible = resource.modele.creer();
        try {
            resource.ecriture.appliquer(cible, body);
            body.verifier();
            ApjRestService service = new ApjRestService(utilisateur);
            ClassMAPTable resultat = service.dansTransaction(
                    connection -> cast(service.creer(cible, connection)));
            resp.setHeader("Location",
                    req.getContextPath() + req.getServletPath() + "/"
                            + encodeSegment(resultat.getTuppleID()));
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
                throw ApiException.conflit("Impossible de créer la ressource.");
            }
            throw e;
        }
    }

    private void modifier(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, ResourceDefinition resource, String id)
            throws Exception {
        JsonObject payload = lireCorps(req);
        RequeteJson body = new RequeteJson(
                payload, resource.champsEcriture.toArray(new String[0]));
        ApjRestService service = new ApjRestService(utilisateur);
        try {
            ClassMAPTable resultat = service.dansTransaction(connection -> {
                ClassMAPTable existant = service.obtenir(resource.modele.creer(), id, connection);
                if (existant == null) {
                    return null;
                }
                resource.ecriture.appliquer(cast(existant), body);
                body.verifier();
                return cast(service.modifier(cast(existant), connection));
            });
            if (resultat == null) {
                throw ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
            }
            ecrireJson(resp, HttpServletResponse.SC_OK, versJson(resultat));
        } catch (ValidationException e) {
            throw validation(e);
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            if (ApjRestService.estValidation(e)) {
                throw validation(e);
            }
            if (ApjRestService.estViolationIntegrite(e)) {
                throw ApiException.conflit("Impossible de modifier la ressource.");
            }
            throw e;
        }
    }

    private void supprimer(HttpServletResponse resp, UserEJBBean utilisateur,
            ResourceDefinition resource, String id) throws Exception {
        ApjRestService service = new ApjRestService(utilisateur);
        try {
            boolean supprime = service.dansTransaction(connection -> {
                ClassMAPTable existant = service.obtenir(resource.modele.creer(), id, connection);
                if (existant == null) {
                    return Boolean.FALSE;
                }
                service.supprimer(cast(existant), connection);
                return Boolean.TRUE;
            });
            if (!supprime) {
                throw ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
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

    private static void setEchappe(ClassMAPTable modele, String champ, String valeur)
            throws Exception {
        modele.setValChamp(champ, valeur.replace("'", "''"));
    }

    private static JsonObject versJson(ClassMAPTable modele) {
        JsonObject json = new JsonObject();
        json.addProperty("id", modele.getTuppleID());
        if (modele instanceof Commune) {
            json.addProperty("nom", ((Commune) modele).getNom());
        }
        if (modele instanceof Fokontany) {
            Fokontany fokontany = (Fokontany) modele;
            json.addProperty("idcommune", fokontany.getIdcommune());
            json.addProperty("nom", fokontany.getNom());
            if (modele instanceof FokontanyLib) {
                FokontanyLib detail = (FokontanyLib) modele;
                json.addProperty("communelib", detail.getCommunelib());
                json.addProperty("nombrelogements", detail.getNombrelogements());
            }
        }
        return json;
    }

    private static int lirePage(String brut) throws ApiException {
        if (brut == null) return 1;
        try {
            int valeur = Integer.parseInt(brut.trim());
            if (valeur >= 1) return valeur;
        } catch (NumberFormatException ignore) {
        }
        throw ApiException.requeteInvalide(
                "Le paramètre page doit être un entier supérieur ou égal à 1.");
    }

    private static int lirePageSize(String brut) throws ApiException {
        if (brut == null) return 25;
        try {
            int valeur = Integer.parseInt(brut.trim());
            if (TAILLES_PAGE.contains(Integer.valueOf(valeur))) return valeur;
        } catch (NumberFormatException ignore) {
        }
        throw ApiException.requeteInvalide(
                "Le paramètre pageSize doit valoir 25, 50, 100 ou 200.");
    }

    private static JsonObject lireCorps(HttpServletRequest req)
            throws IOException, ApiException {
        try (Reader reader = req.getReader()) {
            JsonElement element;
            try {
                element = GSON.fromJson(reader, JsonElement.class);
            } catch (JsonParseException e) {
                throw ApiException.requeteInvalide(
                        "Le corps de la requête doit être un objet JSON valide.");
            }
            if (element == null || !element.isJsonObject()) {
                throw ApiException.requeteInvalide(
                        "Le corps de la requête doit être un objet JSON.");
            }
            return element.getAsJsonObject();
        }
    }

    private static ApiException validation(Throwable e) {
        String champ = ApjRestService.champValidation(e);
        if (champ == null || champ.trim().isEmpty()) {
            champ = "global";
        }
        Map<String, java.util.List<String>> errors =
                new LinkedHashMap<String, java.util.List<String>>();
        errors.put(champ, Collections.singletonList(ApjRestService.messageValidation(e)));
        return ApiException.validation(errors);
    }

    private static String decoderSegment(String valeur) {
        try {
            return java.net.URLDecoder.decode(valeur, "UTF-8");
        } catch (Exception e) {
            return "";
        }
    }

    private static String encodeSegment(String valeur) {
        try {
            return java.net.URLEncoder.encode(valeur, "UTF-8").replace("+", "%20");
        } catch (Exception e) {
            return valeur;
        }
    }

    private static ClassMAPTable cast(Object objet) {
        return (ClassMAPTable) objet;
    }

    private static void ecrireJson(HttpServletResponse resp, int status,
            JsonElement body) throws IOException {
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
            // La réponse peut être déjà compromise par le conteneur.
        }
    }
}
