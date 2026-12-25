package commune.api;

import bean.ClassMAPTable;
import bean.ResultatEtSomme;
import commune.Commune;
import commune.Fokontany;
import commune.PersonneLib;
import commune.TypeActe;
import commune.LogementLib;
import commune.Logement;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import user.AuthException;
import user.UserEJBBean;

import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/** Recherche bornée sur les ressources et champs explicitement déclarés ici. */
public class LookupServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;
    private static final int LIMITE_DEFAUT = 20;
    private static final int LIMITE_MAX = 100;
    private static final int LONGUEUR_MAX_RECHERCHE = 100;
    private static final Map<String, LookupDefinition> RESSOURCES = creerRessources();

    private interface LookupDefinition {
        ClassMAPTable construireFiltre(String terme) throws Exception;

        String valeur(ClassMAPTable resultat);

        String libelle(ClassMAPTable resultat);

        String colonneLibelle();

        String colonneValeur();
    }

    private static Map<String, LookupDefinition> creerRessources() {
        Map<String, LookupDefinition> ressources = new LinkedHashMap<String, LookupDefinition>();
        ressources.put("communes", new LookupDefinition() {
            @Override
            public ClassMAPTable construireFiltre(String terme) throws Exception {
                Commune filtre = new Commune();
                filtre.setNom(echapperValeurRecherche(terme));
                return filtre;
            }

            @Override
            public String valeur(ClassMAPTable resultat) {
                return ((Commune) resultat).getId();
            }

            @Override
            public String libelle(ClassMAPTable resultat) {
                return ((Commune) resultat).getNom();
            }

            @Override
            public String colonneLibelle() {
                return "nom";
            }

            @Override
            public String colonneValeur() {
                return "id";
            }
        });
        ressources.put("fokontany", new LookupDefinition() {
            @Override
            public ClassMAPTable construireFiltre(String terme) throws Exception {
                Fokontany filtre = new Fokontany();
                filtre.setNom(echapperValeurRecherche(terme));
                return filtre;
            }

            @Override
            public String valeur(ClassMAPTable resultat) {
                return ((Fokontany) resultat).getId();
            }

            @Override
            public String libelle(ClassMAPTable resultat) {
                return ((Fokontany) resultat).getNom();
            }

            @Override
            public String colonneLibelle() {
                return "nom";
            }

            @Override
            public String colonneValeur() {
                return "id";
            }
        });
        ressources.put("logements", new LookupDefinition() {
            @Override
            public ClassMAPTable construireFiltre(String terme) throws Exception {
                Logement filtre = new Logement();
                filtre.setNom(echapperValeurRecherche(terme));
                return filtre;
            }

            @Override
            public String valeur(ClassMAPTable resultat) {
                return ((Logement) resultat).getId();
            }

            @Override
            public String libelle(ClassMAPTable resultat) {
                Logement logement = (Logement) resultat;
                if (logement.getNom() != null && !logement.getNom().trim().isEmpty()) {
                    return logement.getNom().trim();
                }
                return logement.getId();
            }

            @Override
            public String colonneLibelle() {
                return "nom";
            }

            @Override
            public String colonneValeur() {
                return "id";
            }
        });
        ressources.put("personnes", new LookupDefinition() {
            @Override
            public ClassMAPTable construireFiltre(String terme) throws Exception {
                PersonneLib filtre = new PersonneLib();
                filtre.setNomcomplet(echapperValeurRecherche(terme));
                return filtre;
            }

            @Override
            public String valeur(ClassMAPTable resultat) {
                return ((PersonneLib) resultat).getId();
            }

            @Override
            public String libelle(ClassMAPTable resultat) {
                PersonneLib personne = (PersonneLib) resultat;
                String nomcomplet = personne.getNomcomplet();
                if (nomcomplet != null && !nomcomplet.trim().isEmpty()) {
                    return nomcomplet.trim();
                }
                String prenom = personne.getPrenom();
                String nom = personne.getNom();
                if (prenom == null || prenom.trim().isEmpty()) return nom;
                if (nom == null || nom.trim().isEmpty()) return prenom;
                return prenom.trim() + " " + nom.trim();
            }

            @Override
            public String colonneLibelle() {
                return "nomcomplet";
            }

            @Override
            public String colonneValeur() {
                return "id";
            }
        });
        ressources.put("types-actes", new LookupDefinition() {
            @Override
            public ClassMAPTable construireFiltre(String terme) throws Exception {
                TypeActe filtre = new TypeActe();
                filtre.setNom(echapperValeurRecherche(terme));
                return filtre;
            }

            @Override
            public String valeur(ClassMAPTable resultat) {
                return ((TypeActe) resultat).getId();
            }

            @Override
            public String libelle(ClassMAPTable resultat) {
                return ((TypeActe) resultat).getNom();
            }

            @Override
            public String colonneLibelle() {
                return "nom";
            }

            @Override
            public String colonneValeur() {
                return "id";
            }
        });
        return Collections.unmodifiableMap(ressources);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) {
        traiter(req, resp);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) {
        methodeNonAutorisee(req, resp);
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) {
        methodeNonAutorisee(req, resp);
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) {
        methodeNonAutorisee(req, resp);
    }

    private void traiter(HttpServletRequest req, HttpServletResponse resp) {
        try {
            req.setCharacterEncoding("UTF-8");
            UserEJBBean utilisateur = SessionApj.exiger(req);
            LookupDefinition definition = definition(req);
            String terme = lireTerme(req);
            int limite = lireLimite(req);

            if ("logements".equals(resourceName(req))) {
                ApjRestService service = new ApjRestService(utilisateur);
                JsonObject resultat = service.dansTransaction(connection ->
                        rechercherLogements(connection, terme, limite));
                AbstractCrudServlet.ecrireJson(resp, HttpServletResponse.SC_OK, resultat);
                return;
            }

            ApjRestService service = new ApjRestService(utilisateur);
            JsonObject resultat = service.dansTransaction(connection -> {
                ClassMAPTable filtre = definition.construireFiltre(terme);
                String tri = " ORDER BY " + definition.colonneLibelle()
                        + " ASC, " + definition.colonneValeur() + " ASC";
                ResultatEtSomme page = utilisateur.getDataPage(
                        filtre, null, null, 1, tri, null, connection, limite);
                return convertir(page, definition);
            });
            AbstractCrudServlet.ecrireJson(resp, HttpServletResponse.SC_OK, resultat);
        } catch (ApiException e) {
            AbstractCrudServlet.ecrireProbleme(resp, e);
        } catch (AuthException e) {
            AbstractCrudServlet.ecrireProbleme(resp,
                    e.isAuthentifie() ? ApiException.interdit() : ApiException.nonAuthentifie());
        } catch (SQLException e) {
            log("Erreur base de données sur le lookup " + req.getRequestURI(), e);
            AbstractCrudServlet.ecrireProbleme(resp, ApiException.interne());
        } catch (Exception e) {
            log("Erreur inattendue sur le lookup " + req.getRequestURI(), e);
            AbstractCrudServlet.ecrireProbleme(resp, ApiException.interne());
        }
    }

    private static LookupDefinition definition(HttpServletRequest req) throws ApiException {
        String path = req.getPathInfo();
        if (path == null || !path.startsWith("/") || path.length() < 2
                || path.substring(1).contains("/")) {
            throw ApiException.introuvable("Ressource de lookup inconnue.");
        }
        LookupDefinition definition = RESSOURCES.get(path.substring(1));
        if (definition == null) {
            throw ApiException.introuvable("Ressource de lookup inconnue.");
        }
        return definition;
    }

    private static String resourceName(HttpServletRequest req) {
        String path = req.getPathInfo();
        if (path == null || !path.startsWith("/") || path.length() < 2) return "";
        return path.substring(1);
    }

    private static JsonObject rechercherLogements(Connection connection, String terme,
            int limite) throws SQLException {
        JsonObject json = new JsonObject();
        JsonArray items = new JsonArray();
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT id, nom FROM ("
                        + "SELECT id, nom FROM logement "
                        + "WHERE LOWER(nom) LIKE LOWER(?) "
                        + "AND ROWNUM <= ? "
                        + "ORDER BY nom ASC, id ASC"
                        + ")")) {
            statement.setString(1, "%" + echapperSqlLike(terme) + "%");
            statement.setInt(2, limite);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    JsonObject item = new JsonObject();
                    item.addProperty("value", result.getString("id"));
                    item.addProperty("label",
                            result.getString("nom") == null
                                    ? result.getString("id")
                                    : result.getString("nom"));
                    items.add(item);
                }
            }
        }
        json.add("items", items);
        return json;
    }

    private static String echapperSqlLike(String valeur) {
        return valeur.replace("'", "''").replace("_", "\\_").replace("%", "\\%");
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
            // Erreur commune ci-dessous.
        }
        throw ApiException.requeteInvalide(
                "Le paramètre limit doit être un entier entre 1 et " + LIMITE_MAX + ".");
    }

    private static String echapperValeurRecherche(String valeur) {
        // CGenUtil construit le prédicat SQL depuis les propriétés du modèle.
        return valeur.replace("'", "''");
    }

    private static JsonObject convertir(ResultatEtSomme page, LookupDefinition definition) {
        JsonArray items = new JsonArray();
        Object[] resultats = page == null ? null : page.getResultat();
        if (resultats != null) {
            for (Object resultat : resultats) {
                if (!(resultat instanceof ClassMAPTable)) {
                    throw new IllegalStateException("Résultat de lookup APJ inattendu.");
                }
                ClassMAPTable modele = (ClassMAPTable) resultat;
                String valeur = definition.valeur(modele);
                String libelle = definition.libelle(modele);
                if (valeur == null || libelle == null) {
                    throw new IllegalStateException("Valeur ou libellé de lookup absent.");
                }
                JsonObject item = new JsonObject();
                item.addProperty("value", valeur);
                item.addProperty("label", libelle);
                items.add(item);
            }
        }
        JsonObject json = new JsonObject();
        json.add("items", items);
        return json;
    }

    private static void methodeNonAutorisee(HttpServletRequest req, HttpServletResponse resp) {
        resp.setHeader("Allow", "GET");
        AbstractCrudServlet.ecrireProbleme(
                resp, ApiException.methodeNonAutorisee(req.getMethod()));
    }
}
