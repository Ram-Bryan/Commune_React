package referentiel;

import bean.ClassMAPTable;

import java.sql.Connection;
import java.sql.Date;

public class TarifProduit extends ClassMAPTable {

    private String id;
    private String idtypeclient;
    private String idingredient;
    private Date daty;
    private Double prixunitaire;
    private String unite;
    private String idmagasin;

    public TarifProduit() {
        setNomTable("TARIF_INGREDIENTS");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("TI", "GETSEQ_TARIF_INGREDIENTS");
        setId(makePK(c));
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
        return new String[]{"id", "idingredient", "idtypeclient"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idingredient, idtypeclient};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdtypeclient() {
        return idtypeclient;
    }

    public void setIdtypeclient(String idtypeclient) {
        this.idtypeclient = idtypeclient;
    }

    public String getIdingredient() {
        return idingredient;
    }

    public void setIdingredient(String idingredient) {
        this.idingredient = idingredient;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public Double getPrixunitaire() {
        return prixunitaire;
    }

    public void setPrixunitaire(Double prixunitaire) {
        this.prixunitaire = prixunitaire;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }
}
