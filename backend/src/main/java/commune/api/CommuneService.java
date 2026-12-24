package commune.api;

import bean.ResultatEtSomme;
import commune.Commune;
import user.UserEJB;
import utilitaire.UtilDB;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Accès métier REST des communes via la façade APJ.
 *
 * Les écritures passent par {@link UserEJB} afin de bénéficier des contrôles
 * de droits, des validations du modèle {@link Commune}, des identifiants
 * générés par l'APJ et des transactions/traces.
 */
public class CommuneService {

    public static class CommuneRow {
        private final String id;
        private final String nom;

        public CommuneRow(String id, String nom) {
            this.id = id;
            this.nom = nom;
        }

        public String getId() {
            return id;
        }

        public String getNom() {
            return nom;
        }
    }

    public static class PageResult {
        private final List<CommuneRow> rows;
        private final int total;

        public PageResult(List<CommuneRow> rows, int total) {
            this.rows = rows;
            this.total = total;
        }

        public List<CommuneRow> getRows() {
            return rows;
        }

        public int getTotal() {
            return total;
        }
    }

    private final UserEJB facade;

    public CommuneService(UserEJB facade) {
        if (facade == null) {
            throw new IllegalArgumentException("La façade APJ est obligatoire.");
        }
        this.facade = facade;
    }

    public PageResult rechercher(String nom, int page, int pageSize, String sort, String order) throws Exception {
        return dansTransaction(connection -> {
            Commune filtre = new Commune();
            if (nom != null && !nom.trim().isEmpty()) {
                filtre.setNom(nom);
            }
            String apresWhere = construireTri(sort, order);
            ResultatEtSomme resultat = facade.getDataPage(
                    filtre, null, null, page, apresWhere, null, connection, pageSize);
            Object[] objets = resultat == null ? null : resultat.getResultat();
            List<CommuneRow> rows = new ArrayList<CommuneRow>();
            if (objets != null) {
                for (Object objet : objets) {
                    if (objet instanceof Commune) {
                        rows.add(versRow((Commune) objet));
                    }
                }
            }
            int total = 0;
            if (resultat != null && resultat.getSommeEtNombre() != null
                    && resultat.getSommeEtNombre().length > 0) {
                total = (int) Math.round(resultat.getSommeEtNombre()[0]);
            }
            return new PageResult(rows, total);
        });
    }

    private static String construireTri(String sort, String order) {
        if (!"id".equals(sort) && !"nom".equals(sort)) {
            return null;
        }
        String direction = "desc".equalsIgnoreCase(order) ? "DESC" : "ASC";
        return " ORDER BY " + sort + " " + direction;
    }

    public CommuneRow obtenir(String id) throws Exception {
        return dansTransaction(connection -> {
            Commune commune = charger(id, connection);
            return commune == null ? null : versRow(commune);
        });
    }

    public CommuneRow creer(String nom) throws Exception {
        return dansTransaction(connection -> {
            Commune commune = new Commune();
            commune.setNom(nom);
            Object cree = facade.createObject(commune, connection);
            if (!(cree instanceof Commune)) {
                throw new IllegalStateException("La création APJ n'a pas retourné de commune.");
            }
            return versRow((Commune) cree);
        });
    }

    public CommuneRow modifier(String id, String nom) throws Exception {
        return dansTransaction(connection -> {
            Commune existante = charger(id, connection);
            if (existante == null) {
                return null;
            }
            existante.setNom(nom);
            Object modifiee = facade.updateObject(existante, connection);
            if (!(modifiee instanceof Commune)) {
                throw new IllegalStateException("La modification APJ n'a pas retourné de commune.");
            }
            return versRow((Commune) modifiee);
        });
    }

    public boolean supprimer(String id) throws Exception {
        return dansTransaction(connection -> {
            Commune existante = charger(id, connection);
            if (existante == null) {
                return false;
            }
            facade.deleteObject(existante, connection);
            return true;
        });
    }

    private Commune charger(String id, Connection connection) throws Exception {
        if (id == null) {
            return null;
        }
        Commune filtre = new Commune();
        filtre.setId(id);
        Object[] resultats = facade.getData(filtre, null, null, connection, "");
        if (resultats == null) {
            return null;
        }
        // La recherche APJ sur l'ID utilise LIKE : on exige l'égalité stricte
        // pour qu'un identifiant contenant _ ou % ne corresponde pas à une autre ligne.
        for (Object resultat : resultats) {
            if (resultat instanceof Commune && id.equals(((Commune) resultat).getId())) {
                return (Commune) resultat;
            }
        }
        return null;
    }

    private interface Operation<T> {
        T executer(Connection connection) throws Exception;
    }

    private <T> T dansTransaction(Operation<T> operation) throws Exception {
        try (Connection connection = new UtilDB().GetConn()) {
            if (connection == null) {
                throw new SQLException("Connexion à la base indisponible.");
            }
            connection.setAutoCommit(false);
            try {
                T resultat = operation.executer(connection);
                connection.commit();
                return resultat;
            } catch (Exception erreur) {
                try {
                    connection.rollback();
                } catch (SQLException erreurRollback) {
                    erreur.addSuppressed(erreurRollback);
                }
                throw erreur;
            }
        }
    }

    private static CommuneRow versRow(Commune commune) {
        return new CommuneRow(commune.getId(), commune.getNom());
    }

    /** Vrai si l'erreur Oracle est une violation de clé étrangère (ORA-02292). */
    public static boolean estReferencee(SQLException e) {
        return estReferencee((Throwable) e);
    }

    /** Vrai si l'erreur porte la trace d'une violation de clé étrangère Oracle. */
    public static boolean estReferencee(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if (courante instanceof SQLException
                    && ((SQLException) courante).getErrorCode() == 2292) {
                return true;
            }
            String message = courante.getMessage();
            if (message != null && message.contains("ORA-02292")) {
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
}
