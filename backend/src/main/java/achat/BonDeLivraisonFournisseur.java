package achat;

import bean.ClassMere;

import java.sql.Connection;
import java.sql.Date;

public class BonDeLivraisonFournisseur extends ClassMere {

    private String id;
    private String remarque;
    private String idbc;
    private Date daty;
    private String idfournisseur;
    private String magasin;
    private String idfacturefournisseur;
    private String iddepensedivers;

    public BonDeLivraisonFournisseur() throws Exception {
        setNomTable("AS_BONDELIVRAISON");
        setLiaisonFille("numbl");
        setNomClasseFille("achat.BonDeLivraisonFournisseurFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BL", "GETSEQ_AS_BONDELIVRAISON");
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
        return new String[]{"id", "idbc", "idfournisseur"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idbc, idfournisseur};
    }

    @Override
    public String getLiaisonFille() {
        return "numbl";
    }

    @Override
    public String getNomClasseFille() {
        return "achat.BonDeLivraisonFournisseurFille";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public String getIdbc() {
        return idbc;
    }

    public void setIdbc(String idbc) {
        this.idbc = idbc;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getIdfournisseur() {
        return idfournisseur;
    }

    public void setIdfournisseur(String idfournisseur) {
        this.idfournisseur = idfournisseur;
    }

    public String getMagasin() {
        return magasin;
    }

    public void setMagasin(String magasin) {
        this.magasin = magasin;
    }

    public String getIdfacturefournisseur() {
        return idfacturefournisseur;
    }

    public void setIdfacturefournisseur(String idfacturefournisseur) {
        this.idfacturefournisseur = idfacturefournisseur;
    }

    public String getIddepensedivers() {
        return iddepensedivers;
    }

    public void setIddepensedivers(String iddepensedivers) {
        this.iddepensedivers = iddepensedivers;
    }
}
