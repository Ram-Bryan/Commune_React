package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

public class Fokontany extends ClassMAPTable {
    private String id;
    private String idcommune;
    private String nom;

    public Fokontany() throws Exception {
        this.setNomTable("fokontany");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("FOK", "getseq_fokontany");
        this.setId(makePK(c));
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

    public String getIdcommune() {
        return idcommune;
    }

    public void setIdcommune(String idcommune) {
        this.idcommune = idcommune;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String lireGeoJson(Connection c) throws Exception {
        try (PreparedStatement ps = c.prepareStatement("SELECT geojson FROM fokontany WHERE id=?")) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) throw new Exception("Fokontany introuvable.");
                return rs.getString(1);
            }
        }
    }

    public void enregistrerGeoJson(String geojson, Connection c) throws Exception {
        Commune.validerGeoJson(geojson);
        try (PreparedStatement ps = c.prepareStatement("UPDATE fokontany SET geojson=? WHERE id=?")) {
            ps.setString(1, geojson);
            ps.setString(2, id);
            if (ps.executeUpdate() != 1) throw new Exception("Fokontany introuvable.");
        }
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Logement filtre = new Logement();
        filtre.setIdfokontany(id);
        Logement[] logements = (Logement[]) CGenUtil.rechercher(filtre, null, null, c, "");
        if (logements != null && logements.length > 0) {
            throw new Exception("Ce fokontany contient des logements et ne peut pas être supprimé.");
        }
    }

}
