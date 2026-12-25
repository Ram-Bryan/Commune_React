package commune.api;

import bean.ClassMAPTable;
import com.google.gson.JsonObject;
import commune.Fokontany;
import commune.FokontanyLib;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/** CRUD REST minimal du fokontany, exposé pour le formulaire APJ de référence. */
public class FokontanyServlet extends AbstractCrudServlet<Fokontany> {

    private static final long serialVersionUID = 1L;
    private static final int LONGUEUR_MAX = 255;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) {
        if (cheminValide(req, resp)) {
            super.doGet(req, resp);
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) {
        if (cheminValide(req, resp)) {
            super.doPost(req, resp);
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) {
        if (cheminValide(req, resp)) {
            super.doPut(req, resp);
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) {
        if (cheminValide(req, resp)) {
            super.doDelete(req, resp);
        }
    }

    @Override
    protected Fokontany nouveauModele() throws Exception {
        return new Fokontany();
    }

    @Override
    protected Fokontany nouveauFiltreLecture() throws Exception {
        return new FokontanyLib();
    }

    @Override
    protected Fokontany construireFiltre(HttpServletRequest req) throws Exception {
        FokontanyLib filtre = new FokontanyLib();
        String nom = lireFiltreTexte(req, "nom", LONGUEUR_MAX);
        if (nom != null && !nom.isEmpty()) {
            verifierRecherche(nom);
            filtre.setNom(nom.replace("'", "''"));
        }
        return filtre;
    }

    @Override
    protected String[] champsEcriture(boolean creation) {
        return new String[] { "idcommune", "nom" };
    }

    @Override
    protected void appliquerEcriture(Fokontany cible, RequeteJson body, boolean creation)
            throws Exception {
        String idcommune = body.chaineObligatoire("idcommune");
        String nom = body.chaineObligatoire("nom");
        body.verifier();
        if (idcommune.length() > LONGUEUR_MAX) {
            throw ApiException.champInvalide(
                    "idcommune", "L'identifiant de commune est trop long.");
        }
        if (nom.length() > LONGUEUR_MAX) {
            throw ApiException.champInvalide(
                    "nom", "Le nom du fokontany ne doit pas dépasser 255 caractères.");
        }
        cible.setIdcommune(idcommune.trim());
        cible.setNom(nom.trim());
    }

    @Override
    protected JsonObject versJson(Fokontany fokontany) {
        JsonObject json = new JsonObject();
        json.addProperty("id", fokontany.getId());
        json.addProperty("idcommune", fokontany.getIdcommune());
        json.addProperty("nom", fokontany.getNom());
        if (fokontany instanceof FokontanyLib) {
            FokontanyLib detail = (FokontanyLib) fokontany;
            json.addProperty("communelib", detail.getCommunelib());
            json.addProperty("nombrelogements", detail.getNombrelogements());
        }
        return json;
    }

    private static void verifierRecherche(String terme) throws ApiException {
        if (terme.indexOf('%') >= 0 || terme.indexOf('_') >= 0
                || terme.indexOf('*') >= 0 || terme.indexOf(',') >= 0) {
            throw ApiException.requeteInvalide(
                    "Le terme de recherche contient un caractère réservé.");
        }
    }

    private static boolean cheminValide(HttpServletRequest req, HttpServletResponse resp) {
        String path = req.getPathInfo();
        if (path == null || path.isEmpty() || "/".equals(path)) {
            return true;
        }
        String id = path.startsWith("/") ? path.substring(1) : "";
        if (id.matches("[A-Za-z0-9-]{1,128}")) {
            return true;
        }
        AbstractCrudServlet.ecrireProbleme(
                resp, ApiException.requeteInvalide("Identifiant de fokontany invalide."));
        return false;
    }
}
