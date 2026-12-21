package commune.api;

import utilitaire.UtilDB;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Accès base pour les communes (table COMMUNE).
 *
 * Les requêtes ne sélectionnent que ID et NOM : GEOJSON reste hors du CRUD.
 * La pagination utilise ROW_NUMBER() pour rester compatible Oracle 11g.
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

    public PageResult rechercher(String nom, int page, int pageSize) throws SQLException {
        String filtre = nom == null ? "" : nom.trim();
        boolean avecFiltre = !filtre.isEmpty();
        String clause = avecFiltre ? " WHERE UPPER(NOM) LIKE ? ESCAPE '\\'" : "";
        String motif = avecFiltre
                ? "%" + echapperLike(filtre.toUpperCase(Locale.ROOT)) + "%"
                : null;

        try (Connection conn = ouvrir()) {
            int total;
            try (PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM COMMUNE" + clause)) {
                if (avecFiltre) {
                    ps.setString(1, motif);
                }
                try (ResultSet rs = ps.executeQuery()) {
                    rs.next();
                    total = rs.getInt(1);
                }
            }

            List<CommuneRow> rows = new ArrayList<CommuneRow>();
            String sql = "SELECT ID, NOM FROM ("
                    + "SELECT ID, NOM, ROW_NUMBER() OVER (ORDER BY NOM, ID) RN FROM COMMUNE"
                    + clause
                    + ") WHERE RN > ? AND RN <= ? ORDER BY RN";
            long debut = (long) (page - 1) * pageSize;
            long fin = debut + pageSize;
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                int index = 1;
                if (avecFiltre) {
                    ps.setString(index++, motif);
                }
                ps.setLong(index++, debut);
                ps.setLong(index, fin);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        rows.add(new CommuneRow(rs.getString(1), rs.getString(2)));
                    }
                }
            }
            return new PageResult(rows, total);
        }
    }

    public CommuneRow obtenir(String id) throws SQLException {
        try (Connection conn = ouvrir();
             PreparedStatement ps = conn.prepareStatement("SELECT ID, NOM FROM COMMUNE WHERE ID = ?")) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }
                return new CommuneRow(rs.getString(1), rs.getString(2));
            }
        }
    }

    public CommuneRow creer(String nom) throws SQLException {
        Connection conn = ouvrir();
        try {
            conn.setAutoCommit(false);
            String id = genererId(conn);

            try (PreparedStatement ps = conn.prepareStatement("INSERT INTO COMMUNE (ID, NOM) VALUES (?, ?)")) {
                ps.setString(1, id);
                ps.setString(2, nom);
                ps.executeUpdate();
            }
            conn.commit();
            return new CommuneRow(id, nom);
        } catch (SQLException e) {
            rollback(conn);
            throw e;
        } finally {
            fermer(conn);
        }
    }

    /**
     * Génère l'identifiant via getseq_commune au format COM### (aligné sur le seed).
     *
     * La séquence n'est pas avancée par sql/5-seed.sql : on ignore les valeurs
     * déjà présentes en base (COM001..COM005) pour éviter toute collision.
     */
    private static String genererId(Connection conn) throws SQLException {
        for (int tentative = 0; tentative < 1000; tentative++) {
            int valeur;
            try (PreparedStatement ps = conn.prepareStatement("SELECT getseq_commune FROM DUAL");
                 ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new SQLException("La séquence getseq_commune n'a retourné aucune valeur.");
                }
                valeur = rs.getInt(1);
            }
            String id = String.format(Locale.ROOT, "COM%03d", valeur);
            if (!existe(conn, id)) {
                return id;
            }
        }
        throw new SQLException("Impossible de générer un identifiant de commune libre.");
    }

    private static boolean existe(Connection conn, String id) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM COMMUNE WHERE ID = ?")) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public CommuneRow modifier(String id, String nom) throws SQLException {
        Connection conn = ouvrir();
        try {
            conn.setAutoCommit(false);
            int lignes;
            try (PreparedStatement ps = conn.prepareStatement("UPDATE COMMUNE SET NOM = ? WHERE ID = ?")) {
                ps.setString(1, nom);
                ps.setString(2, id);
                lignes = ps.executeUpdate();
            }
            if (lignes == 0) {
                rollback(conn);
                return null;
            }
            conn.commit();
            return new CommuneRow(id, nom);
        } catch (SQLException e) {
            rollback(conn);
            throw e;
        } finally {
            fermer(conn);
        }
    }

    public boolean supprimer(String id) throws SQLException {
        Connection conn = ouvrir();
        try {
            conn.setAutoCommit(false);
            int lignes;
            try (PreparedStatement ps = conn.prepareStatement("DELETE FROM COMMUNE WHERE ID = ?")) {
                ps.setString(1, id);
                lignes = ps.executeUpdate();
            }
            if (lignes == 0) {
                rollback(conn);
                return false;
            }
            conn.commit();
            return true;
        } catch (SQLException e) {
            rollback(conn);
            throw e;
        } finally {
            fermer(conn);
        }
    }

    /** Vrai si l'erreur Oracle est une violation de clé étrangère (ORA-02292). */
    public static boolean estReferencee(SQLException e) {
        SQLException courante = e;
        while (courante != null) {
            if (courante.getErrorCode() == 2292) {
                return true;
            }
            String message = courante.getMessage();
            if (message != null && message.contains("ORA-02292")) {
                return true;
            }
            courante = courante.getNextException();
        }
        return false;
    }

    private static String echapperLike(String valeur) {
        return valeur
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }

    private Connection ouvrir() throws SQLException {
        Connection conn = new UtilDB().GetConn();
        if (conn == null) {
            throw new SQLException("Connexion à la base impossible (vérifier apj.properties et le serveur Oracle).");
        }
        return conn;
    }

    private static void rollback(Connection conn) {
        try {
            if (conn != null) {
                conn.rollback();
            }
        } catch (SQLException ignore) {
            // La connexion va être fermée.
        }
    }

    private static void fermer(Connection conn) {
        try {
            if (conn != null) {
                conn.close();
            }
        } catch (SQLException ignore) {
            // Rien à faire.
        }
    }
}
