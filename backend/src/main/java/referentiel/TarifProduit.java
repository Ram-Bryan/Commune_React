package referentiel;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "tarifs-produits", lecture = TarifProduitLib.class)
public class TarifProduit extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(longueurMax = 50)
    private String idtypeclient;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits", filtre = TypeFiltre.SELECT)
    private String idingredient;
    @ApjChamp(ecriture = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double prixunitaire;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "unites", filtre = TypeFiltre.SELECT)
    private String unite;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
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

    public double getPrixunitaire() {
        return prixunitaire;
    }

    public void setPrixunitaire(double prixunitaire) {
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
