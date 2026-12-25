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
import commune.Acte;
import commune.ActePersonne;
import commune.ActePersonneLib;
import commune.ActeLib;
import commune.Logement;
import commune.LogementLib;
import bean.ClassFille;
import bean.ClassMere;
import user.AuthException;
import user.UserEJBBean;

import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.Reader;
import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import com.google.gson.JsonNull;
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
 * Les noms d'URL, les classes Java, les champs modifiables, filtrables et
 * triables sont déclarés côté serveur. Aucun nom de classe ou SQL n'est lu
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

    private enum TypeFiltre {
        TEXTE,
        SELECT,
        NOMBRE,
        DATE,
        BOOLEEN
    }

    private static class FiltreDefinition {
        private final String nom;
        private final TypeFiltre type;

        FiltreDefinition(String nom, TypeFiltre type) {
            this.nom = nom;
            this.type = type;
        }
    }

    private static class ResourceDefinition {
        private final ModeleFactory modele;
        private final FiltreFactory filtre;
        private final ChampWriter ecriture;
        private final Set<String> champsEcriture;
        private final Set<String> champsTri;
        private final Map<String, TypeFiltre> champsFiltrage;

        ResourceDefinition(ModeleFactory modele, FiltreFactory filtre, ChampWriter ecriture,
                String[] champsEcriture, String[] champsTri, FiltreDefinition... filtres) {
            this.modele = modele;
            this.filtre = filtre;
            this.ecriture = ecriture;
            this.champsEcriture = Collections.unmodifiableSet(
                    new LinkedHashSet<String>(Arrays.asList(champsEcriture)));
            this.champsTri = Collections.unmodifiableSet(
                    new LinkedHashSet<String>(Arrays.asList(champsTri)));
            Map<String, TypeFiltre> definitions = new LinkedHashMap<String, TypeFiltre>();
            for (FiltreDefinition definition : filtres) {
                definitions.put(definition.nom, definition.type);
            }
            this.champsFiltrage = Collections.unmodifiableMap(definitions);
        }
    }

    private static FiltreDefinition filtre(String nom, TypeFiltre type) {
        return new FiltreDefinition(nom, type);
    }

    private static LogementLib lireLogementLibDirect(Connection connection, String id)
            throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT id, idfokontany, nom, longitude, latitude, fokontanylib, "
                        + "idcommune, communelib, nombrepersonnes "
                        + "FROM logement_lib WHERE id = ?")) {
            statement.setString(1, id);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) return null;
                LogementLib logement;
                try {
                    logement = new LogementLib();
                } catch (Exception e) {
                    throw new SQLException("Impossible de créer le modèle LogementLib.", e);
                }
                logement.setId(result.getString("id"));
                logement.setIdfokontany(result.getString("idfokontany"));
                logement.setNom(result.getString("nom"));
                double longitude = result.getDouble("longitude");
                logement.setLongitude(result.wasNull() ? null : Double.valueOf(longitude));
                double latitude = result.getDouble("latitude");
                logement.setLatitude(result.wasNull() ? null : Double.valueOf(latitude));
                logement.setFokontanylib(result.getString("fokontanylib"));
                logement.setIdcommune(result.getString("idcommune"));
                logement.setCommunelib(result.getString("communelib"));
                logement.setNombrepersonnes(result.getInt("nombrepersonnes"));
                return logement;
            }
        }
    }

    private static JsonArray lireOccupantsActuels(Connection connection, String idlogement)
            throws SQLException {
        JsonArray occupants = new JsonArray();
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT idpersonne, nom, prenom, personne FROM residence_actuelle "
                        + "WHERE idlogement = ? ORDER BY LOWER(nom), LOWER(prenom), idpersonne")) {
            statement.setString(1, idlogement);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    JsonObject occupant = new JsonObject();
                    occupant.addProperty("idpersonne", result.getString("idpersonne"));
                    occupant.addProperty("nom", result.getString("nom"));
                    occupant.addProperty("prenom", result.getString("prenom"));
                    occupant.addProperty("personne", result.getString("personne"));
                    occupants.add(occupant);
                }
            }
        }
        return occupants;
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
                new String[]{"id", "nom"},
                filtre("nom", TypeFiltre.TEXTE)));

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
                new String[]{"id", "nom"},
                filtre("nom", TypeFiltre.TEXTE),
                filtre("idcommune", TypeFiltre.SELECT)));

        ressources.put("logements", new ResourceDefinition(
                new ModeleFactory() {
                    public ClassMAPTable creer() throws Exception {
                        return new Logement();
                    }
                },
                new FiltreFactory() {
                    public ClassMAPTable creer() throws Exception {
                        return new LogementLib();
                    }
                },
                new ChampWriter() {
                    public void appliquer(ClassMAPTable cible, RequeteJson body) throws Exception {
                        String idfokontany = body.chaineObligatoire("idfokontany");
                        String nom = body.chaineNullable("nom");
                        Double longitude = body.decimalNullable("longitude");
                        Double latitude = body.decimalNullable("latitude");
                        body.verifier();
                        if (idfokontany.length() > 255) {
                            throw ApiException.champInvalide(
                                    "idfokontany",
                                    "L'identifiant de fokontany est trop long.");
                        }
                        if (nom != null && nom.length() > 255) {
                            throw ApiException.champInvalide(
                                    "nom",
                                    "Le nom ne doit pas dépasser 255 caractères.");
                        }
                        Logement logement = (Logement) cible;
                        logement.setIdfokontany(idfokontany.trim());
                        logement.setNom(nom == null ? null : nom.trim());
                        logement.setLongitude(longitude);
                        logement.setLatitude(latitude);
                    }
                },
                new String[]{"idfokontany", "nom", "longitude", "latitude"},
                new String[]{"id", "nom", "nombrepersonnes"},
                filtre("nom", TypeFiltre.TEXTE),
                filtre("idfokontany", TypeFiltre.SELECT),
                filtre("nombrepersonnes", TypeFiltre.NOMBRE)));

        ressources.put("actes", new ResourceDefinition(
                new ModeleFactory() {
                    public ClassMAPTable creer() throws Exception {
                        return new Acte();
                    }
                },
                new FiltreFactory() {
                    public ClassMAPTable creer() throws Exception {
                        return new ActeLib();
                    }
                },
                new ChampWriter() {
                    public void appliquer(ClassMAPTable cible, RequeteJson body) throws Exception {
                        String idtypeacte = body.chaineObligatoire("idtypeacte");
                        String idcommune = body.chaineObligatoire("idcommune");
                        String iddemandeur = body.chaineObligatoire("iddemandeur");
                        java.sql.Date dateacte = body.dateObligatoire("dateacte");
                        java.sql.Date dateevenement = body.dateNullable("dateevenement");
                        String idlogement = body.chaineNullable("idlogement");
                        String designation = body.chaineNullable("designation");
                        body.verifier();

                        Acte acte = (Acte) cible;
                        acte.setIdtypeacte(idtypeacte.trim());
                        acte.setIdcommune(idcommune.trim());
                        acte.setIddemandeur(iddemandeur.trim());
                        acte.setDateacte(dateacte);
                        acte.setDateevenement(dateevenement);
                        acte.setIdlogement(idlogement == null ? null : idlogement.trim());
                        acte.setDesignation(designation == null ? null : designation.trim());
                    }
                },
                new String[]{
                    "idtypeacte", "idcommune", "iddemandeur", "dateacte",
                    "dateevenement", "idlogement", "designation"
                },
                new String[]{"id", "dateacte"},
                filtre("idtypeacte", TypeFiltre.SELECT),
                filtre("idcommune", TypeFiltre.SELECT),
                filtre("iddemandeur", TypeFiltre.SELECT),
                filtre("dateacte", TypeFiltre.DATE),
                filtre("dateevenement", TypeFiltre.DATE),
                filtre("montant", TypeFiltre.NOMBRE)));

        return Collections.unmodifiableMap(ressources);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) {
        executer(req, resp, new Action() {
            public void executer(UserEJBBean utilisateur, Route route,
                    ResourceDefinition resource) throws Exception {
                if (route.id == null) {
                    rechercher(req, resp, utilisateur, resource);
                } else if (route.action != null) {
                    throw ApiException.introuvable("Route APJ inconnue.");
                } else if ("actes".equals(route.resource)) {
                    obtenirMaîtreDetail(req, resp, utilisateur, route.id);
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
                if ("save-with-details".equals(route.action)) {
                    if (!"actes".equals(route.resource)) {
                        throw ApiException.requeteInvalide(
                                "Cette ressource ne prend pas en charge save-with-details.");
                    }
                    sauverAvecDetails(req, resp, utilisateur, route.id);
                    return;
                }
                if (route.id != null || route.action != null) {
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
        private final String action;

        Route(String resource, String id, String action) {
            this.resource = resource;
            this.id = id;
            this.action = action;
        }
    }

    private ApjRestService.PageResult rechercherLogements(
            Map<String, Object> filtres, Map<String, TypeFiltre> types,
            int page, int pageSize, String tri, UserEJBBean utilisateur) throws Exception {
        ApjRestService service = new ApjRestService(utilisateur);
        return service.dansTransaction(connection -> {
            java.util.List<ClassMAPTable> rows = new java.util.ArrayList<ClassMAPTable>();
            StringBuilder where = new StringBuilder(" WHERE 1=1");
            java.util.List<Object> parameters = new java.util.ArrayList<Object>();
            for (Map.Entry<String, Object> filtre : filtres.entrySet()) {
                if (types.get(filtre.getKey()) == TypeFiltre.TEXTE) {
                    where.append(" AND LOWER(").append(filtre.getKey()).append(") LIKE LOWER(?)");
                    parameters.add("%" + filtre.getValue() + "%");
                } else {
                    where.append(" AND ").append(filtre.getKey()).append(" = ?");
                    parameters.add(filtre.getValue());
                }
            }

            try (PreparedStatement countStatement = connection.prepareStatement(
                    "SELECT COUNT(*) FROM logement_lib" + where)) {
                for (int i = 0; i < parameters.size(); i++) {
                    countStatement.setObject(i + 1, parameters.get(i));
                }
                try (ResultSet countResult = countStatement.executeQuery()) {
                    countResult.next();
                    int total = countResult.getInt(1);
                    int debut = (page - 1) * pageSize + 1;
                    int fin = debut + pageSize - 1;
                    String orderBy = tri.isEmpty() ? " ORDER BY id DESC" : " " + tri;
                    String sql =
                            "SELECT * FROM ("
                                    + "SELECT l.*, ROWNUM rn FROM ("
                                    + "SELECT id, idfokontany, nom, longitude, latitude, "
                                    + "fokontanylib, idcommune, communelib, nombrepersonnes "
                                    + "FROM logement_lib" + where
                                    + orderBy
                                    + ") l WHERE ROWNUM <= ?"
                                    + ") WHERE rn >= ?";
                    try (PreparedStatement statement = connection.prepareStatement(sql)) {
                        int index = 1;
                        for (Object parameter : parameters) {
                            statement.setObject(index++, parameter);
                        }
                        statement.setInt(index++, fin);
                        statement.setInt(index, debut);
                        try (ResultSet result = statement.executeQuery()) {
                            while (result.next()) {
                                LogementLib logement = new LogementLib();
                                logement.setId(result.getString("id"));
                                logement.setIdfokontany(result.getString("idfokontany"));
                                logement.setNom(result.getString("nom"));
                                double longitude = result.getDouble("longitude");
                                logement.setLongitude(result.wasNull() ? null : Double.valueOf(longitude));
                                double latitude = result.getDouble("latitude");
                                logement.setLatitude(result.wasNull() ? null : Double.valueOf(latitude));
                                logement.setFokontanylib(result.getString("fokontanylib"));
                                logement.setIdcommune(result.getString("idcommune"));
                                logement.setCommunelib(result.getString("communelib"));
                                logement.setNombrepersonnes(result.getInt("nombrepersonnes"));
                                rows.add(logement);
                            }
                        }
                    }
                    return new ApjRestService.PageResult(rows, total);
                }
            }
        });
    }

    private ApjRestService.PageResult rechercherActes(
            Map<String, Object> filtres, Map<String, TypeFiltre> types,
            int page, int pageSize, String tri, UserEJBBean utilisateur) throws Exception {
        ApjRestService service = new ApjRestService(utilisateur);
        return service.dansTransaction(connection -> {
            java.util.List<ClassMAPTable> rows = new java.util.ArrayList<ClassMAPTable>();
            StringBuilder where = new StringBuilder(" WHERE 1=1");
            java.util.List<Object> parameters = new java.util.ArrayList<Object>();
            for (Map.Entry<String, Object> filtre : filtres.entrySet()) {
                if (types.get(filtre.getKey()) == TypeFiltre.DATE) {
                    where.append(" AND TRUNC(").append(filtre.getKey()).append(") = ?");
                } else {
                    where.append(" AND ").append(filtre.getKey()).append(" = ?");
                }
                parameters.add(filtre.getValue());
            }

            try (PreparedStatement countStatement = connection.prepareStatement(
                    "SELECT COUNT(*) FROM acte_lib" + where)) {
                for (int i = 0; i < parameters.size(); i++) {
                    countStatement.setObject(i + 1, parameters.get(i));
                }
                try (ResultSet countResult = countStatement.executeQuery()) {
                    countResult.next();
                    int total = countResult.getInt(1);
                    int debut = (page - 1) * pageSize + 1;
                    int fin = debut + pageSize - 1;
                    String orderBy = tri.isEmpty() ? " ORDER BY id DESC" : tri;
                    String sql =
                            "SELECT * FROM ("
                                    + "SELECT a.*, ROWNUM rn FROM ("
                                    + "SELECT id, idtypeacte, idcommune, iddemandeur, dateacte, "
                                    + "dateevenement, idlogement, montant, designation, "
                                    + "typeactelib, communelib, demandeurlib, etatlib "
                                    + "FROM acte_lib" + where + orderBy
                                    + ") a WHERE ROWNUM <= ?"
                                    + ") WHERE rn >= ?";
                    try (PreparedStatement statement = connection.prepareStatement(sql)) {
                        int index = 1;
                        for (Object parameter : parameters) {
                            statement.setObject(index++, parameter);
                        }
                        statement.setInt(index++, fin);
                        statement.setInt(index, debut);
                        try (ResultSet result = statement.executeQuery()) {
                            while (result.next()) {
                                ActeLib acte = new ActeLib();
                                acte.setId(result.getString("id"));
                                acte.setIdtypeacte(result.getString("idtypeacte"));
                                acte.setIdcommune(result.getString("idcommune"));
                                acte.setIddemandeur(result.getString("iddemandeur"));
                                acte.setDateacte(result.getDate("dateacte"));
                                acte.setDateevenement(result.getDate("dateevenement"));
                                acte.setIdlogement(result.getString("idlogement"));
                                acte.setMontant(result.getDouble("montant"));
                                acte.setDesignation(result.getString("designation"));
                                acte.setTypeactelib(result.getString("typeactelib"));
                                acte.setCommunelib(result.getString("communelib"));
                                acte.setDemandeurlib(result.getString("demandeurlib"));
                                acte.setEtatlib(result.getString("etatlib"));
                                rows.add(acte);
                            }
                        }
                    }
                    return new ApjRestService.PageResult(rows, total);
                }
            }
        });
    }

    private static Logement lireLogementDirect(Connection connection, String id)
            throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT id, idfokontany, nom, longitude, latitude "
                        + "FROM logement WHERE id = ?")) {
            statement.setString(1, id);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) return null;
                Logement logement;
                try {
                    logement = new Logement();
                } catch (Exception e) {
                    throw new SQLException("Impossible de créer le modèle Logement.", e);
                }
                logement.setId(result.getString("id"));
                logement.setIdfokontany(result.getString("idfokontany"));
                logement.setNom(result.getString("nom"));
                double longitude = result.getDouble("longitude");
                logement.setLongitude(result.wasNull() ? null : Double.valueOf(longitude));
                double latitude = result.getDouble("latitude");
                logement.setLatitude(result.wasNull() ? null : Double.valueOf(latitude));
                return logement;
            }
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
        if (segments.length < 1 || segments.length > 4) {
            throw ApiException.introuvable("Route APJ inconnue.");
        }
        String resource = segments[0];
        String id = null;
        String action = null;
        if (segments.length >= 2 && !segments[1].isEmpty()
                && !"actions".equals(segments[1])) {
            id = decoderSegment(segments[1]);
        }
        if (segments.length == 3 && "actions".equals(segments[1])) {
            action = segments[2];
        } else if (segments.length == 4
                && "actions".equals(segments[2])) {
            action = segments[3];
        } else if (segments.length == 3) {
            throw ApiException.introuvable("Route APJ inconnue.");
        } else if (segments.length == 4
                && (!"actions".equals(segments[2]) || segments[3].isEmpty())) {
            throw ApiException.introuvable("Route APJ inconnue.");
        }
        if (id != null && !id.matches("[A-Za-z0-9-]{1,128}")) {
            throw ApiException.requeteInvalide("Identifiant APJ invalide.");
        }
        return new Route(resource, id, action);
    }

    private void rechercher(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, ResourceDefinition resource) throws Exception {
        validerParametresRecherche(req, resource);
        int page = lirePage(req.getParameter("page"));
        int pageSize = lirePageSize(req.getParameter("pageSize"));
        String tri = construireTri(req, resource);
        ClassMAPTable filtre = resource.filtre.creer();
        Map<String, Object> valeursFiltres = lireFiltres(req, resource, filtre);

        if (filtre instanceof LogementLib) {
            ApjRestService.PageResult generic = rechercherLogements(
                    valeursFiltres, resource.champsFiltrage,
                    page, pageSize, tri, utilisateur);
            JsonArray rows = new JsonArray();
            for (ClassMAPTable row : generic.getRows()) {
                rows.add(versJson(row));
            }
            JsonObject body = new JsonObject();
            body.add("rows", rows);
            body.addProperty("page", page);
            body.addProperty("pageSize", pageSize);
            body.addProperty("total", generic.getTotal());
            ecrireJson(resp, HttpServletResponse.SC_OK, body);
            return;
        }
        if (filtre instanceof ActeLib) {
            ApjRestService.PageResult resultat = rechercherActes(
                    valeursFiltres, resource.champsFiltrage,
                    page, pageSize, tri, utilisateur);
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
            return;
        }

        for (Map.Entry<String, Object> valeur : valeursFiltres.entrySet()) {
            TypeFiltre type = resource.champsFiltrage.get(valeur.getKey());
            if (type != TypeFiltre.TEXTE) {
                filtre.addAttributRecherchePrecis(valeur.getKey());
            }
            if (valeur.getValue() instanceof String) {
                setEchappe(filtre, valeur.getKey(), (String) valeur.getValue());
            } else {
                filtre.setValChamp(valeur.getKey(), valeur.getValue());
            }
        }

        ApjRestService service = new ApjRestService(utilisateur);
        ApjRestService.PageResult resultat = service.dansTransaction(
                connection -> service.rechercher(filtre, page, pageSize, tri, connection));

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

    private static void validerParametresRecherche(
            HttpServletRequest req, ResourceDefinition resource) throws ApiException {
        for (Map.Entry<String, String[]> parametre : req.getParameterMap().entrySet()) {
            String nom = parametre.getKey();
            if (!"page".equals(nom) && !"pageSize".equals(nom)
                    && !"sort".equals(nom) && !"order".equals(nom)
                    && !resource.champsFiltrage.containsKey(nom)) {
                throw ApiException.requeteInvalide(
                        "Le paramètre de recherche \"" + nom + "\" n'est pas autorisé.");
            }
            if (parametre.getValue() == null || parametre.getValue().length != 1) {
                throw ApiException.requeteInvalide(
                        "Le paramètre \"" + nom + "\" doit être fourni une seule fois.");
            }
        }
    }

    private static String construireTri(
            HttpServletRequest req, ResourceDefinition resource) throws ApiException {
        String champ = req.getParameter("sort");
        String ordre = req.getParameter("order");
        if (champ == null || champ.trim().isEmpty()) {
            if (ordre != null && !ordre.trim().isEmpty()) {
                throw ApiException.requeteInvalide(
                        "Le paramètre order nécessite un champ sort autorisé.");
            }
            return "";
        }
        champ = champ.trim();
        if (!resource.champsTri.contains(champ)) {
            throw ApiException.requeteInvalide(
                    "Le champ de tri \"" + champ + "\" n'est pas autorisé.");
        }
        String direction = ordre == null || ordre.trim().isEmpty()
                ? "ASC" : ordre.trim().toUpperCase(java.util.Locale.ROOT);
        if (!"ASC".equals(direction) && !"DESC".equals(direction)) {
            throw ApiException.requeteInvalide("Le paramètre order doit valoir asc ou desc.");
        }
        return " ORDER BY " + champ + " " + direction
                + ("id".equals(champ) ? "" : ", id ASC");
    }

    private static Map<String, Object> lireFiltres(HttpServletRequest req,
            ResourceDefinition resource, ClassMAPTable modele) throws Exception {
        Map<String, Object> valeurs = new LinkedHashMap<String, Object>();
        for (Map.Entry<String, TypeFiltre> definition : resource.champsFiltrage.entrySet()) {
            String valeur = req.getParameter(definition.getKey());
            if (valeur == null) {
                continue;
            }
            valeur = valeur.trim();
            if (valeur.isEmpty()) {
                throw ApiException.champInvalide(
                        definition.getKey(), "Le filtre ne peut pas être vide.");
            }
            if (valeur.length() > 255) {
                throw ApiException.champInvalide(
                        definition.getKey(), "Le filtre ne doit pas dépasser 255 caractères.");
            }
            valeurs.put(definition.getKey(),
                    parserValeurFiltre(modele, definition.getKey(), definition.getValue(), valeur));
        }
        return valeurs;
    }

    private static Object parserValeurFiltre(ClassMAPTable modele, String champ,
            TypeFiltre type, String valeur) throws Exception {
        Field field = modele.getFieldByName(champ);
        Class<?> javaType = field.getType();
        switch (type) {
            case TEXTE:
            case SELECT:
                if (javaType != String.class) {
                    throw new IllegalStateException(
                            "Le filtre " + champ + " doit être déclaré sur un champ texte.");
                }
                return valeur;
            case NOMBRE:
                return parserNombre(champ, javaType, valeur);
            case DATE:
                if (javaType != java.sql.Date.class) {
                    throw new IllegalStateException(
                            "Le filtre " + champ + " doit être déclaré sur une date SQL.");
                }
                try {
                    return java.sql.Date.valueOf(LocalDate.parse(valeur));
                } catch (DateTimeParseException e) {
                    throw ApiException.champInvalide(
                            champ, "La date doit respecter le format ISO aaaa-mm-jj.");
                }
            case BOOLEEN:
                if (javaType != boolean.class && javaType != Boolean.class) {
                    throw new IllegalStateException(
                            "Le filtre " + champ + " doit être déclaré sur un booléen.");
                }
                if ("true".equalsIgnoreCase(valeur)) return Boolean.TRUE;
                if ("false".equalsIgnoreCase(valeur)) return Boolean.FALSE;
                throw ApiException.champInvalide(champ, "La valeur doit être true ou false.");
            default:
                throw new IllegalStateException("Type de filtre APJ non pris en charge.");
        }
    }

    private static Object parserNombre(String champ, Class<?> type, String valeur)
            throws ApiException {
        try {
            BigDecimal nombre = new BigDecimal(valeur);
            if (type == int.class || type == Integer.class) {
                return Integer.valueOf(nombre.intValueExact());
            }
            if (type == long.class || type == Long.class) {
                return Long.valueOf(nombre.longValueExact());
            }
            if (type == short.class || type == Short.class) {
                return Short.valueOf(nombre.shortValueExact());
            }
            if (type == byte.class || type == Byte.class) {
                return Byte.valueOf(nombre.byteValueExact());
            }
            if (type == double.class || type == Double.class) {
                double result = nombre.doubleValue();
                if (Double.isFinite(result)) return Double.valueOf(result);
            } else if (type == float.class || type == Float.class) {
                float result = nombre.floatValue();
                if (Float.isFinite(result)) return Float.valueOf(result);
            } else if (type == BigDecimal.class) {
                return nombre;
            } else {
                throw new IllegalStateException(
                        "Le filtre numérique " + champ + " n'a pas de type pris en charge.");
            }
        } catch (NumberFormatException | ArithmeticException e) {
            throw ApiException.champInvalide(champ, "Le filtre doit être un nombre valide.");
        }
        throw ApiException.champInvalide(champ, "Le filtre doit être un nombre fini.");
    }

    private void obtenir(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, ResourceDefinition resource, String id)
            throws Exception {
        if (resource.modele.creer() instanceof Logement) {
            ApjRestService service = new ApjRestService(utilisateur);
            JsonObject logement = service.dansTransaction(connection -> {
                LogementLib detail = lireLogementLibDirect(connection, id);
                if (detail == null) return null;
                JsonObject json = versJson(detail);
                json.add("occupants", lireOccupantsActuels(connection, id));
                return json;
            });
            if (logement == null) {
                throw ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
            }
            ecrireJson(resp, HttpServletResponse.SC_OK, logement);
            return;
        }
        ApjRestService service = new ApjRestService(utilisateur);
        ClassMAPTable objet = service.dansTransaction(
                connection -> service.obtenir(resource.filtre.creer(), id, connection));
        if (objet == null) {
            throw ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, versJson(objet));
    }

    private void obtenirMaîtreDetail(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, String id) throws Exception {
        ApjRestService service = new ApjRestService(utilisateur);
        JsonObject response = service.dansTransaction(connection -> {
            Acte filtre = new Acte();
            ClassMAPTable objet = service.obtenir(filtre, id, connection);
            if (objet == null) {
                throw ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
            }
            JsonArray details = lireDetails(connection, service, id);
            JsonObject body = new JsonObject();
            body.add("parent", versJson(objet));
            body.add("details", details);
            return body;
        });
        ecrireJson(resp, HttpServletResponse.SC_OK, response);
    }

    private void sauverAvecDetails(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, String id) throws Exception {
        JsonObject payload = lireCorps(req);
        for (Map.Entry<String, JsonElement> entree : payload.entrySet()) {
            if (!"parent".equals(entree.getKey())
                    && !"lignesAjoutees".equals(entree.getKey())
                    && !"lignesModifiees".equals(entree.getKey())
                    && !"lignesSupprimees".equals(entree.getKey())) {
                throw ApiException.validation(Collections.singletonMap(
                        entree.getKey(),
                        Collections.singletonList("Champ non autorisé.")));
            }
        }
        JsonObject parent = objetObligatoire(payload, "parent");
        JsonArray ajoutees = tableau(payload, "lignesAjoutees");
        JsonArray modifiees = tableau(payload, "lignesModifiees");
        JsonArray supprimees = tableau(payload, "lignesSupprimees");

        ResourceDefinition resource = RESSOURCES.get("actes");
        RequeteJson parentBody = new RequeteJson(
                parent, resource.champsEcriture.toArray(new String[0]));

        ApjRestService service = new ApjRestService(utilisateur);
        try {
            JsonObject response = service.dansTransaction(connection -> {
                Acte acte;
                ActePersonne[] filles;
                if (id == null) {
                    acte = new Acte();
                    resource.ecriture.appliquer(acte, parentBody);
                    parentBody.verifier();
                    filles = construireAjouts(ajoutees);
                    ClassMAPTable resultat = cast(
                            service.creerAvecFilles(acte, "idacte", filles, connection));
                    JsonArray details = lireDetails(connection, service, resultat.getTuppleID());
                    JsonObject body = new JsonObject();
                    body.add("parent", versJson(resultat));
                    body.add("details", details);
                    return body;
                }

                ClassMAPTable existant = service.obtenir(new Acte(), id, connection);
                if (existant == null) {
                    throw ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
                }
                acte = (Acte) existant;
                resource.ecriture.appliquer(acte, parentBody);
                parentBody.verifier();

                java.util.Set<String> idsSupprimes = lireIds(supprimees);
                java.util.Map<String, String> modifications = lireModifications(modifiees);
                ActePersonne[] existantes = lireLignesActe(connection, service, id);
                java.util.List<ActePersonne> conservées =
                        new java.util.ArrayList<ActePersonne>();
                java.util.Set<String> idsExistants = new java.util.HashSet<String>();

                for (ActePersonne ligne : existantes) {
                    String ligneId = ligne.getTuppleID();
                    idsExistants.add(ligneId);
                    if (idsSupprimes.contains(ligneId)) continue;
                    String idPersonne = modifications.get(ligneId);
                    if (idPersonne != null) {
                        ligne.setIdpersonne(idPersonne);
                    }
                    conservées.add(ligne);
                }
                for (String ligneId : idsSupprimes) {
                    if (!idsExistants.contains(ligneId)) {
                        throw ApiException.requeteInvalide(
                                "La ligne supprimée \"" + ligneId + "\" n'appartient pas à cet acte.");
                    }
                }
                for (String ligneId : modifications.keySet()) {
                    if (!idsExistants.contains(ligneId)) {
                        throw ApiException.requeteInvalide(
                                "La ligne modifiée \"" + ligneId + "\" n'appartient pas à cet acte.");
                    }
                }

                for (JsonElement element : ajoutees) {
                    if (!element.isJsonObject()) {
                        throw ApiException.requeteInvalide(
                                "Chaque ligne ajoutée doit être un objet JSON.");
                    }
                    RequeteJson ligneBody = new RequeteJson(
                            element.getAsJsonObject(), "idpersonne");
                    String idPersonne = ligneBody.chaineObligatoire("idpersonne");
                    ligneBody.verifier();
                    ActePersonne ligne = new ActePersonne();
                    ligne.setIdpersonne(idPersonne.trim());
                    conservées.add(ligne);
                }

                filles = conservées.toArray(new ActePersonne[conservées.size()]);
                ClassMAPTable resultat = cast(
                        service.modifierAvecFilles(acte, "idacte", filles, connection));
                JsonArray details = lireDetails(connection, service, id);
                JsonObject body = new JsonObject();
                body.add("parent", versJson(resultat));
                body.add("details", details);
                return body;
            });
            ecrireJson(resp,
                    id == null ? HttpServletResponse.SC_CREATED : HttpServletResponse.SC_OK,
                    response);
        } catch (ValidationException e) {
            throw validation(e);
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            if (ApjRestService.estValidation(e)) {
                throw validation(e);
            }
            throw e;
        }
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
            String message = e.getMessage();
            if (message != null && message.toLowerCase().contains("longitude")) {
                throw ApiException.champInvalide(
                        "longitude", "La longitude doit être comprise entre -180 et 180.");
            }
            if (message != null && message.toLowerCase().contains("latitude")) {
                throw ApiException.champInvalide(
                        "latitude", "La latitude doit être comprise entre -90 et 90.");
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
        if (resource.modele.creer() instanceof Logement) {
            try {
                ClassMAPTable resultat = service.dansTransaction(connection -> {
                    Logement existant = lireLogementDirect(connection, id);
                    if (existant == null) return null;
                    resource.ecriture.appliquer(existant, body);
                    body.verifier();
                    service.modifier(existant, connection);
                    return (ClassMAPTable) existant;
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
                if (ApjRestService.estValidation(e)) throw validation(e);
                String message = e.getMessage();
                if (message != null && message.toLowerCase().contains("longitude")) {
                    throw ApiException.champInvalide(
                            "longitude", "La longitude doit être comprise entre -180 et 180.");
                }
                if (message != null && message.toLowerCase().contains("latitude")) {
                    throw ApiException.champInvalide(
                            "latitude", "La latitude doit être comprise entre -90 et 90.");
                }
                throw e;
            }
            return;
        }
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
        if (resource.modele.creer() instanceof Logement) {
            boolean supprime;
            try {
                supprime = service.dansTransaction(connection -> {
                    Logement existant = lireLogementDirect(connection, id);
                    if (existant == null) return Boolean.FALSE;
                    utilisateur.verifierAutorisation("delete", existant);
                    String refUser = utilisateur.getUser().getTuppleID();
                    return Boolean.valueOf(
                            existant.deleteToTableWithHisto(refUser, connection) == 1);
                });
            } catch (Exception e) {
                if (e instanceof AuthException) throw e;
                if (ApjRestService.estValidation(e)
                        || ApjRestService.estReferencee(e)
                        || ApjRestService.estViolationIntegrite(e)
                        || (e.getMessage() != null
                        && e.getMessage().toLowerCase(java.util.Locale.ROOT)
                                .contains("ne peut pas être supprimé"))) {
                    throw ApiException.conflit(
                            "Le logement est référencé et ne peut pas être supprimé.");
                }
                throw e;
            }
            if (!supprime) {
                throw ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
            }
            resp.setStatus(HttpServletResponse.SC_NO_CONTENT);
            return;
        }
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

    private static JsonObject objetObligatoire(JsonObject payload, String champ)
            throws ApiException {
        JsonElement element = payload.get(champ);
        if (element == null || element.isJsonNull() || !element.isJsonObject()) {
            throw ApiException.validation(Collections.singletonMap(
                    champ, Collections.singletonList("Le champ " + champ + " doit être un objet.")));
        }
        return element.getAsJsonObject();
    }

    private static JsonArray tableau(JsonObject payload, String champ) throws ApiException {
        JsonElement element = payload.get(champ);
        if (element == null) return new JsonArray();
        if (!element.isJsonArray()) {
            throw ApiException.validation(Collections.singletonMap(
                    champ, Collections.singletonList("Le champ " + champ + " doit être un tableau.")));
        }
        return element.getAsJsonArray();
    }

    private static ActePersonne[] construireAjouts(JsonArray ajoutees) throws Exception {
        java.util.List<ActePersonne> resultats = new java.util.ArrayList<ActePersonne>();
        for (JsonElement element : ajoutees) {
            if (!element.isJsonObject()) {
                throw ApiException.requeteInvalide(
                        "Chaque ligne ajoutée doit être un objet JSON.");
            }
            RequeteJson ligneBody = new RequeteJson(
                    element.getAsJsonObject(), "idpersonne");
            String idPersonne = ligneBody.chaineObligatoire("idpersonne");
            ligneBody.verifier();
            ActePersonne ligne = new ActePersonne();
            ligne.setIdpersonne(idPersonne.trim());
            resultats.add(ligne);
        }
        return resultats.toArray(new ActePersonne[resultats.size()]);
    }

    private static java.util.Set<String> lireIds(JsonArray supprimees) throws ApiException {
        java.util.Set<String> ids = new java.util.LinkedHashSet<String>();
        for (JsonElement element : supprimees) {
            if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isString()) {
                throw ApiException.requeteInvalide(
                        "Chaque identifiant supprimé doit être une chaîne.");
            }
            String id = element.getAsString();
            if (!id.matches("[A-Za-z0-9-]{1,128}")) {
                throw ApiException.requeteInvalide("Identifiant de ligne invalide.");
            }
            ids.add(id);
        }
        return ids;
    }

    private static java.util.Map<String, String> lireModifications(JsonArray modifiees)
            throws ApiException {
        java.util.Map<String, String> modifications =
                new java.util.LinkedHashMap<String, String>();
        for (JsonElement element : modifiees) {
            if (!element.isJsonObject()) {
                throw ApiException.requeteInvalide(
                        "Chaque ligne modifiée doit être un objet JSON.");
            }
            RequeteJson ligneBody = new RequeteJson(
                    element.getAsJsonObject(), "id", "idpersonne");
            String id = ligneBody.chaineObligatoire("id");
            String idPersonne = ligneBody.chaineObligatoire("idpersonne");
            ligneBody.verifier();
            if (!id.matches("[A-Za-z0-9-]{1,128}")) {
                throw ApiException.requeteInvalide("Identifiant de ligne invalide.");
            }
            modifications.put(id.trim(), idPersonne.trim());
        }
        return modifications;
    }

    private static ActePersonne[] lireLignesActe(Connection connection,
            ApjRestService service, String idActe) throws Exception {
        ActePersonne filtre = new ActePersonne();
        filtre.setIdacte(idActe);
        Object[] objets = service.rechercherTout(filtre, connection);
        java.util.List<ActePersonne> lignes = new java.util.ArrayList<ActePersonne>();
        if (objets != null) {
            for (Object objet : objets) {
                if (objet instanceof ActePersonne) {
                    lignes.add((ActePersonne) objet);
                }
            }
        }
        return lignes.toArray(new ActePersonne[lignes.size()]);
    }

    private static JsonArray lireDetails(Connection connection,
            ApjRestService service, String idActe) throws Exception {
        JsonArray details = new JsonArray();
        for (ActePersonne ligne : lireLignesActe(connection, service, idActe)) {
            JsonObject json = new JsonObject();
            json.addProperty("id", ligne.getTuppleID());
            json.addProperty("idacte", ligne.getIdacte());
            json.addProperty("idpersonne", ligne.getIdpersonne());
            details.add(json);
        }
        return details;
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
        if (modele instanceof Logement) {
            Logement logement = (Logement) modele;
            json.addProperty("idfokontany", logement.getIdfokontany());
            json.addProperty("nom", logement.getNom());
            if (logement.getLongitude() == null) {
                json.add("longitude", JsonNull.INSTANCE);
            } else {
                json.addProperty("longitude", logement.getLongitude());
            }
            if (logement.getLatitude() == null) {
                json.add("latitude", JsonNull.INSTANCE);
            } else {
                json.addProperty("latitude", logement.getLatitude());
            }
            if (modele instanceof LogementLib) {
                LogementLib detail = (LogementLib) modele;
                json.addProperty("fokontanylib", detail.getFokontanylib());
                json.addProperty("idcommune", detail.getIdcommune());
                json.addProperty("communelib", detail.getCommunelib());
                json.addProperty("nombrepersonnes", detail.getNombrepersonnes());
            }
        }
        if (modele instanceof Acte) {
            Acte acte = (Acte) modele;
            json.addProperty("idtypeacte", acte.getIdtypeacte());
            json.addProperty("idcommune", acte.getIdcommune());
            json.addProperty("iddemandeur", acte.getIddemandeur());
            json.addProperty("dateacte",
                    acte.getDateacte() == null ? null : acte.getDateacte().toString());
            json.addProperty("dateevenement",
                    acte.getDateevenement() == null ? null : acte.getDateevenement().toString());
            json.addProperty("idlogement", acte.getIdlogement());
            json.addProperty("designation", acte.getDesignation());
            json.addProperty("montant", acte.getMontant());
            if (modele instanceof ActeLib) {
                ActeLib detail = (ActeLib) modele;
                json.addProperty("typeactelib", detail.getTypeactelib());
                json.addProperty("communelib", detail.getCommunelib());
                json.addProperty("demandeurlib", detail.getDemandeurlib());
                json.addProperty("etatlib", detail.getEtatlib());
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
