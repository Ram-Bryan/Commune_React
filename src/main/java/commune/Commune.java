package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

public class Commune extends ClassMAPTable {
    private String id;
    private String nom;

    public Commune() throws Exception {
        this.setNomTable("commune");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("COM", "getseq_commune");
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

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    /** Lecture CLOB dédiée : GEOJSON reste hors du mapping APJ générique. */
    public String lireGeoJson(Connection c) throws Exception {
        try (PreparedStatement ps = c.prepareStatement("SELECT geojson FROM commune WHERE id=?")) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) throw new Exception("Commune introuvable.");
                return rs.getString(1);
            }
        }
    }

    /** Écriture CLOB dédiée : la validation est faite avant la mise à jour. */
    public void enregistrerGeoJson(String geojson, Connection c) throws Exception {
        validerGeoJson(geojson);
        try (PreparedStatement ps = c.prepareStatement("UPDATE commune SET geojson=? WHERE id=?")) {
            ps.setString(1, geojson);
            ps.setString(2, id);
            if (ps.executeUpdate() != 1) throw new Exception("Commune introuvable.");
        }
    }

    public static void validerGeoJson(String texte) throws Exception {
        if (texte == null || texte.trim().isEmpty()) return;
        JsonElement element;
        try {
            element = new JsonParser().parse(texte);
        } catch (RuntimeException ex) {
            throw new Exception("Le GeoJSON n'est pas un JSON valide.");
        }
        if (element == null || !element.isJsonObject()) throw new Exception("Une géométrie GeoJSON est obligatoire.");
        JsonObject objet = element.getAsJsonObject();
        String type = objet.has("type") ? objet.get("type").getAsString() : "";
        if (!objet.has("coordinates") || !objet.get("coordinates").isJsonArray()) {
            throw new Exception("Le GeoJSON doit contenir des coordonnées.");
        }
        JsonArray coordonnees = objet.getAsJsonArray("coordinates");
        if ("Polygon".equals(type)) {
            validerPolygone(coordonnees);
        } else if ("MultiPolygon".equals(type)) {
            if (coordonnees.size() == 0) throw new Exception("Le multipolygone ne peut pas être vide.");
            for (JsonElement polygone : coordonnees) validerPolygone(polygone.getAsJsonArray());
        } else {
            throw new Exception("Seuls Polygon et MultiPolygon sont acceptés.");
        }
    }

    private static void validerPolygone(JsonArray anneaux) throws Exception {
        if (anneaux.size() == 0) throw new Exception("Le polygone doit contenir un anneau.");
        for (JsonElement elementAnneau : anneaux) {
            JsonArray anneau = elementAnneau.getAsJsonArray();
            if (anneau.size() < 4) throw new Exception("Un anneau doit avoir au moins quatre positions.");
            double[] premiere = null;
            double[] derniere = null;
            for (JsonElement elementPosition : anneau) {
                JsonArray position = elementPosition.getAsJsonArray();
                if (position.size() < 2 || !position.get(0).isJsonPrimitive() || !position.get(1).isJsonPrimitive()) {
                    throw new Exception("Chaque position doit contenir longitude et latitude.");
                }
                double longitude = position.get(0).getAsDouble();
                double latitude = position.get(1).getAsDouble();
                if (Double.isNaN(longitude) || Double.isInfinite(longitude) || longitude < -180 || longitude > 180
                        || Double.isNaN(latitude) || Double.isInfinite(latitude) || latitude < -90 || latitude > 90) {
                    throw new Exception("Les coordonnées GeoJSON doivent respecter les bornes WGS84.");
                }
                if (premiere == null) premiere = new double[] { longitude, latitude };
                derniere = new double[] { longitude, latitude };
            }
            if (premiere[0] != derniere[0] || premiere[1] != derniere[1]) {
                throw new Exception("Chaque anneau GeoJSON doit être fermé.");
            }
        }
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Fokontany filtreFokontany = new Fokontany();
        Fokontany[] fokontanys = (Fokontany[]) CGenUtil.rechercher(filtreFokontany, null, null, c,
                " AND idcommune='" + id + "'");
        if (fokontanys != null && fokontanys.length > 0) {
            throw new Exception("Cette commune contient des fokontany et ne peut pas être supprimée.");
        }

        Acte filtreActe = new Acte();
        filtreActe.setIdcommune(id);
        Acte[] actes = (Acte[]) CGenUtil.rechercher(filtreActe, null, null, c, "");
        if (actes != null && actes.length > 0) {
            throw new Exception("Cette commune est référencée par des actes et ne peut pas être supprimée.");
        }
    }

}
