package api.web;

import bean.ClassEtat;
import bean.ClassFille;
import bean.ClassMAPTable;
import bean.ClassMere;
import bean.ValidationException;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonNull;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonPrimitive;
import constante.ConstanteEtat;
import commune.DashboardLib;
import api.geojson.GeoJsonService;
import api.auth.SessionApj;
import api.action.ActionAvecCorps;
import api.error.ApiException;
import api.json.RequeteJson;
import api.registre.ActionRessource;
import api.registre.ApjRegistre;
import api.registre.ChampDefinition;
import api.registre.ChampEcriture;
import api.registre.FiltreDefinition;
import api.registre.LookupDefinition;
import api.registre.RelationLiee;
import api.registre.RessourceDefinition;
import api.registre.TypeAction;
import api.registre.TypeFiltre;
import api.service.ApjRestService;
import api.service.PageResult;
import stock.MvtStock;
import user.AuthException;
import user.ErreurLigneDetail;
import user.UserEJBBean;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.Reader;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * API REST APJ générique pilotée par un registre explicite.
 *
 * Toutes les ressources, classes, colonnes, filtres, relations, actions et
 * lookups accessibles sont déclarés dans {@link ApjRegistre}. Le serveur ne lit
 * jamais de nom de classe, de table ni de SQL depuis la requête HTTP.
 */
