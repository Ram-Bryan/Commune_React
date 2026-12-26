package commune.api;

import bean.ClassEtat;
import bean.ClassFille;
import bean.ClassMAPTable;
import bean.ClassMere;
import bean.ValidationException;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonPrimitive;
import constante.ConstanteEtat;
import user.AuthException;
import user.UserEJBBean;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.Reader;
import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.sql.Connection;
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
    private static final String PATTERN_ID = "[A-Za-z0-9-]{1,128}";
    private static final int LONGUEUR_MAX_RECHERCHE = 100;
    private static final int LIMITE_DEFAUT = 20;
    private static final int LIMITE_MAX = 100;

    private enum Operation {
        LECTURE,
        CREATION,
        MODIFICATION,
        SUPPRESSION,
        ACTION,
        LOOKUP
    }

    private static final class Contexte {
        private Operation operation = Operation.LECTURE;
    }

    private static final class Route {
        final String resource;
        final String id;
        final String action;
        final boolean lookup;
        final String lookupName;

        Route(String resource, String id, String action, boolean lookup, String lookupName) {
            this.resource = resource;
            this.id = id;
            this.action = action;
            this.lookup = lookup;
            this.lookupName = lookupName;
        }

        static Route lookup(String nom) {
            return new Route(null, null, null, true, nom);
        }
    }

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
        ApjRegistre.RessourceDefinition resource = ApjRegistre.trouverRessource(route.resource);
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
        ApjRegistre.RessourceDefinition resource = ApjRegistre.trouverRessource(route.resource);
        if (route.action != null) {
            verifierAction(resource, route, req.getMethod());
            if ("save-with-details".equals(route.action)) {
                contexte.operation = route.id == null ? Operation.CREATION : Operation.MODIFICATION;
                sauverAvecDetails(req, resp, utilisateur, resource, route.id, contexte);
                return;
            }
            contexte.operation = Operation.ACTION;
            executerAction(req, resp, utilisateur, resource, route.id,
                    resource.actions.get(route.action), contexte);
            return;
        }
        if (route.id != null) {
            throw ApiException.methodeNonAutorisee(req.getMethod());
        }
        creer(req, resp, utilisateur, resource, contexte);
    }

    private void executerPut(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, Route route, Contexte contexte) throws Exception {
        ApjRegistre.RessourceDefinition resource = ApjRegistre.trouverRessource(route.resource);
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
        ApjRegistre.RessourceDefinition resource = ApjRegistre.trouverRessource(route.resource);
        if (route.action != null) {
            verifierAction(resource, route, req.getMethod());
            return;
        }
        if (route.id == null) {
            throw ApiException.methodeNonAutorisee(req.getMethod());
        }
        supprimer(resp, utilisateur, resource, route.id, contexte);
    }

    private void verifierAction(ApjRegistre.RessourceDefinition resource, Route route,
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
        ApjRegistre.ActionRessource action = resource.actions.get(route.action);
        if (action == null) {
            throw ApiException.introuvable("Action APJ inconnue.");
        }
        if (route.id == null) {
            throw ApiException.introuvable("Route APJ inconnue.");
        }
        if (!"POST".equals(methode)) {
            throw ApiException.methodeNonAutorisee(methode);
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
            ApjRegistre.LookupDefinition definition = ApjRegistre.trouverLookup(route.lookupName);
            String terme = lireTerme(req);
            int limite = lireLimite(req);
            ApjRestService service = new ApjRestService(utilisateur);
            Connection connection = null;
            JsonObject resultat;
            try {
                connection = service.ouvrir();
                ClassMAPTable filtre = ApjRegistre.instancier(definition.classeModele);
                filtre.setValChamp(definition.champRecherche, terme);
                String tri = " ORDER BY " + definition.champRecherche + " ASC, "
                        + definition.champValeur + " ASC";
                ApjRestService.PageResult page = service.rechercher(
                        filtre, 1, limite, tri, connection);
                resultat = convertirLookup(page, definition);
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

    private static JsonObject convertirLookup(ApjRestService.PageResult page,
            ApjRegistre.LookupDefinition definition) throws Exception {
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
            items.add(item);
        }
        JsonObject json = new JsonObject();
        json.add("items", items);
        return json;
    }

    private static String construireLibelle(ClassMAPTable modele,
            ApjRegistre.LookupDefinition definition) throws Exception {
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
            UserEJBBean utilisateur, ApjRegistre.RessourceDefinition resource,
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
            ApjRegistre.FiltreDefinition definition = resource.filtres.get(champ);
            if (definition.type == ApjRegistre.TypeFiltre.TEXTE) {
                filtre.setValChamp(champ, valeur);
            } else if (definition.type == ApjRegistre.TypeFiltre.SELECT) {
                filtre.addAttributRecherchePrecis(champ);
                filtre.setValChamp(champ, valeur);
            } else if (definition.type == ApjRegistre.TypeFiltre.DATE) {
                apresWhere.append(" AND TRUNC(").append(champ)
                        .append(") = TO_DATE('").append(String.valueOf(valeur))
                        .append("','YYYY-MM-DD')");
            } else if (definition.type == ApjRegistre.TypeFiltre.NOMBRE) {
                apresWhere.append(" AND ").append(champ).append(" = ")
                        .append(formaterNombreSql(valeur));
            } else if (definition.type == ApjRegistre.TypeFiltre.BOOLEEN) {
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
            ApjRestService.PageResult resultat = service.rechercher(
                    filtre, page, pageSize, apresWhere.toString(), connection);
            JsonArray rows = new JsonArray();
            List<ClassMAPTable> lignes = resultat.getRows();
            for (int i = 0; i < lignes.size(); i++) {
                rows.add(RequeteJson.versJson(lignes.get(i), resource.champsLecture));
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
            ApjRegistre.RessourceDefinition resource) throws ApiException {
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
            ApjRegistre.RessourceDefinition resource) throws ApiException {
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
            ApjRegistre.RessourceDefinition resource, ClassMAPTable modele)
            throws Exception {
        LinkedHashMap<String, Object> valeurs = new LinkedHashMap<String, Object>();
        Iterator<Map.Entry<String, ApjRegistre.FiltreDefinition>> it =
                resource.filtres.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, ApjRegistre.FiltreDefinition> entree = it.next();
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
            ApjRegistre.TypeFiltre type, String valeur) throws Exception {
        Field field = modele.getFieldByName(champ);
        if (field == null) {
            throw new IllegalStateException(
                    "Le champ de filtre " + champ + " est introuvable dans "
                            + modele.getClass().getName() + ".");
        }
        Class<?> javaType = field.getType();
        if (type == ApjRegistre.TypeFiltre.TEXTE
                || type == ApjRegistre.TypeFiltre.SELECT) {
            if (javaType != String.class) {
                throw new IllegalStateException(
                        "Le filtre " + champ + " doit être déclaré sur un champ texte.");
            }
            return valeur;
        }
        if (type == ApjRegistre.TypeFiltre.NOMBRE) {
            return parserNombre(champ, javaType, valeur);
        }
        if (type == ApjRegistre.TypeFiltre.DATE) {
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
        if (type == ApjRegistre.TypeFiltre.BOOLEEN) {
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
            ApjRegistre.RessourceDefinition resource, String id, Contexte contexte)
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
            UserEJBBean utilisateur, ApjRegistre.RessourceDefinition resource,
            Contexte contexte) throws Exception {
        contexte.operation = Operation.CREATION;
        JsonObject payload = lireCorps(req);
        ClassMAPTable modele = ApjRegistre.instancier(resource.classeModele);
        RequeteJson body = new RequeteJson(payload, resource.champsEcriture, modele);
        body.verifier();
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
            nouvelId = ((ClassMAPTable) cree).getTuppleID();
            ClassMAPTable lecture = service.obtenir(
                    ApjRegistre.instancier(resource.classeLecture), nouvelId, connection);
            if (lecture == null) {
                throw new IllegalStateException("Objet APJ créé introuvable après relecture.");
            }
            body.appliquerChampsNuls(lecture);
            json = RequeteJson.versJson(lecture, resource.champsLecture);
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
            UserEJBBean utilisateur, ApjRegistre.RessourceDefinition resource,
            String id, Contexte contexte) throws Exception {
        contexte.operation = Operation.MODIFICATION;
        JsonObject payload = lireCorps(req);
        ClassMAPTable modeleReference = ApjRegistre.instancier(resource.classeModele);
        RequeteJson body = new RequeteJson(payload, resource.champsEcriture, modeleReference);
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
            body.appliquer(existant);
            service.modifier(existant, connection);
            ClassMAPTable lecture = service.obtenir(
                    ApjRegistre.instancier(resource.classeLecture), id, connection);
            if (lecture == null) {
                throw new IllegalStateException("Objet APJ modifié introuvable après relecture.");
            }
            body.appliquerChampsNuls(lecture);
            json = RequeteJson.versJson(lecture, resource.champsLecture);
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
            ApjRegistre.RessourceDefinition resource, String id, Contexte contexte)
            throws Exception {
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

    private void executerAction(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, ApjRegistre.RessourceDefinition resource,
            String id, ApjRegistre.ActionRessource action, Contexte contexte)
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
            if (action.type == ApjRegistre.TypeAction.VALIDER) {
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
            } else if (action.type == ApjRegistre.TypeAction.ANNULER) {
                utilisateur.verifierAutorisation("update", existant);
                if (!(existant instanceof ClassEtat)
                        || ((ClassEtat) existant).getEtat() >= ConstanteEtat.getEtatValider()) {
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

    private void sauverAvecDetails(HttpServletRequest req, HttpServletResponse resp,
            UserEJBBean utilisateur, ApjRegistre.RessourceDefinition resource,
            String id, Contexte contexte) throws Exception {
        JsonObject payload = lireCorps(req);
        validerPayloadDetails(payload);
        JsonObject parentJson = objetObligatoire(payload, "parent");
        JsonArray ajoutees = tableau(payload, "lignesAjoutees");
        JsonArray modifiees = tableau(payload, "lignesModifiees");
        JsonArray supprimees = tableau(payload, "lignesSupprimees");
        ApjRegistre.RessourceDefinition enfant =
                ApjRegistre.trouverInterne(resource.detailEnfant);
        String liaison = liaisonMasterDetail(resource, enfant);
        ClassMAPTable modeleParentRef = ApjRegistre.instancier(resource.classeModele);
        RequeteJson parentBody = new RequeteJson(
                parentJson, resource.champsEcriture, modeleParentRef);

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
                Object cree = service.creerAvecFilles(parent, liaison, filles, connection);
                if (!(cree instanceof ClassMAPTable)) {
                    throw new IllegalStateException(
                            "La création maître-détail APJ n'a pas retourné d'objet.");
                }
                idResultat = ((ClassMAPTable) cree).getTuppleID();
                response = chargerDetail(service, connection, resource, idResultat, parentBody);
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
                ArrayList<String> idsSupprimes = lireIdsSupprimes(supprimees);
                LinkedHashMap<String, RequeteJson> modifications =
                        lireModifications(modifiees, enfant);
                verifierAppartenance(idsSupprimes, modifications, existantes);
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
                for (int i = 0; i < ajouts.length; i++) {
                    filles.add(ajouts[i]);
                }
                ClassMAPTable[] tableauFilles =
                        filles.toArray(new ClassMAPTable[filles.size()]);
                service.modifierAvecFilles(existant, liaison, tableauFilles, connection);
                response = chargerDetail(service, connection, resource, idResultat, parentBody);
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

    private static String liaisonMasterDetail(ApjRegistre.RessourceDefinition parent,
            ApjRegistre.RessourceDefinition enfant) throws Exception {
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
            ApjRegistre.RessourceDefinition resource, String id, RequeteJson overlay)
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
        if (resource.detailEnfant != null) {
            JsonArray details = lireDetails(service, connection, resource, id);
            JsonObject body = new JsonObject();
            body.add("parent", parentJson);
            body.add("details", details);
            return body;
        }
        for (int i = 0; i < resource.relations.length; i++) {
            ApjRegistre.RelationLiee relation = resource.relations[i];
            parentJson.add(relation.nom, lireRelation(service, connection, relation, id));
        }
        return parentJson;
    }

    private static JsonArray lireDetails(ApjRestService service, Connection connection,
            ApjRegistre.RessourceDefinition parent, String idParent) throws Exception {
        ApjRegistre.RessourceDefinition enfant =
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
                    details.add(RequeteJson.versJson(
                            (ClassMAPTable) objets[i], enfant.champsLecture));
                }
            }
        }
        return details;
    }

    private static JsonArray lireRelation(ApjRestService service, Connection connection,
            ApjRegistre.RelationLiee relation, String idParent) throws Exception {
        ClassMAPTable filtre = ApjRegistre.instancier(relation.classeModele);
        filtre.addAttributRecherchePrecis(relation.champLiaison);
        filtre.setValChamp(relation.champLiaison, idParent);
        Object[] objets = service.rechercherTout(filtre, relation.apresWhere, connection);
        JsonArray resultat = new JsonArray();
        if (objets != null) {
            for (int i = 0; i < objets.length; i++) {
                if (objets[i] instanceof ClassMAPTable) {
                    resultat.add(RequeteJson.versJson(
                            (ClassMAPTable) objets[i], relation.champsLecture));
                }
            }
        }
        return resultat;
    }

    private static ArrayList<ClassMAPTable> lireLignesEnfant(ApjRestService service,
            Connection connection, ApjRegistre.RessourceDefinition enfant,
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

    private static ClassMAPTable[] construireAjouts(JsonArray ajoutees,
            ApjRegistre.RessourceDefinition enfant) throws Exception {
        ArrayList<ClassMAPTable> resultats = new ArrayList<ClassMAPTable>();
        ClassMAPTable modeleRef = ApjRegistre.instancier(enfant.classeModele);
        for (int i = 0; i < ajoutees.size(); i++) {
            JsonElement element = ajoutees.get(i);
            if (element == null || !element.isJsonObject()) {
                throw ApiException.requeteInvalide(
                        "Chaque ligne ajoutée doit être un objet JSON.");
            }
            RequeteJson ligneBody = new RequeteJson(
                    element.getAsJsonObject(), enfant.champsEcriture, modeleRef);
            ligneBody.verifier();
            ClassMAPTable ligne = ApjRegistre.instancier(enfant.classeModele);
            ligneBody.appliquer(ligne);
            resultats.add(ligne);
        }
        return resultats.toArray(new ClassMAPTable[resultats.size()]);
    }

    private static ArrayList<String> lireIdsSupprimes(JsonArray supprimees)
            throws ApiException {
        ArrayList<String> ids = new ArrayList<String>();
        for (int i = 0; i < supprimees.size(); i++) {
            JsonElement element = supprimees.get(i);
            if (element == null || !element.isJsonPrimitive()
                    || !((JsonPrimitive) element).isString()) {
                throw ApiException.requeteInvalide(
                        "Chaque identifiant supprimé doit être une chaîne.");
            }
            String id = element.getAsString().trim();
            if (!id.matches(PATTERN_ID)) {
                throw ApiException.requeteInvalide("Identifiant de ligne invalide.");
            }
            if (!ids.contains(id)) {
                ids.add(id);
            }
        }
        return ids;
    }

    private static LinkedHashMap<String, RequeteJson> lireModifications(JsonArray modifiees,
            ApjRegistre.RessourceDefinition enfant) throws Exception {
        ApjRegistre.ChampEcriture[] specs =
                new ApjRegistre.ChampEcriture[enfant.champsEcriture.length + 1];
        specs[0] = new ApjRegistre.ChampEcriture("id", true, 128);
        for (int i = 0; i < enfant.champsEcriture.length; i++) {
            specs[i + 1] = enfant.champsEcriture[i];
        }
        ClassMAPTable modeleRef = ApjRegistre.instancier(enfant.classeModele);
        LinkedHashMap<String, RequeteJson> modifications =
                new LinkedHashMap<String, RequeteJson>();
        for (int i = 0; i < modifiees.size(); i++) {
            JsonElement element = modifiees.get(i);
            if (element == null || !element.isJsonObject()) {
                throw ApiException.requeteInvalide(
                        "Chaque ligne modifiée doit être un objet JSON.");
            }
            RequeteJson ligneBody = new RequeteJson(
                    element.getAsJsonObject(), specs, modeleRef);
            ligneBody.verifier();
            String id = ligneBody.valeurTexte("id");
            if (id == null || !id.matches(PATTERN_ID)) {
                throw ApiException.requeteInvalide("Identifiant de ligne invalide.");
            }
            if (modifications.containsKey(id)) {
                throw ApiException.requeteInvalide(
                        "La ligne modifiée \"" + id + "\" est fournie plusieurs fois.");
            }
            modifications.put(id, ligneBody);
        }
        return modifications;
    }

    private static void verifierAppartenance(ArrayList<String> idsSupprimes,
            LinkedHashMap<String, RequeteJson> modifications,
            ArrayList<ClassMAPTable> existantes) throws ApiException {
        for (int i = 0; i < idsSupprimes.size(); i++) {
            String id = idsSupprimes.get(i);
            if (!contientLigne(existantes, id)) {
                throw ApiException.requeteInvalide(
                        "La ligne supprimée \"" + id
                                + "\" n'appartient pas à cet enregistrement.");
            }
        }
        Iterator<String> it = modifications.keySet().iterator();
        while (it.hasNext()) {
            String id = it.next();
            if (!contientLigne(existantes, id)) {
                throw ApiException.requeteInvalide(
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

    private ApiException mapperErreur(Operation operation, Exception e) {
        if (ApjRestService.estValidation(e)) {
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
        String minuscule = message.toLowerCase(Locale.ROOT);
        if (minuscule.contains("longitude")) {
            return ApiException.champInvalide("longitude", message);
        }
        if (minuscule.contains("latitude")) {
            return ApiException.champInvalide("latitude", message);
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
