package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import java.sql.Connection;

public class Logement extends ClassMAPTable {
    private String id;
    private String idfokontany;
    private String nom;
    private double longitude;
    private double latitude;

    public Logement() throws Exception {
        this.setNomTable("logement");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("LOG", "getseq_logement");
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

    public String getIdfokontany() {
        return idfokontany;
    }

    public void setIdfokontany(String idfokontany) {
        this.idfokontany = idfokontany;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public double getLongitude() {
        return longitude;
    }

    public void setLongitude(double longitude) {
        this.longitude = longitude;
    }

    public double getLatitude() {
        return latitude;
    }

    public void setLatitude(double latitude) {
        this.latitude = latitude;
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Residence filtre = new Residence();
        filtre.setIdlogement(id);
        Residence[] residences = (Residence[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idlogement='" + id + "'");
        if (residences != null && residences.length > 0) {
            throw new Exception("Ce logement est utilisé dans un historique de résidence et ne peut pas être supprimé.");
        }

        Acte filtreActe = new Acte();
        filtreActe.setIdlogement(id);
        Acte[] actes = (Acte[]) CGenUtil.rechercher(filtreActe, null, null, c,
                " AND idlogement='" + id + "'");
        if (actes != null && actes.length > 0) {
            throw new Exception("Ce logement est référencé par des actes et ne peut pas être supprimé.");
        }
    }

}