public class ApjServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;
    private static final Gson GSON = new GsonBuilder().disableHtmlEscaping()
            .serializeNulls().create();
    private static final int[] TAILLES_PAGE = new int[]{25, 50, 100, 200};
    private static final String PATTERN_ID = "[A-Za-z0-9_-]{1,128}";
    private static final int LONGUEUR_MAX_RECHERCHE = 100;
    private static final int LIMITE_DEFAUT = 20;
    private static final int LIMITE_MAX = 100;

    @Override
    public void init() throws ServletException {
        String ressources = joindre(ApjRegistre.nomsRessourcesExposees());
        String lookups = joindre(ApjRegistre.nomsLookups());
        log("API APJ : ressources exposées = " + ressources + " ; lookups = " + lookups);
    }

    private static String joindre(String[] valeurs) {
        StringBuilder resultat = new StringBuilder();
        for (int i = 0; i < valeurs.length; i++) {
            if (i > 0) {
                resultat.append(", ");
            }
            resultat.append(valeurs[i]);
        }
        return resultat.toString();
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws IOException, ServletException {
        traiter(req, resp);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws IOException, ServletException {
        traiter(req, resp);
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp)
            throws IOException, ServletException {
        traiter(req, resp);
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp)
            throws IOException, ServletException {
        traiter(req, resp);
    }

    private void traiter(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Contexte contexte = new Contexte();
        try {
            req.setCharacterEncoding("UTF-8");
            UserEJBBean utilisateur = SessionApj.exiger(req);
            Route route = lireRoute(req);
            if (route.metadata) {
                executerMetadata(req, resp, utilisateur, contexte);
                return;
            }
            if (route.dashboard) {
                executerDashboard(req, resp, utilisateur, contexte);
                return;
            }
            if (route.lookup) {
                executerLookup(req, resp, utilisateur, route, contexte);
                return;
            }
            String methode = req.getMethod();
            if ("GET".equals(methode)) {
                executerGet(req, resp, utilisateur, route, contexte);
            } else if ("POST".equals(methode)) {
                executerPost(req, resp, utilisateur, route, contexte);
            } else if ("PUT".equals(methode)) {
                executerPut(req, resp, utilisateur, route, contexte);
            } else if ("DELETE".equals(methode)) {
                executerDelete(req, resp, utilisateur, route, contexte);
            } else {
                throw ApiException.methodeNonAutorisee(methode);
            }
        } catch (ApiException e) {
            ecrireProbleme(resp, e);
        } catch (AuthException e) {
            ecrireProbleme(resp,
                    e.isAuthentifie() ? ApiException.interdit() : ApiException.nonAuthentifie());
        } catch (ValidationException e) {
            if (contexte.operation == Operation.SUPPRESSION) {
                ecrireProbleme(resp, ApiException.conflit(ApjRestService.messageValidation(e)));
            } else {
                ecrireProbleme(resp, validation(e));
            }
        } catch (IOException e) {
            throw e;
        } catch (Exception e) {
            ApiException erreur = mapperErreur(contexte.operation, e);
            if (erreur.getStatus() >= 500) {
                log("Erreur serveur sur " + req.getMethod() + " " + req.getRequestURI(), e);
            }
            ecrireProbleme(resp, erreur);
        }
    }

    private void executerGet(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, Route route, Contexte contexte) throws Exception {
        RessourceDefinition resource = ApjRegistre.trouverRessource(route.resource);
        if (route.action != null) {
            verifierAction(resource, route, req.getMethod());
            return;
        }
        if (route.id == null) {
            rechercher(req, resp, utilisateur, resource, contexte);
        } else {
            obtenir(resp, utilisateur, resource, route.id, contexte);
        }
    }

    private void executerPost(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, Route route, Contexte contexte) throws Exception {
        RessourceDefinition resource = ApjRegistre.trouverRessource(route.resource);
        if (route.action != null) {
            verifierAction(resource, route, req.getMethod());
            if ("save-with-details".equals(route.action)) {
                contexte.operation = route.id == null ? Operation.CREATION : Operation.MODIFICATION;
                sauverAvecDetails(req, resp, utilisateur, resource, route.id, contexte);
                return;
            }
            ActionRessource action = resource.actions.get(route.action);
            if (action.type == TypeAction.ENREGISTRER) {
                contexte.operation = route.id == null ? Operation.CREATION : Operation.MODIFICATION;
                executerActionAvecCorps(req, resp, utilisateur, resource, route.id,
                        action, contexte);
                return;
            }
            contexte.operation = Operation.ACTION;
            executerAction(req, resp, utilisateur, resource, route.id,
                    action, contexte);
            return;
        }
        if (route.id != null) {
            throw ApiException.methodeNonAutorisee(req.getMethod());
        }
        creer(req, resp, utilisateur, resource, contexte);
    }

    private void executerPut(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, Route route, Contexte contexte) throws Exception {
        RessourceDefinition resource = ApjRegistre.trouverRessource(route.resource);
        if (route.action != null) {
            verifierAction(resource, route, req.getMethod());
            return;
        }
        if (route.id == null) {
            throw ApiException.methodeNonAutorisee(req.getMethod());
        }
        modifier(req, resp, utilisateur, resource, route.id, contexte);
    }

    private void executerDelete(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, Route route, Contexte contexte) throws Exception {
        RessourceDefinition resource = ApjRegistre.trouverRessource(route.resource);
        if (route.action != null) {
            verifierAction(resource, route, req.getMethod());
            return;
        }
        if (route.id == null) {
            throw ApiException.methodeNonAutorisee(req.getMethod());
        }
        supprimer(resp, utilisateur, resource, route.id, contexte);
    }

    private void verifierAction(RessourceDefinition resource, Route route,
            String methode) throws ApiException {
        if ("save-with-details".equals(route.action)) {
            if (!"POST".equals(methode)) {
                throw ApiException.methodeNonAutorisee(methode);
            }
            if (resource.detailEnfant == null) {
                throw ApiException.requeteInvalide(
                        "Cette ressource ne prend pas en charge save-with-details.");
            }
            return;
        }
        ActionRessource action = resource.actions.get(route.action);
        if (action == null) {
            throw ApiException.introuvable("Action APJ inconnue.");
        }
        if (!"POST".equals(methode)) {
            throw ApiException.methodeNonAutorisee(methode);
        }
        if (route.id == null && action.type != TypeAction.ENREGISTRER) {
            throw ApiException.introuvable("Route APJ inconnue.");
        }
    }

    private Route lireRoute(HttpServletRequest req) throws ApiException {
        String path = req.getPathInfo();
        if (path == null || path.isEmpty() || "/".equals(path) || path.charAt(0) != '/') {
            throw ApiException.introuvable("Ressource APJ inconnue.");
        }
        String normalise = path;
        while (normalise.length() > 1 && normalise.endsWith("/")) {
            normalise = normalise.substring(0, normalise.length() - 1);
        }
        if (normalise.length() <= 1) {
            throw ApiException.introuvable("Ressource APJ inconnue.");
        }
        String[] segments = normalise.substring(1).split("/", -1);
        for (int i = 0; i < segments.length; i++) {
            if (segments[i].isEmpty()) {
                throw ApiException.introuvable("Route APJ inconnue.");
            }
        }
        if ("lookups".equals(segments[0])) {
            String nom = segments.length == 2 ? decoderSegment(segments[1]) : null;
            return Route.lookup(nom);
        }
        if (segments.length > 4) {
            throw ApiException.introuvable("Route APJ inconnue.");
        }
        if (segments.length == 1 && "dashboard".equals(segments[0])) {
            return Route.dashboard();
        }
        if (segments.length == 1 && "metadata".equals(segments[0])) {
            return Route.metadata();
        }
        String resource = segments[0];
        if (segments.length == 1) {
            return new Route(resource, null, null, false, null);
        }
        if (segments.length == 2) {
            if ("actions".equals(segments[1])) {
                throw ApiException.introuvable("Route APJ inconnue.");
            }
            return new Route(resource, validerId(decoderSegment(segments[1])),
                    null, false, null);
        }
        if (segments.length == 3) {
            if ("actions".equals(segments[1])) {
                String action = decoderSegment(segments[2]);
                if (action.isEmpty()) {
                    throw ApiException.introuvable("Route APJ inconnue.");
                }
                return new Route(resource, null, action, false, null);
            }
            throw ApiException.introuvable("Route APJ inconnue.");
        }
        if ("actions".equals(segments[2])) {
            String id = validerId(decoderSegment(segments[1]));
            String action = decoderSegment(segments[3]);
            if (action.isEmpty()) {
                throw ApiException.introuvable("Route APJ inconnue.");
            }
            return new Route(resource, id, action, false, null);
        }
        throw ApiException.introuvable("Route APJ inconnue.");
    }

    private static String validerId(String id) throws ApiException {
        if (id == null || !id.matches(PATTERN_ID)) {
            throw ApiException.requeteInvalide("Identifiant APJ invalide.");
        }
        return id;
    }

    private static String decoderSegment(String valeur) {
        try {
            return URLDecoder.decode(valeur, "UTF-8");
        } catch (Exception e) {
            return "";
        }
    }

    private void executerLookup(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, Route route, Contexte contexte) throws Exception {
        contexte.operation = Operation.LOOKUP;
        if (!"GET".equals(req.getMethod())) {
            resp.setHeader("Allow", "GET");
            throw ApiException.methodeNonAutorisee(req.getMethod());
        }
        if (route.lookupName != null) {
            LookupDefinition definition = ApjRegistre.trouverLookup(route.lookupName);
            String terme = lireTerme(req);
            int limite = lireLimite(req);
            ApjRestService service = new ApjRestService(utilisateur);
            Connection connection = null;
            JsonObject resultat;
            try {
                connection = service.ouvrir();
                resultat = rechercherLookup(route.lookupName, req, service,
                        definition, terme, limite, connection);
                service.validerTransaction(connection);
            } catch (Exception e) {
                service.annulerTransaction(connection);
                throw e;
            } finally {
                service.fermer(connection);
            }
            ecrireJson(resp, HttpServletResponse.SC_OK, resultat);
            return;
        }
        throw ApiException.introuvable("Ressource de lookup inconnue.");
    }

    private JsonObject rechercherLookup(String nom, HttpServletRequest req,
            ApjRestService service, LookupDefinition definition, String terme,
            int limite, Connection connection) throws Exception {
        if ("ventes-livrables".equals(nom)) {
            return rechercherVentesLivrables(connection, terme, limite);
        }
        if ("lignes-vente".equals(nom)) {
            return rechercherLignesVente(connection,
                    lireIdentifiantLookup(req, "idvente"), terme, limite);
        }
        if ("lots-disponibles".equals(nom)) {
            return rechercherLotsDisponibles(connection,
                    lireIdentifiantLookup(req, "idproduit"),
                    lireIdentifiantLookup(req, "idmagasin"), terme, limite);
        }

        ClassMAPTable filtre = ApjRegistre.instancier(definition.classeModele);
        filtre.setValChamp(definition.champRecherche, terme);
        for (int i = 0; i < definition.champsContexte.length; i++) {
            String champ = definition.champsContexte[i];
            filtre.setValChamp(champ, lireIdentifiantLookup(req, champ));
        }
        String tri = " ORDER BY " + definition.champRecherche + " ASC, "
                + definition.champValeur + " ASC";
        PageResult page = service.rechercher(filtre, 1, limite, tri, connection);
        return convertirLookup(page, definition);
    }

    private static JsonObject rechercherVentesLivrables(Connection connection,
            String terme, int limite) throws SQLException {
        String sql = "SELECT * FROM ("
                + "SELECT v.ID, v.DESIGNATION, v.IDMAGASIN, v.IDCLIENT "
                + "FROM VENTE v "
                + "WHERE v.ETAT = 11 "
                + "AND EXISTS (SELECT 1 FROM VENTE_DETAILS_RESTE r "
                + "WHERE r.IDVENTE = v.ID AND r.RESTE > 0) "
                + "AND (UPPER(v.ID) LIKE ? OR UPPER(NVL(v.DESIGNATION, ' ')) LIKE ?) "
                + "ORDER BY v.DATY DESC, v.ID DESC) "
                + "WHERE ROWNUM <= ?";
        String recherche = "%" + terme.toUpperCase(Locale.ROOT) + "%";
        JsonArray items = new JsonArray();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, recherche);
            statement.setString(2, recherche);
            statement.setInt(3, limite);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    String id = result.getString("ID");
                    String designation = result.getString("DESIGNATION");
                    JsonObject item = new JsonObject();
                    item.addProperty("value", id);
                    item.addProperty("label",
                            designation == null || designation.trim().isEmpty()
                                    ? id : id + " - " + designation.trim());
                    JsonObject valeurs = new JsonObject();
                    ajouterValeur(valeurs, "idmagasin", result.getString("IDMAGASIN"));
                    ajouterValeur(valeurs, "idclient", result.getString("IDCLIENT"));
                    item.add("values", valeurs);
                    items.add(item);
                }
            }
        }
        return reponseLookup(items);
    }

    private static JsonObject rechercherLignesVente(Connection connection,
            String idVente, String terme, int limite) throws SQLException {
        String sql = "SELECT * FROM ("
                + "SELECT r.ID, r.IDPRODUIT, r.IDUNITE, r.RESTE, r.UNITELIB, "
                + "NVL(p.LIBELLEVENTE, p.LIBELLE) AS PRODUITLIB "
                + "FROM VENTE_DETAILS_RESTE r "
                + "JOIN VENTE v ON v.ID = r.IDVENTE "
                + "JOIN AS_INGREDIENTS p ON p.ID = r.IDPRODUIT "
                + "WHERE r.IDVENTE = ? AND v.ETAT = 11 AND r.RESTE > 0 "
                + "AND (UPPER(r.ID) LIKE ? OR UPPER(r.IDPRODUIT) LIKE ? "
                + "OR UPPER(NVL(p.LIBELLEVENTE, p.LIBELLE)) LIKE ?) "
                + "ORDER BY p.LIBELLE, r.ID) WHERE ROWNUM <= ?";
        String recherche = "%" + terme.toUpperCase(Locale.ROOT) + "%";
        JsonArray items = new JsonArray();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, idVente);
            statement.setString(2, recherche);
            statement.setString(3, recherche);
            statement.setString(4, recherche);
            statement.setInt(5, limite);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    String id = result.getString("ID");
                    String produit = result.getString("PRODUITLIB");
                    BigDecimal reste = result.getBigDecimal("RESTE");
                    String unite = result.getString("UNITELIB");
                    String libelle = (produit == null || produit.trim().isEmpty()
                            ? result.getString("IDPRODUIT") : produit.trim())
                            + " - ligne " + id + " - reste "
                            + formaterNombre(reste)
                            + (unite == null || unite.trim().isEmpty()
                                    ? "" : " " + unite.trim());
                    JsonObject item = new JsonObject();
                    item.addProperty("value", id);
                    item.addProperty("label", libelle);
                    JsonObject valeurs = new JsonObject();
                    ajouterValeur(valeurs, "idproduit", result.getString("IDPRODUIT"));
                    ajouterValeur(valeurs, "qte", reste);
                    ajouterValeur(valeurs, "unite", result.getString("IDUNITE"));
                    item.add("values", valeurs);
                    items.add(item);
                }
            }
        }
        return reponseLookup(items);
    }

    private static JsonObject rechercherLotsDisponibles(Connection connection,
            String idProduit, String idMagasin, String terme, int limite) throws Exception {
        String typeStock;
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT TYPESTOCK FROM AS_INGREDIENTS WHERE ID = ?")) {
            statement.setString(1, idProduit);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    throw ApiException.champInvalide(
                            "idproduit", "Le produit sélectionné n'existe pas.");
                }
                typeStock = result.getString("TYPESTOCK");
            }
        }
        if ("CUMP".equalsIgnoreCase(typeStock)) {
            throw ApiException.champInvalide("idproduit",
                    "Un produit géré en CUMP ne possède pas de lot source sélectionnable.");
        }
        List<MvtStock.LotDisponible> lots = MvtStock.rechercherLotsDisponibles(
                idProduit, idMagasin, terme, limite, connection);
        JsonArray items = new JsonArray();
        for (int i = 0; i < lots.size(); i++) {
            MvtStock.LotDisponible lot = lots.get(i);
            JsonObject item = new JsonObject();
            item.addProperty("value", lot.id);
            item.addProperty("label",
                    lot.id + " - reste " + formaterNombre(lot.reste));
            items.add(item);
        }
        return reponseLookup(items);
    }

    private static String lireIdentifiantLookup(HttpServletRequest req, String nom)
            throws ApiException {
        String[] valeurs = req.getParameterValues(nom);
        if (valeurs == null || valeurs.length != 1 || valeurs[0] == null
                || !valeurs[0].matches(PATTERN_ID)) {
            throw ApiException.champInvalide(nom,
                    "Un identifiant valide est obligatoire pour ce lookup.");
        }
        return valeurs[0];
    }

    private static void ajouterValeur(JsonObject json, String nom, Object valeur) {
        if (valeur == null) {
            json.add(nom, JsonNull.INSTANCE);
        } else if (valeur instanceof Number) {
            json.addProperty(nom, (Number) valeur);
        } else if (valeur instanceof Boolean) {
            json.addProperty(nom, (Boolean) valeur);
        } else {
            json.addProperty(nom, String.valueOf(valeur));
        }
    }

    private static JsonObject reponseLookup(JsonArray items) {
        JsonObject json = new JsonObject();
        json.add("items", items);
        return json;
    }

    private static String formaterNombre(BigDecimal valeur) {
        return valeur == null ? "0" : valeur.stripTrailingZeros().toPlainString();
    }

    private static JsonObject convertirLookup(PageResult page,
            LookupDefinition definition) throws Exception {
        JsonArray items = new JsonArray();
        List<ClassMAPTable> rows = page.getRows();
        for (int i = 0; i < rows.size(); i++) {
            ClassMAPTable modele = rows.get(i);
            String valeur = texteChamp(modele, definition.champValeur);
            if (valeur == null) {
                throw new IllegalStateException("Valeur de lookup absente.");
            }
            String libelle = construireLibelle(modele, definition);
            if (libelle == null || libelle.isEmpty()) {
                libelle = valeur;
            }
            JsonObject item = new JsonObject();
            item.addProperty("value", valeur);
            item.addProperty("label", libelle);
            if (definition.champsValeurs.length > 0) {
                JsonObject valeurs = new JsonObject();
                for (int j = 0; j < definition.champsValeurs.length; j++) {
                    String champ = definition.champsValeurs[j];
                    ajouterValeur(valeurs, champ, RequeteJson.valeurChamp(modele, champ));
                }
                item.add("values", valeurs);
            }
            items.add(item);
        }
        return reponseLookup(items);
    }

    private static String construireLibelle(ClassMAPTable modele,
            LookupDefinition definition) throws Exception {
        if (definition.champsLibelle == null || definition.champsLibelle.length == 0) {
            return null;
        }
        String premier = texteChamp(modele, definition.champsLibelle[0]);
        if (premier != null && !premier.trim().isEmpty()) {
            return premier.trim();
        }
        StringBuilder resultat = new StringBuilder();
        for (int i = 1; i < definition.champsLibelle.length; i++) {
            String morceau = texteChamp(modele, definition.champsLibelle[i]);
            if (morceau == null || morceau.trim().isEmpty()) {
                continue;
            }
            if (resultat.length() > 0) {
                resultat.append(' ');
            }
            resultat.append(morceau.trim());
        }
        return resultat.length() == 0 ? null : resultat.toString();
    }

    private static String texteChamp(ClassMAPTable modele, String champ) throws Exception {
        Object valeur = RequeteJson.valeurChamp(modele, champ);
        return valeur == null ? null : String.valueOf(valeur);
    }

    private static String lireTerme(HttpServletRequest req) throws ApiException {
        String[] termes = req.getParameterValues("q");
        if (termes == null || termes.length != 1) {
            throw ApiException.requeteInvalide("Le paramètre q est obligatoire.");
        }
        String terme = termes[0] == null ? "" : termes[0].trim();
        if (terme.length() < 2) {
            throw ApiException.requeteInvalide(
                    "Le terme de recherche doit contenir au moins 2 caractères.");
        }
        if (terme.length() > LONGUEUR_MAX_RECHERCHE) {
            throw ApiException.requeteInvalide(
                    "Le terme de recherche ne doit pas dépasser "
                            + LONGUEUR_MAX_RECHERCHE + " caractères.");
        }
        if (terme.indexOf('%') >= 0 || terme.indexOf('_') >= 0
                || terme.indexOf('*') >= 0 || terme.indexOf(',') >= 0) {
            throw ApiException.requeteInvalide(
                    "Le terme de recherche contient un caractère réservé.");
        }
        return terme;
    }

    private static int lireLimite(HttpServletRequest req) throws ApiException {
        String[] limites = req.getParameterValues("limit");
        if (limites == null) {
            return LIMITE_DEFAUT;
        }
        if (limites.length != 1) {
            throw ApiException.requeteInvalide("Le paramètre limit doit être fourni une seule fois.");
        }
        try {
            int limite = Integer.parseInt(limites[0]);
            if (limite >= 1 && limite <= LIMITE_MAX) {
                return limite;
            }
        } catch (NumberFormatException ignored) {
            // Message commun ci-dessous.
        }
        throw ApiException.requeteInvalide(
                "Le paramètre limit doit être un entier entre 1 et " + LIMITE_MAX + ".");
    }

    private void rechercher(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, RessourceDefinition resource,
            Contexte contexte) throws Exception {
        contexte.operation = Operation.LECTURE;
        validerParametresRecherche(req, resource);
        int page = lirePage(req.getParameter("page"));
        int pageSize = lirePageSize(req.getParameter("pageSize"));
        String tri = construireTri(req, resource);
        ClassMAPTable modeleReference = ApjRegistre.instancier(resource.classeLecture);
        LinkedHashMap<String, Object> valeurs = lireFiltres(req, resource, modeleReference);
        ClassMAPTable filtre = ApjRegistre.instancier(resource.classeLecture);
        StringBuilder apresWhere = new StringBuilder();
        Iterator<Map.Entry<String, Object>> it = valeurs.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, Object> entree = it.next();
            String champ = entree.getKey();
            Object valeur = entree.getValue();
            FiltreDefinition definition = resource.filtres.get(champ);
            if (definition.type == TypeFiltre.TEXTE) {
                filtre.setValChamp(champ, valeur);
            } else if (definition.type == TypeFiltre.SELECT) {
                filtre.addAttributRecherchePrecis(champ);
                filtre.setValChamp(champ, valeur);
            } else if (definition.type == TypeFiltre.DATE) {
                apresWhere.append(" AND TRUNC(").append(champ)
                        .append(") = TO_DATE('").append(String.valueOf(valeur))
                        .append("','YYYY-MM-DD')");
            } else if (definition.type == TypeFiltre.NOMBRE) {
                apresWhere.append(" AND ").append(champ).append(" = ")
                        .append(formaterNombreSql(valeur));
            } else if (definition.type == TypeFiltre.BOOLEEN) {
                apresWhere.append(" AND ").append(champ).append(" = ")
                        .append(Boolean.TRUE.equals(valeur) ? "1" : "0");
            }
        }
        apresWhere.append(tri);
        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        JsonObject body;
        try {
            connection = service.ouvrir();
            PageResult resultat = service.rechercher(
                    filtre, page, pageSize, apresWhere.toString(), connection);
            JsonArray rows = new JsonArray();
            List<ClassMAPTable> lignes = resultat.getRows();
            for (int i = 0; i < lignes.size(); i++) {
                ClassMAPTable ligne = lignes.get(i);
                JsonObject ligneJson = RequeteJson.versJson(ligne, resource.champsLecture);
                GeoJsonService.ajouterPoints(connection, ligne, ligneJson);
                rows.add(ligneJson);
            }
            body = new JsonObject();
            body.add("rows", rows);
            body.addProperty("page", page);
            body.addProperty("pageSize", pageSize);
            body.addProperty("total", resultat.getTotal());
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, body);
    }

    private static void validerParametresRecherche(HttpServletRequest req,
            RessourceDefinition resource) throws ApiException {
        Iterator<Map.Entry<String, String[]>> it = req.getParameterMap().entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, String[]> parametre = it.next();
            String nom = parametre.getKey();
            if (!"page".equals(nom) && !"pageSize".equals(nom)
                    && !"sort".equals(nom) && !"order".equals(nom)
                    && !resource.filtres.containsKey(nom)) {
                throw ApiException.requeteInvalide(
                        "Le paramètre de recherche \"" + nom + "\" n'est pas autorisé.");
            }
            if (parametre.getValue() == null || parametre.getValue().length != 1) {
                throw ApiException.requeteInvalide(
                        "Le paramètre \"" + nom + "\" doit être fourni une seule fois.");
            }
        }
    }

    private static String construireTri(HttpServletRequest req,
            RessourceDefinition resource) throws ApiException {
        String champ = req.getParameter("sort");
        String ordre = req.getParameter("order");
        if (champ == null || champ.trim().isEmpty()) {
            if (ordre != null && !ordre.trim().isEmpty()) {
                throw ApiException.requeteInvalide(
                        "Le paramètre order nécessite un champ sort autorisé.");
            }
            return " ORDER BY id DESC";
        }
        champ = champ.trim();
        boolean autorise = false;
        for (int i = 0; i < resource.champsTri.length; i++) {
            if (resource.champsTri[i].equals(champ)) {
                autorise = true;
                break;
            }
        }
        if (!autorise) {
            throw ApiException.requeteInvalide(
                    "Le champ de tri \"" + champ + "\" n'est pas autorisé.");
        }
        String direction = ordre == null || ordre.trim().isEmpty()
                ? "ASC" : ordre.trim().toUpperCase(Locale.ROOT);
        if (!"ASC".equals(direction) && !"DESC".equals(direction)) {
            throw ApiException.requeteInvalide("Le paramètre order doit valoir asc ou desc.");
        }
        return " ORDER BY " + champ + " " + direction
                + ("id".equals(champ) ? "" : ", id ASC");
    }

    private static LinkedHashMap<String, Object> lireFiltres(HttpServletRequest req,
            RessourceDefinition resource, ClassMAPTable modele)
            throws Exception {
        LinkedHashMap<String, Object> valeurs = new LinkedHashMap<String, Object>();
        Iterator<Map.Entry<String, FiltreDefinition>> it =
                resource.filtres.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, FiltreDefinition> entree = it.next();
            String nom = entree.getKey();
            String valeur = req.getParameter(nom);
            if (valeur == null) {
                continue;
            }
            valeur = valeur.trim();
            if (valeur.isEmpty()) {
                throw ApiException.champInvalide(nom, "Le filtre ne peut pas être vide.");
            }
            if (valeur.length() > 255) {
                throw ApiException.champInvalide(nom,
                        "Le filtre ne doit pas dépasser 255 caractères.");
            }
            valeurs.put(nom, parserValeurFiltre(modele, nom, entree.getValue().type, valeur));
        }
        return valeurs;
    }

    private static Object parserValeurFiltre(ClassMAPTable modele, String champ,
            TypeFiltre type, String valeur) throws Exception {
        Field field = modele.getFieldByName(champ);
        if (field == null) {
            throw new IllegalStateException(
                    "Le champ de filtre " + champ + " est introuvable dans "
                            + modele.getClass().getName() + ".");
        }
        Class<?> javaType = field.getType();
        if (type == TypeFiltre.TEXTE
                || type == TypeFiltre.SELECT) {
            if (javaType != String.class) {
                throw new IllegalStateException(
                        "Le filtre " + champ + " doit être déclaré sur un champ texte.");
            }
            return valeur;
        }
        if (type == TypeFiltre.NOMBRE) {
            return parserNombre(champ, javaType, valeur);
        }
        if (type == TypeFiltre.DATE) {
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
        }
        if (type == TypeFiltre.BOOLEEN) {
            if (javaType != boolean.class && javaType != Boolean.class) {
                throw new IllegalStateException(
                        "Le filtre " + champ + " doit être déclaré sur un booléen.");
            }
            if ("true".equalsIgnoreCase(valeur)) {
                return Boolean.TRUE;
            }
            if ("false".equalsIgnoreCase(valeur)) {
                return Boolean.FALSE;
            }
            throw ApiException.champInvalide(champ, "La valeur doit être true ou false.");
        }
        throw new IllegalStateException("Type de filtre APJ non pris en charge.");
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
                double resultat = nombre.doubleValue();
                if (Double.isFinite(resultat)) {
                    return Double.valueOf(resultat);
                }
            } else if (type == float.class || type == Float.class) {
                float resultat = nombre.floatValue();
                if (Float.isFinite(resultat)) {
                    return Float.valueOf(resultat);
                }
            } else if (type == BigDecimal.class) {
                return nombre;
            } else {
                throw new IllegalStateException(
                        "Le filtre numérique " + champ + " n'a pas de type pris en charge.");
            }
        } catch (NumberFormatException e) {
            throw ApiException.champInvalide(champ, "Le filtre doit être un nombre valide.");
        } catch (ArithmeticException e) {
            throw ApiException.champInvalide(champ, "Le filtre doit être un nombre valide.");
        }
        throw ApiException.champInvalide(champ, "Le filtre doit être un nombre fini.");
    }

    private static String formaterNombreSql(Object valeur) {
        if (valeur instanceof BigDecimal) {
            return ((BigDecimal) valeur).toPlainString();
        }
        if (valeur instanceof Double) {
            return BigDecimal.valueOf(((Double) valeur).doubleValue()).toPlainString();
        }
        if (valeur instanceof Float) {
            return BigDecimal.valueOf(((Float) valeur).doubleValue()).toPlainString();
        }
        return String.valueOf(valeur);
    }

    private void obtenir(HttpServletResponse resp, UserEJBBean utilisateur,
            RessourceDefinition resource, String id, Contexte contexte)
            throws Exception {
        contexte.operation = Operation.LECTURE;
        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        JsonObject body;
        try {
            connection = service.ouvrir();
            body = chargerDetail(service, connection, resource, id, null);
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, body);
    }

    private void creer(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, RessourceDefinition resource,
            Contexte contexte) throws Exception {
        verifierNonLectureSeule(resource);
        contexte.operation = Operation.CREATION;
        JsonObject payload = lireCorps(req);
        ClassMAPTable modele = ApjRegistre.instancier(resource.classeModele);
        JsonElement pointsEcrits = GeoJsonService.retirerPoints(payload, modele);
        RequeteJson body = new RequeteJson(payload, resource.champsEcriture, modele, true);
        body.verifier();
        String geojson = pointsEcrits == null ? null : GeoJsonService.versGeoJson(pointsEcrits);
        body.appliquer(modele);
        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        JsonObject json;
        String nouvelId;
        try {
            connection = service.ouvrir();
            Object cree = service.creer(modele, connection);
            if (!(cree instanceof ClassMAPTable)) {
                throw new IllegalStateException("La création APJ n'a pas retourné d'objet.");
            }
            if (pointsEcrits != null) {
                GeoJsonService.ecrireGeometrie(connection, (ClassMAPTable) cree, geojson);
            }
            nouvelId = ((ClassMAPTable) cree).getTuppleID();
            ClassMAPTable lecture = service.obtenir(
                    ApjRegistre.instancier(resource.classeLecture), nouvelId, connection);
            if (lecture == null) {
                throw new IllegalStateException("Objet APJ créé introuvable après relecture.");
            }
            body.appliquerChampsNuls(lecture);
            json = RequeteJson.versJson(lecture, resource.champsLecture);
            GeoJsonService.ajouterPoints(connection, lecture, json);
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        resp.setHeader("Location",
                req.getContextPath() + req.getServletPath() + "/" + resource.nom
                        + "/" + encodeSegment(nouvelId));
        ecrireJson(resp, HttpServletResponse.SC_CREATED, json);
    }

    private void modifier(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, RessourceDefinition resource,
            String id, Contexte contexte) throws Exception {
        verifierNonLectureSeule(resource);
        contexte.operation = Operation.MODIFICATION;
        JsonObject payload = lireCorps(req);
        ClassMAPTable modeleReference = ApjRegistre.instancier(resource.classeModele);
        JsonElement pointsEcrits = GeoJsonService.retirerPoints(payload, modeleReference);
        RequeteJson body = new RequeteJson(payload, resource.champsEcriture, modeleReference, false);
        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        JsonObject json;
        try {
            connection = service.ouvrir();
            ClassMAPTable existant = service.obtenir(
                    ApjRegistre.instancier(resource.classeModele), id, connection);
            if (existant == null) {
                throw introuvable(id);
            }
            body.verifier();
            String geojson = pointsEcrits == null ? null : GeoJsonService.versGeoJson(pointsEcrits);
            body.appliquer(existant);
            service.modifier(existant, connection);
            if (pointsEcrits != null) {
                GeoJsonService.ecrireGeometrie(connection, existant, geojson);
            }
            ClassMAPTable lecture = service.obtenir(
                    ApjRegistre.instancier(resource.classeLecture), id, connection);
            if (lecture == null) {
                throw new IllegalStateException("Objet APJ modifié introuvable après relecture.");
            }
            body.appliquerChampsNuls(lecture);
            json = RequeteJson.versJson(lecture, resource.champsLecture);
            GeoJsonService.ajouterPoints(connection, lecture, json);
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, json);
    }

    private void supprimer(HttpServletResponse resp, UserEJBBean utilisateur,
            RessourceDefinition resource, String id, Contexte contexte)
            throws Exception {
        verifierNonLectureSeule(resource);
        contexte.operation = Operation.SUPPRESSION;
        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        try {
            connection = service.ouvrir();
            ClassMAPTable existant = service.obtenir(
                    ApjRegistre.instancier(resource.classeModele), id, connection);
            if (existant == null) {
                throw introuvable(id);
            }
            service.supprimer(existant, connection);
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        resp.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    private static void verifierNonLectureSeule(RessourceDefinition resource)
            throws ApiException {
        if (resource.lectureSeule) {
            throw ApiException.lectureSeule();
        }
    }

    /**
     * Vrai si le modèle redéfinit {@code annulerObject(String, Connection)}
     * pour gérer lui-même l'annulation d'un objet validé (par exemple un
     * mouvement de stock inverse). Un modèle qui hérite seulement de
     * {@code ClassEtat.annulerObject} ne peut annuler que les brouillons.
     */
    private static boolean possedeAnnulationMetier(ClassMAPTable objet) {
        try {
            Method methode = objet.getClass().getMethod(
                    "annulerObject", String.class, Connection.class);
            return methode.getDeclaringClass() != ClassEtat.class;
        } catch (NoSuchMethodException e) {
            return false;
        }
    }

    private void executerAction(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, RessourceDefinition resource,
            String id, ActionRessource action, Contexte contexte)
            throws Exception {
        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        JsonObject body;
        try {
            connection = service.ouvrir();
            ClassMAPTable existant = service.obtenir(
                    ApjRegistre.instancier(resource.classeModele), id, connection);
            if (existant == null) {
                throw introuvable(id);
            }
            String idResultat = id;
            if (action.type == TypeAction.VALIDER) {
                utilisateur.verifierAutorisation("validate", existant);
                if (!(existant instanceof ClassEtat)
                        || ((ClassEtat) existant).getEtat() != ConstanteEtat.getEtatCreer()) {
                    throw ApiException.champInvalide("etat",
                            "Seul un objet à l'état créé peut être validé.");
                }
                Object resultat = service.valider(existant, connection);
                if (resultat instanceof ClassMAPTable) {
                    idResultat = ((ClassMAPTable) resultat).getTuppleID();
                }
            } else if (action.type == TypeAction.ANNULER) {
                utilisateur.verifierAutorisation("update", existant);
                if (!(existant instanceof ClassEtat)) {
                    throw ApiException.champInvalide("etat",
                            "Seul un objet à état peut être annulé.");
                }
                if (((ClassEtat) existant).getEtat() >= ConstanteEtat.getEtatValider()
                        && !possedeAnnulationMetier(existant)) {
                    throw ApiException.champInvalide("etat",
                            "Un objet validé ne peut pas être annulé.");
                }
                Object resultat = service.annuler(existant, connection);
                if (resultat instanceof ClassMAPTable) {
                    idResultat = ((ClassMAPTable) resultat).getTuppleID();
                }
            } else {
                throw new IllegalStateException("Type d'action APJ non pris en charge.");
            }
            body = chargerDetail(service, connection, resource, idResultat, null);
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, body);
    }

    private void executerActionAvecCorps(HttpServletRequest req,
            HttpServletResponse resp, UserEJBBean utilisateur,
            RessourceDefinition resource, String id, ActionRessource action,
            Contexte contexte) throws Exception {
        verifierNonLectureSeule(resource);
        JsonObject payload = lireCorps(req);
        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        JsonObject body;
        String idResultat = id;
        try {
            connection = service.ouvrir();
            ClassMAPTable modele;
            if (id == null) {
                modele = ApjRegistre.instancier(resource.classeModele);
                utilisateur.verifierAutorisation("insert", modele);
            } else {
                modele = service.obtenir(
                        ApjRegistre.instancier(resource.classeModele), id, connection);
                if (modele == null) {
                    throw introuvable(id);
                }
                utilisateur.verifierAutorisation("update", modele);
            }
            if (!(modele instanceof ActionAvecCorps)) {
                throw new IllegalStateException(
                        "L'action APJ " + action.nom + " n'est pas implémentée par "
                                + resource.classeModele + ".");
            }
            modele.setUserEJBBean(utilisateur);
            ActionAvecCorps executable = (ActionAvecCorps) modele;
            body = executable.executerAction(id, payload, connection);
            String idRetour = executable.idResultat(body);
            if (idRetour != null && !idRetour.trim().isEmpty()) {
                idResultat = idRetour;
            }
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        if (id == null) {
            if (idResultat == null || idResultat.trim().isEmpty()) {
                throw new IllegalStateException(
                        "L'action APJ " + action.nom + " n'a pas retourné d'identifiant.");
            }
            resp.setHeader("Location",
                    req.getContextPath() + req.getServletPath() + "/" + resource.nom
                            + "/" + encodeSegment(idResultat));
        }
        ecrireJson(resp,
                id == null ? HttpServletResponse.SC_CREATED : HttpServletResponse.SC_OK,
                body);
    }

    private void sauverAvecDetails(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, RessourceDefinition resource,
            String id, Contexte contexte) throws Exception {
        verifierNonLectureSeule(resource);
        JsonObject payload = lireCorps(req);
        validerPayloadDetails(payload);
        JsonObject parentJson = objetObligatoire(payload, "parent");
        JsonArray ajoutees = tableau(payload, "lignesAjoutees");
        JsonArray modifiees = tableau(payload, "lignesModifiees");
        JsonArray supprimees = tableau(payload, "lignesSupprimees");
        RessourceDefinition enfant =
                ApjRegistre.trouverInterne(resource.detailEnfant);
        String liaison = liaisonMasterDetail(resource, enfant);
        ClassMAPTable modeleParentRef = ApjRegistre.instancier(resource.classeModele);
        RequeteJson parentBody = new RequeteJson(
                parentJson, resource.champsEcriture, modeleParentRef, "", id == null);

        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        JsonObject response;
        String idResultat = id;
        try {
            connection = service.ouvrir();
            if (id == null) {
                if (modifiees.size() > 0 || supprimees.size() > 0) {
                    throw ApiException.requeteInvalide(
                            "Aucune ligne ne peut être modifiée ou supprimée lors d'une création.");
                }
                parentBody.verifier();
                ClassMAPTable parent = ApjRegistre.instancier(resource.classeModele);
                parentBody.appliquer(parent);
                ClassMAPTable[] filles = construireAjouts(ajoutees, enfant);
                LigneDetail[] sourcesAjouts = sourcesLignes("lignesAjoutees", filles.length);
                try {
                    Object cree = service.creerAvecFilles(parent, liaison, filles, connection);
                    if (!(cree instanceof ClassMAPTable)) {
                        throw new IllegalStateException(
                                "La création maître-détail APJ n'a pas retourné d'objet.");
                    }
                    idResultat = ((ClassMAPTable) cree).getTuppleID();
                    response = chargerDetail(service, connection, resource, idResultat, parentBody);
                } catch (ErreurLigneDetail e) {
                    throw erreurLigneDetail(e, sourcesAjouts, filles,
                            null, null, null);
                }
            } else {
                ClassMAPTable existant = service.obtenir(
                        ApjRegistre.instancier(resource.classeModele), id, connection);
                if (existant == null) {
                    throw introuvable(id);
                }
                parentBody.verifier();
                parentBody.appliquer(existant);
                ArrayList<ClassMAPTable> existantes = lireLignesEnfant(
                        service, connection, enfant, liaison, id);
                LinkedHashMap<String, LigneDetail> sourcesSuppressions =
                        new LinkedHashMap<String, LigneDetail>();
                ArrayList<String> idsSupprimes =
                        lireIdsSupprimes(supprimees, sourcesSuppressions);
                LinkedHashMap<String, RequeteJson> modifications =
                        new LinkedHashMap<String, RequeteJson>();
                LinkedHashMap<String, LigneDetail> sourcesModifications =
                        new LinkedHashMap<String, LigneDetail>();
                lireModifications(modifiees, enfant, modifications, sourcesModifications);
                verifierAppartenance(idsSupprimes, modifications, existantes,
                        sourcesSuppressions, sourcesModifications);
                ArrayList<ClassMAPTable> filles = new ArrayList<ClassMAPTable>();
                for (int i = 0; i < existantes.size(); i++) {
                    ClassMAPTable ligne = existantes.get(i);
                    String ligneId = ligne.getTuppleID();
                    if (idsSupprimes.contains(ligneId)) {
                        continue;
                    }
                    RequeteJson modification = modifications.get(ligneId);
                    if (modification != null) {
                        modification.appliquer(ligne);
                    }
                    filles.add(ligne);
                }
                ClassMAPTable[] ajouts = construireAjouts(ajoutees, enfant);
                LigneDetail[] sourcesAjouts = sourcesLignes("lignesAjoutees", ajouts.length);
                for (int i = 0; i < ajouts.length; i++) {
                    filles.add(ajouts[i]);
                }
                ClassMAPTable[] tableauFilles =
                        filles.toArray(new ClassMAPTable[filles.size()]);
                try {
                    service.modifierAvecFilles(existant, liaison, tableauFilles, connection);
                    response = chargerDetail(service, connection, resource, idResultat, parentBody);
                } catch (ErreurLigneDetail e) {
                    throw erreurLigneDetail(e, sourcesAjouts, ajouts,
                            existantes, sourcesModifications, sourcesSuppressions);
                }
            }
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        if (id == null) {
            resp.setHeader("Location",
                    req.getContextPath() + req.getServletPath() + "/" + resource.nom
                            + "/" + encodeSegment(idResultat));
        }
        ecrireJson(resp,
                id == null ? HttpServletResponse.SC_CREATED : HttpServletResponse.SC_OK,
                response);
    }

    private static void validerPayloadDetails(JsonObject payload) throws ApiException {
        Iterator<Map.Entry<String, JsonElement>> it = payload.entrySet().iterator();
        while (it.hasNext()) {
            String cle = it.next().getKey();
            if (!"parent".equals(cle) && !"lignesAjoutees".equals(cle)
                    && !"lignesModifiees".equals(cle) && !"lignesSupprimees".equals(cle)) {
                throw ApiException.champInvalide(cle, "Champ non autorisé.");
            }
        }
    }

    private static JsonObject objetObligatoire(JsonObject payload, String champ)
            throws ApiException {
        JsonElement element = payload.get(champ);
        if (element == null || element.isJsonNull() || !element.isJsonObject()) {
            throw ApiException.champInvalide(champ,
                    "Le champ " + champ + " doit être un objet.");
        }
        return element.getAsJsonObject();
    }

    private static JsonArray tableau(JsonObject payload, String champ) throws ApiException {
        JsonElement element = payload.get(champ);
        if (element == null) {
            return new JsonArray();
        }
        if (!element.isJsonArray()) {
            throw ApiException.champInvalide(champ,
                    "Le champ " + champ + " doit être un tableau.");
        }
        return element.getAsJsonArray();
    }

    private static String liaisonMasterDetail(RessourceDefinition parent,
            RessourceDefinition enfant) throws Exception {
        ClassMAPTable modeleParent = ApjRegistre.instancier(parent.classeModele);
        ClassMAPTable modeleEnfant = ApjRegistre.instancier(enfant.classeModele);
        if (!(modeleParent instanceof ClassMere) || !(modeleEnfant instanceof ClassFille)) {
            throw new IllegalStateException(
                    "La relation maître-détail APJ est mal déclarée pour " + parent.nom + ".");
        }
        ClassMere mere = (ClassMere) modeleParent;
        ClassFille fille = (ClassFille) modeleEnfant;
        String nomClasseFille = mere.getNomClasseFille();
        String nomClasseMere = fille.getNomClasseMere();
        String liaisonFille = mere.getLiaisonFille();
        String liaisonMere = fille.getLiaisonMere();
        if (nomClasseFille == null || !nomClasseFille.equals(enfant.classeModele)
                || nomClasseMere == null || !nomClasseMere.equals(parent.classeModele)
                || liaisonFille == null || liaisonFille.trim().isEmpty()
                || liaisonMere == null || !liaisonFille.equals(liaisonMere)) {
            throw new IllegalStateException(
                    "La relation maître-détail APJ est incohérente pour " + parent.nom + ".");
        }
        return liaisonFille;
    }

    private static JsonObject chargerDetail(ApjRestService service, Connection connection,
            RessourceDefinition resource, String id, RequeteJson overlay)
            throws Exception {
        ClassMAPTable lecture = service.obtenir(
                ApjRegistre.instancier(resource.classeLecture), id, connection);
        if (lecture == null) {
            throw introuvable(id);
        }
        if (overlay != null) {
            overlay.appliquerChampsNuls(lecture);
        }
        JsonObject parentJson = RequeteJson.versJson(lecture, resource.champsLecture);
        GeoJsonService.ajouterPoints(connection, lecture, parentJson);
        if (resource.detailEnfant != null) {
            JsonArray details = lireDetails(service, connection, resource, id);
            JsonObject body = new JsonObject();
            body.add("parent", parentJson);
            body.add("details", details);
            return body;
        }
        for (int i = 0; i < resource.relations.length; i++) {
            RelationLiee relation = resource.relations[i];
            parentJson.add(relation.nom, lireRelation(service, connection, relation, id));
        }
        return parentJson;
    }

    private static JsonArray lireDetails(ApjRestService service, Connection connection,
            RessourceDefinition parent, String idParent) throws Exception {
        RessourceDefinition enfant =
                ApjRegistre.trouverInterne(parent.detailEnfant);
        String liaison = liaisonMasterDetail(parent, enfant);
        ClassMAPTable filtre = ApjRegistre.instancier(enfant.classeLecture);
        filtre.addAttributRecherchePrecis(liaison);
        filtre.setValChamp(liaison, idParent);
        Object[] objets = service.rechercherTout(filtre, connection);
        JsonArray details = new JsonArray();
        if (objets != null) {
            for (int i = 0; i < objets.length; i++) {
                if (objets[i] instanceof ClassMAPTable) {
                    ClassMAPTable objet = (ClassMAPTable) objets[i];
                    JsonObject detail = RequeteJson.versJson(
                            objet, enfant.champsLecture);
                    GeoJsonService.ajouterPoints(connection, objet, detail);
                    details.add(detail);
                }
            }
        }
        return details;
    }

    private static JsonArray lireRelation(ApjRestService service, Connection connection,
            RelationLiee relation, String idParent) throws Exception {
        ClassMAPTable filtre = ApjRegistre.instancier(relation.classeModele);
        filtre.addAttributRecherchePrecis(relation.champLiaison);
        filtre.setValChamp(relation.champLiaison, idParent);
        Object[] objets = service.rechercherTout(filtre, relation.apresWhere, connection);
        JsonArray resultat = new JsonArray();
        if (objets != null) {
            for (int i = 0; i < objets.length; i++) {
                if (objets[i] instanceof ClassMAPTable) {
                    ClassMAPTable objet = (ClassMAPTable) objets[i];
                    JsonObject ligne = RequeteJson.versJson(
                            objet, relation.champsLecture);
                    GeoJsonService.ajouterPoints(connection, objet, ligne);
                    resultat.add(ligne);
                }
            }
        }
        return resultat;
    }

    private static ArrayList<ClassMAPTable> lireLignesEnfant(ApjRestService service,
            Connection connection, RessourceDefinition enfant,
            String liaison, String idParent) throws Exception {
        ClassMAPTable filtre = ApjRegistre.instancier(enfant.classeModele);
        filtre.addAttributRecherchePrecis(liaison);
        filtre.setValChamp(liaison, idParent);
        Object[] objets = service.rechercherTout(filtre, connection);
        ArrayList<ClassMAPTable> lignes = new ArrayList<ClassMAPTable>();
        if (objets != null) {
            for (int i = 0; i < objets.length; i++) {
                if (objets[i] instanceof ClassMAPTable) {
                    lignes.add((ClassMAPTable) objets[i]);
                }
            }
        }
        return lignes;
    }

    private static LigneDetail[] sourcesLignes(String collection, int nombre) {
        LigneDetail[] sources = new LigneDetail[nombre];
        for (int i = 0; i < nombre; i++) {
            sources[i] = new LigneDetail(collection, i);
        }
        return sources;
    }

    private static ClassMAPTable[] construireAjouts(JsonArray ajoutees,
            RessourceDefinition enfant) throws Exception {
        ArrayList<ClassMAPTable> resultats = new ArrayList<ClassMAPTable>();
        ClassMAPTable modeleRef = ApjRegistre.instancier(enfant.classeModele);
        for (int i = 0; i < ajoutees.size(); i++) {
            LigneDetail source = new LigneDetail("lignesAjoutees", i);
            JsonElement element = ajoutees.get(i);
            if (element == null || !element.isJsonObject()) {
                throw ApiException.champInvalide(source.cle(),
                        "Chaque ligne ajoutée doit être un objet JSON.");
            }
            RequeteJson ligneBody = new RequeteJson(
                    element.getAsJsonObject(), enfant.champsEcriture, modeleRef,
                    source.prefixe());
            ligneBody.verifier();
            ClassMAPTable ligne = ApjRegistre.instancier(enfant.classeModele);
            ligneBody.appliquer(ligne);
            resultats.add(ligne);
        }
        return resultats.toArray(new ClassMAPTable[resultats.size()]);
    }

    private static ArrayList<String> lireIdsSupprimes(JsonArray supprimees,
            LinkedHashMap<String, LigneDetail> sources) throws ApiException {
        ArrayList<String> ids = new ArrayList<String>();
        for (int i = 0; i < supprimees.size(); i++) {
            LigneDetail source = new LigneDetail("lignesSupprimees", i);
            JsonElement element = supprimees.get(i);
            if (element == null || !element.isJsonPrimitive()
                    || !((JsonPrimitive) element).isString()) {
                throw ApiException.champInvalide(source.cle(),
                        "Chaque identifiant supprimé doit être une chaîne.");
            }
            String id = element.getAsString().trim();
            if (!id.matches(PATTERN_ID)) {
                throw ApiException.champInvalide(source.cle(), "Identifiant de ligne invalide.");
            }
            if (!ids.contains(id)) {
                ids.add(id);
                sources.put(id, source);
            }
        }
        return ids;
    }

    private static void lireModifications(JsonArray modifiees,
            RessourceDefinition enfant,
            LinkedHashMap<String, RequeteJson> modifications,
            LinkedHashMap<String, LigneDetail> sources) throws Exception {
        ChampEcriture[] specs =
                new ChampEcriture[enfant.champsEcriture.length + 1];
        specs[0] = new ChampEcriture("id", true, 128, false);
        for (int i = 0; i < enfant.champsEcriture.length; i++) {
            specs[i + 1] = enfant.champsEcriture[i];
        }
        ClassMAPTable modeleRef = ApjRegistre.instancier(enfant.classeModele);
        for (int i = 0; i < modifiees.size(); i++) {
            LigneDetail source = new LigneDetail("lignesModifiees", i);
            JsonElement element = modifiees.get(i);
            if (element == null || !element.isJsonObject()) {
                throw ApiException.champInvalide(source.cle(),
                        "Chaque ligne modifiée doit être un objet JSON.");
            }
            RequeteJson ligneBody = new RequeteJson(
                    element.getAsJsonObject(), specs, modeleRef, source.prefixe(), false);
            ligneBody.verifier();
            String id = ligneBody.valeurTexte("id");
            if (id == null || !id.matches(PATTERN_ID)) {
                throw ApiException.champInvalide(source.cleChamp("id"),
                        "Identifiant de ligne invalide.");
            }
            if (modifications.containsKey(id)) {
                throw ApiException.champInvalide(source.cle(),
                        "La ligne modifiée \"" + id + "\" est fournie plusieurs fois.");
            }
            modifications.put(id, ligneBody);
            sources.put(id, source);
        }
    }

    private static void verifierAppartenance(ArrayList<String> idsSupprimes,
            LinkedHashMap<String, RequeteJson> modifications,
            ArrayList<ClassMAPTable> existantes,
            LinkedHashMap<String, LigneDetail> sourcesSuppressions,
            LinkedHashMap<String, LigneDetail> sourcesModifications)
            throws ApiException {
        for (int i = 0; i < idsSupprimes.size(); i++) {
            String id = idsSupprimes.get(i);
            if (!contientLigne(existantes, id)) {
                LigneDetail source = sourcesSuppressions.get(id);
                String cle = source == null ? "lignesSupprimees" : source.cle();
                throw ApiException.champInvalide(cle,
                        "La ligne supprimée \"" + id
                                + "\" n'appartient pas à cet enregistrement.");
            }
        }
        Iterator<String> it = modifications.keySet().iterator();
        while (it.hasNext()) {
            String id = it.next();
            if (!contientLigne(existantes, id)) {
                LigneDetail source = sourcesModifications.get(id);
                String cle = source == null ? "lignesModifiees" : source.cle();
                throw ApiException.champInvalide(cle,
                        "La ligne modifiée \"" + id
                                + "\" n'appartient pas à cet enregistrement.");
            }
        }
    }

    private static boolean contientLigne(ArrayList<ClassMAPTable> existantes, String id) {
        for (int i = 0; i < existantes.size(); i++) {
            if (id.equals(existantes.get(i).getTuppleID())) {
                return true;
            }
        }
        return false;
    }

    private static LigneDetail trouverSourceLigne(ClassMAPTable ligne,
            LigneDetail[] sourcesAjouts, ClassMAPTable[] ajouts,
            ArrayList<ClassMAPTable> existantes,
            LinkedHashMap<String, LigneDetail> sourcesModifications,
            LinkedHashMap<String, LigneDetail> sourcesSuppressions) {
        if (ligne == null) {
            return null;
        }
        if (ajouts != null && sourcesAjouts != null) {
            for (int i = 0; i < ajouts.length; i++) {
                if (ajouts[i] == ligne) {
                    return sourcesAjouts[i];
                }
            }
        }
        String id = ligne.getTuppleID();
        if (id != null && sourcesSuppressions != null
                && sourcesSuppressions.containsKey(id)) {
            return sourcesSuppressions.get(id);
        }
        if (existantes != null) {
            for (int i = 0; i < existantes.size(); i++) {
                if (existantes.get(i) == ligne) {
                    return sourcesModifications == null
                            ? null : sourcesModifications.get(id);
                }
            }
        }
        if (id != null && sourcesModifications != null) {
            return sourcesModifications.get(id);
        }
        return null;
    }

    private static ApiException erreurLigneDetail(ErreurLigneDetail erreur,
            LigneDetail[] sourcesAjouts, ClassMAPTable[] ajouts,
            ArrayList<ClassMAPTable> existantes,
            LinkedHashMap<String, LigneDetail> sourcesModifications,
            LinkedHashMap<String, LigneDetail> sourcesSuppressions) {
        ClassMAPTable ligne = erreur.getLigne();
        LigneDetail source = trouverSourceLigne(ligne, sourcesAjouts, ajouts,
                existantes, sourcesModifications, sourcesSuppressions);
        Throwable cause = erreur.getCause() == null ? erreur : erreur.getCause();
        String champ = ApjRestService.champValidation(cause);
        String cle;
        if (source != null) {
            cle = champ == null || champ.trim().isEmpty()
                    ? source.cle() : source.cleChamp(champ.trim());
        } else if (champ != null && !champ.trim().isEmpty()) {
            cle = champ.trim();
        } else {
            cle = "global";
        }
        return ApiException.champInvalide(cle, messageErreurLigne(cause));
    }

    private static String messageErreurLigne(Throwable cause) {
        if (ApjRestService.estViolationIntegrite(cause)) {
            if (ApjRestService.estReferencee(cause)) {
                return "La ligne référence un objet inexistant ou est encore référencée.";
            }
            return "La ligne est en conflit avec une autre ligne existante.";
        }
        if (ApjRestService.estErreurBase(cause)) {
            return "La ligne n'a pas pu être enregistrée.";
        }
        return ApjRestService.messageValidation(cause);
    }

    private ApiException mapperErreur(Operation operation, Exception e) {
        if (e instanceof ErreurLigneDetail && e.getCause() instanceof Exception) {
            e = (Exception) e.getCause();
        }
        if (ApjRestService.estValidation(e)) {
            if (operation == Operation.SUPPRESSION) {
                return ApiException.conflit(ApjRestService.messageValidation(e));
            }
            return validation(e);
        }
        if (ApjRestService.estErreurMetier(e)) {
            if (operation == Operation.SUPPRESSION) {
                return ApiException.conflit(ApjRestService.messageValidation(e));
            }
            return validation(e);
        }
        if (ApjRestService.estViolationIntegrite(e) || ApjRestService.estReferencee(e)) {
            if (operation == Operation.SUPPRESSION) {
                return ApiException.conflit(
                        "La ressource est référencée et ne peut pas être supprimée.");
            }
            if (operation == Operation.CREATION) {
                return ApiException.conflit(
                        "Impossible de créer la ressource (conflit d'intégrité).");
            }
            return ApiException.conflit(
                    "Impossible de modifier la ressource (conflit d'intégrité).");
        }
        boolean erreurTechnique = ApjRestService.estErreurBase(e)
                || e instanceof SQLException || e instanceof RuntimeException;
        if (operation == Operation.SUPPRESSION) {
            if (erreurTechnique) {
                return ApiException.interne();
            }
            String message = messageUtile(e);
            if (message != null) {
                return ApiException.conflit(message);
            }
            return ApiException.conflit(
                    "La ressource est référencée et ne peut pas être supprimée.");
        }
        if (operation == Operation.LOOKUP || erreurTechnique) {
            return ApiException.interne();
        }
        String message = messageUtile(e);
        if (message == null) {
            message = "Valeur invalide.";
        }
        return ApiException.champInvalide("global", message);
    }

    private static String messageUtile(Throwable e) {
        String message = e == null ? null : e.getMessage();
        if (message == null || message.trim().isEmpty()) {
            return null;
        }
        return message;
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

    private void executerMetadata(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, Contexte contexte) throws Exception {
        contexte.operation = Operation.LECTURE;
        if (!"GET".equals(req.getMethod())) {
            resp.setHeader("Allow", "GET");
            throw ApiException.methodeNonAutorisee(req.getMethod());
        }
        JsonObject racine = new JsonObject();
        JsonObject resources = new JsonObject();
        List<RessourceDefinition> definitions = ApjRegistre.toutesRessources();
        for (int i = 0; i < definitions.size(); i++) {
            RessourceDefinition definition = definitions.get(i);
            resources.add(definition.nom, serialiserRessource(definition, utilisateur));
        }
        racine.add("resources", resources);
        JsonObject lookups = new JsonObject();
        List<LookupDefinition> lookupDefinitions = ApjRegistre.tousLookups();
        for (int i = 0; i < lookupDefinitions.size(); i++) {
            LookupDefinition lookup = lookupDefinitions.get(i);
            lookups.add(lookup.nom, serialiserLookup(lookup));
        }
        racine.add("lookups", lookups);
        ecrireJson(resp, HttpServletResponse.SC_OK, racine);
    }

    private static JsonObject serialiserRessource(RessourceDefinition resource,
            UserEJBBean utilisateur) throws Exception {
        JsonObject json = new JsonObject();
        json.addProperty("name", resource.nom);
        json.addProperty("endpoint", "/apj/" + resource.nom);
        json.addProperty("exposed", resource.exposee);

        ClassMAPTable modele = ApjRegistre.instancier(resource.classeModele);
        JsonObject capabilities = new JsonObject();
        capabilities.addProperty("list", resource.exposee);
        capabilities.addProperty("read", resource.exposee);
        capabilities.addProperty("create",
                resource.exposee && !resource.lectureSeule
                        && utilisateur.estAutorise("insert", modele));
        capabilities.addProperty("update",
                resource.exposee && !resource.lectureSeule
                        && utilisateur.estAutorise("update", modele));
        capabilities.addProperty("delete",
                resource.exposee && !resource.lectureSeule
                        && utilisateur.estAutorise("delete", modele));
        json.add("capabilities", capabilities);

        JsonArray fields = new JsonArray();
        for (int i = 0; i < resource.champs.length; i++) {
            ChampDefinition champ = resource.champs[i];
            JsonObject champJson = new JsonObject();
            champJson.addProperty("name", champ.nom);
            champJson.addProperty("type", champ.type);
            champJson.addProperty("readable", champ.lisible);
            champJson.addProperty("writable", champ.ecrivable);
            champJson.addProperty("required", champ.obligatoire);
            champJson.addProperty("creationOnly", champ.creationSeule);
            champJson.addProperty("maxLength", champ.longueurMax);
            champJson.addProperty("sortable", champ.tri);
            champJson.addProperty("filter", filtreJson(champ.filtre));
            champJson.addProperty("virtual", champ.virtuel);
            champJson.addProperty("lookup", champ.lookup);
            if (champ.choix == null) {
                champJson.add("choices", JsonNull.INSTANCE);
            } else {
                JsonArray choix = new JsonArray();
                for (int j = 0; j < champ.choix.length; j++) {
                    choix.add(new JsonPrimitive(champ.choix[j]));
                }
                champJson.add("choices", choix);
            }
            fields.add(champJson);
        }
        json.add("fields", fields);

        JsonArray actions = new JsonArray();
        for (ActionRessource action : resource.actions.values()) {
            if (!action.publiee) {
                continue;
            }
            boolean autorise = false;
            if (resource.exposee) {
                if (action.type == TypeAction.VALIDER) {
                    autorise = utilisateur.estAutorise("validate", modele);
                } else if (action.type == TypeAction.ANNULER) {
                    autorise = utilisateur.estAutorise("update", modele);
                }
            }
            if (autorise) {
                JsonObject actionJson = new JsonObject();
                actionJson.addProperty("name", action.nom);
                actionJson.addProperty("type", action.type.name().toLowerCase(Locale.ROOT));
                actions.add(actionJson);
            }
        }
        json.add("actions", actions);

        if (resource.detailEnfant == null) {
            json.add("masterDetail", JsonNull.INSTANCE);
        } else {
            JsonObject masterDetail = new JsonObject();
            masterDetail.addProperty("detailResource", resource.detailEnfant);
            masterDetail.addProperty("parentLinkField", resource.liaisonDetail);
            json.add("masterDetail", masterDetail);
        }

        JsonArray relations = new JsonArray();
        for (int i = 0; i < resource.relations.length; i++) {
            RelationLiee relation = resource.relations[i];
            JsonObject relationJson = new JsonObject();
            relationJson.addProperty("name", relation.nom);
            JsonArray relationFields = new JsonArray();
            for (int j = 0; j < relation.champsLecture.length; j++) {
                relationFields.add(new JsonPrimitive(relation.champsLecture[j]));
            }
            relationJson.add("fields", relationFields);
            relationJson.addProperty("linkField", relation.champLiaison);
            relations.add(relationJson);
        }
        json.add("relations", relations);
        return json;
    }

    private static JsonObject serialiserLookup(LookupDefinition lookup) {
        JsonObject json = new JsonObject();
        json.addProperty("name", lookup.nom);
        json.addProperty("valueField", lookup.champValeur);
        String labelField = lookup.champsLibelle != null && lookup.champsLibelle.length > 0
                ? lookup.champsLibelle[0] : null;
        json.addProperty("labelField", labelField);
        JsonArray searchFields = new JsonArray();
        if (lookup.champRecherche != null) {
            searchFields.add(new JsonPrimitive(lookup.champRecherche));
        }
        json.add("searchFields", searchFields);
        return json;
    }

    private static String filtreJson(TypeFiltre filtre) {
        if (filtre == null) {
            return "none";
        }
        switch (filtre) {
            case TEXTE:
                return "text";
            case SELECT:
                return "select";
            case NOMBRE:
                return "number";
            case DATE:
                return "date";
            case BOOLEEN:
                return "booleen";
            default:
                return "none";
        }
    }

    private void executerDashboard(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, Contexte contexte) throws Exception {
        contexte.operation = Operation.LECTURE;
        if (!"GET".equals(req.getMethod())) {
            resp.setHeader("Allow", "GET");
            throw ApiException.methodeNonAutorisee(req.getMethod());
        }
        ParametresDashboard parametres = lireParametresDashboard(req);
        ApjRestService service = new ApjRestService(utilisateur);
        Connection connection = null;
        JsonObject body;
        try {
            connection = service.ouvrir();
            DashboardLib dashboard = new DashboardLib()
                    .charger(connection, parametres.du, parametres.au, parametres.ordre);
            body = serialiserDashboard(dashboard);
            service.validerTransaction(connection);
        } catch (Exception e) {
            service.annulerTransaction(connection);
            throw e;
        } finally {
            service.fermer(connection);
        }
        ecrireJson(resp, HttpServletResponse.SC_OK, body);
    }

    private static ParametresDashboard lireParametresDashboard(HttpServletRequest req)
            throws ApiException {
        Map<String, List<String>> errors = new LinkedHashMap<String, List<String>>();
        String duBrut = null;
        String auBrut = null;
        String ordreBrut = null;
        boolean duRecu = false;
        boolean auRecu = false;
        boolean ordreRecu = false;

        Iterator<Map.Entry<String, String[]>> it =
                req.getParameterMap().entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, String[]> parametre = it.next();
            String nom = parametre.getKey();
            String[] valeurs = parametre.getValue();
            if (!"du".equals(nom) && !"au".equals(nom) && !"ordre".equals(nom)) {
                ajouterErreurDashboard(errors, nom,
                        "Le paramètre \"" + nom + "\" n'est pas autorisé.");
                continue;
            }
            if (valeurs == null || valeurs.length != 1) {
                ajouterErreurDashboard(errors, nom,
                        "Le paramètre \"" + nom + "\" doit être fourni une seule fois.");
                continue;
            }
            if ("du".equals(nom)) {
                duRecu = true;
                duBrut = valeurs[0];
            } else if ("au".equals(nom)) {
                auRecu = true;
                auBrut = valeurs[0];
            } else {
                ordreRecu = true;
                ordreBrut = valeurs[0];
            }
        }

        LocalDate du = null;
        LocalDate au = null;
        if (!duRecu) {
            ajouterErreurDashboard(errors, "du",
                    "Le paramètre du est obligatoire.");
        } else if (!errors.containsKey("du")) {
            du = lireDateDashboard("du", duBrut, errors);
        }
        if (!auRecu) {
            ajouterErreurDashboard(errors, "au",
                    "Le paramètre au est obligatoire.");
        } else if (!errors.containsKey("au")) {
            au = lireDateDashboard("au", auBrut, errors);
        }
        if (du != null && au != null && du.isAfter(au)) {
            ajouterErreurDashboard(errors, "au",
                    "Le paramètre au doit être supérieur ou égal à du.");
        }

        String ordre = "DESC";
        if (ordreRecu && !errors.containsKey("ordre")) {
            String valeur = ordreBrut == null ? "" : ordreBrut.trim()
                    .toUpperCase(Locale.ROOT);
            if ("ASC".equals(valeur) || "DESC".equals(valeur)) {
                ordre = valeur;
            } else {
                ajouterErreurDashboard(errors, "ordre",
                        "Le paramètre ordre doit valoir ASC ou DESC.");
            }
        }

        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
        return new ParametresDashboard(Date.valueOf(du), Date.valueOf(au), ordre);
    }

    private static LocalDate lireDateDashboard(String champ, String valeur,
            Map<String, List<String>> errors) {
        String texte = valeur == null ? "" : valeur.trim();
        if (texte.isEmpty()) {
            ajouterErreurDashboard(errors, champ,
                    "Le paramètre " + champ + " doit être une date ISO aaaa-mm-jj.");
            return null;
        }
        try {
            return LocalDate.parse(texte);
        } catch (DateTimeParseException e) {
            ajouterErreurDashboard(errors, champ,
                    "Le paramètre " + champ + " doit être une date ISO aaaa-mm-jj.");
            return null;
        }
    }

    private static void ajouterErreurDashboard(Map<String, List<String>> errors,
            String champ, String message) {
        String cle = champ == null || champ.trim().isEmpty() ? "global" : champ;
        List<String> messages = errors.get(cle);
        if (messages == null) {
            messages = new ArrayList<String>();
            errors.put(cle, messages);
        }
        messages.add(message);
    }

    private static JsonObject serialiserDashboard(DashboardLib dashboard) {
        JsonObject json = new JsonObject();
        json.addProperty("libelle", dashboard.getLibelle());
        json.addProperty("du", dateIso(dashboard.getDu()));
        json.addProperty("au", dateIso(dashboard.getAu()));
        json.addProperty("totalActes", dashboard.getTotalActes());
        json.addProperty("totalMontant", dashboard.getTotalMontant());
        json.addProperty("montantMoyen", dashboard.getMontantMoyen());
        json.addProperty("nbVentes", dashboard.getNbVentes());
        json.addProperty("totalVentes", dashboard.getTotalVentes());
        json.addProperty("nbAchats", dashboard.getNbAchats());
        json.addProperty("totalAchats", dashboard.getTotalAchats());
        json.addProperty("nbLignesStock", dashboard.getNbStocks());
        json.addProperty("valeurStock", dashboard.getValeurStock());

        JsonArray parJour = new JsonArray();
        for (DashboardLib ligne : dashboard.getParJour()) {
            JsonObject item = new JsonObject();
            item.addProperty("jour", dateIso(ligne.getJour()));
            item.addProperty("nb", ligne.getNb());
            item.addProperty("montant", ligne.getMontant());
            parJour.add(item);
        }
        json.add("parJour", parJour);

        JsonArray parType = new JsonArray();
        for (DashboardLib ligne : dashboard.getParType()) {
            JsonObject item = new JsonObject();
            item.addProperty("idtypeacte", ligne.getIdtypeacte());
            item.addProperty("libelle", ligne.getLibelle());
            item.addProperty("nb", ligne.getNb());
            item.addProperty("montant", ligne.getMontant());
            parType.add(item);
        }
        json.add("parType", parType);

        JsonArray parCommune = new JsonArray();
        for (DashboardLib ligne : dashboard.getParCommune()) {
            JsonObject item = new JsonObject();
            item.addProperty("idcommune", ligne.getIdcommune());
            item.addProperty("communelib", ligne.getCommunelib());
            item.addProperty("libelle", ligne.getLibelle());
            item.addProperty("nb", ligne.getNb());
            item.addProperty("montant", ligne.getMontant());
            parCommune.add(item);
        }
        json.add("parCommune", parCommune);
        return json;
    }

    private static String dateIso(Date date) {
        return date == null ? null : date.toLocalDate().toString();
    }

    private static final class ParametresDashboard {
        final Date du;
        final Date au;
        final String ordre;

        ParametresDashboard(Date du, Date au, String ordre) {
            this.du = du;
            this.au = au;
            this.ordre = ordre;
        }
    }

    private static int lirePage(String brut) throws ApiException {
        if (brut == null) {
            return 1;
        }
        try {
            int valeur = Integer.parseInt(brut.trim());
            if (valeur >= 1) {
                return valeur;
            }
        } catch (NumberFormatException ignored) {
            // Message commun ci-dessous.
        }
        throw ApiException.requeteInvalide(
                "Le paramètre page doit être un entier supérieur ou égal à 1.");
    }

    private static int lirePageSize(String brut) throws ApiException {
        if (brut == null) {
            return 25;
        }
        try {
            int valeur = Integer.parseInt(brut.trim());
            for (int i = 0; i < TAILLES_PAGE.length; i++) {
                if (TAILLES_PAGE[i] == valeur) {
                    return valeur;
                }
            }
        } catch (NumberFormatException ignored) {
            // Message commun ci-dessous.
        }
        throw ApiException.requeteInvalide(
                "Le paramètre pageSize doit valoir 25, 50, 100 ou 200.");
    }

    private static ApiException introuvable(String id) {
        return ApiException.introuvable("La ressource \"" + id + "\" est introuvable.");
    }

    private static ApiException validation(Throwable e) {
        String champ = ApjRestService.champValidation(e);
        if (champ == null || champ.trim().isEmpty()) {
            champ = "global";
        }
        List<String> messages = new ArrayList<String>();
        messages.add(ApjRestService.messageValidation(e));
        Map<String, List<String>> errors = new LinkedHashMap<String, List<String>>();
        errors.put(champ, messages);
        return ApiException.validation(errors);
    }

    private static String encodeSegment(String valeur) {
        try {
            return URLEncoder.encode(valeur, "UTF-8").replace("+", "%20");
        } catch (Exception e) {
            return valeur;
        }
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
