package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import bean.ResultatEtSomme;
import bean.ValidationException;
import java.sql.PreparedStatement;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Locale;

public class Commune extends ClassMAPTable {
    private static final int LONGUEUR_NOM_MAX = 255;

    private String id;
    private String nom;

    public Commune() throws Exception {
        this.setNomTable("commune");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("COM", "getseq_commune");
        if (c == null) {
            throw new SQLException("La génération de l'identifiant commune nécessite une connexion.");
        }
        for (int tentative = 0; tentative < 1000; tentative++) {
            String candidat;
            try (PreparedStatement ps = c.prepareStatement("SELECT getseq_commune FROM DUAL");
                 ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new SQLException("La séquence getseq_commune n'a retourné aucune valeur.");
                }
                candidat = "COM" + String.format(Locale.ROOT, "%03d", rs.getInt(1));
            }
            if (!existe(c, candidat)) {
                this.setId(candidat);
                return;
            }
        }
        throw new SQLException("Impossible de générer un identifiant de commune libre.");
    }

    private static boolean existe(Connection c, String id) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("SELECT 1 FROM COMMUNE WHERE ID = ?")) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    @Override
    public void controler(Connection c) throws Exception {
        validerNom();
    }

    @Override
    public void controlerUpdate(Connection c) throws Exception {
        validerNom();
    }

    @Override
    public int updateObject(String utilisateur, Connection c) throws Exception {
        validerNom();
        return super.updateObject(utilisateur, c);
    }

    private void validerNom() throws ValidationException {
        if (nom == null || nom.trim().isEmpty()) {
            throw new ValidationException("Le nom est obligatoire.");
        }
        nom = nom.trim();
        if (nom.length() > LONGUEUR_NOM_MAX) {
            throw new ValidationException(
                    "Le nom ne doit pas dépasser " + LONGUEUR_NOM_MAX + " caractères.");
        }
    }

    @Override
    public ResultatEtSomme rechercherPage(String[] colInt, String[] valInt, int numPage,
            String apresWhere, String[] nomColSomme, Connection c, int npp) throws Exception {
        if (aDesValeurs(colInt) || aDesValeurs(valInt)
                || (apresWhere != null && !apresWhere.trim().isEmpty())
                || nomColSomme != null || npp <= 0) {
            return super.rechercherPage(colInt, valInt, numPage, apresWhere, nomColSomme, c, npp);
        }
        if (numPage < 1) {
            throw new IllegalArgumentException("La page doit être supérieure ou égale à 1.");
        }

        String filtreNom = nom == null ? "" : nom.trim();
        boolean filtrerParNom = !filtreNom.isEmpty();
        String clause = filtrerParNom ? " WHERE UPPER(NOM) LIKE ? ESCAPE '\\'" : "";
        String motif = filtrerParNom ? "%" + echapperLike(filtreNom.toUpperCase(Locale.ROOT)) + "%" : null;

        long total;
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM COMMUNE" + clause)) {
            if (filtrerParNom) {
                ps.setString(1, motif);
            }
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new SQLException("Le décompte des communes n'a retourné aucune ligne.");
                }
                total = rs.getLong(1);
            }
        }

        String sql = "SELECT ID, NOM FROM ("
                + "SELECT ID, NOM, ROW_NUMBER() OVER (ORDER BY NOM, ID) RN FROM COMMUNE"
                + clause
                + ") WHERE RN BETWEEN ? AND ? ORDER BY RN";
        long premiereLigne = ((long) numPage - 1) * npp + 1;
        long derniereLigne = (long) numPage * npp;
        Object[] rows;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            int index = 1;
            if (filtrerParNom) {
                ps.setString(index++, motif);
            }
            ps.setLong(index++, premiereLigne);
            ps.setLong(index, derniereLigne);
            try (ResultSet rs = ps.executeQuery()) {
                rows = CGenUtil.transformeDataReader(rs, this, c);
            }
        }
        return new ResultatEtSomme(rows, new double[]{total});
    }

    private static boolean aDesValeurs(String[] valeurs) {
        return valeurs != null && valeurs.length > 0;
    }

    private static String echapperLike(String valeur) {
        return valeur.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    @Override
    public String getTuppleID() {
        return id;
    }

    @Override
    public String getAttributIDName() {
        return "id";
    }

    @Override
    public String[] getMotCles() {
        return new String[]{};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

}
