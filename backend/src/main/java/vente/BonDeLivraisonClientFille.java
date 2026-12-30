package vente;

import bean.ClassFille;

import java.sql.Connection;

public class BonDeLivraisonClientFille extends ClassFille {

    private String id;
    private String produit;
    private String numbl;
    private Double quantite;
    private String idventedetail;
    private String mvtsrc;
    private String unite;
    private String idbc_fille;

    public BonDeLivraisonClientFille() throws Exception {
        setNomTable("AS_BONDELIVRAISON_CLIENT_FILLE");
        setNomClasseMere("vente.BonDeLivraisonClient");
        setLiaisonMere("numbl");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BLCF", "GETSEQ_BL_CLIENT_FILLE");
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
    public String getLiaisonMere() {
        return "numbl";
    }

    @Override
    public String getNomClasseMere() {
        return "vente.BonDeLivraisonClient";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getProduit() {
        return produit;
    }

    public void setProduit(String produit) {
        this.produit = produit;
    }

    public String getNumbl() {
        return numbl;
    }

    public void setNumbl(String numbl) {
        this.numbl = numbl;
    }

    public Double getQuantite() {
        return quantite;
    }

    public void setQuantite(Double quantite) {
        this.quantite = quantite;
    }

    public String getIdventedetail() {
        return idventedetail;
    }

    public void setIdventedetail(String idventedetail) {
        this.idventedetail = idventedetail;
    }

    public String getMvtsrc() {
        return mvtsrc;
    }

    public void setMvtsrc(String mvtsrc) {
        this.mvtsrc = mvtsrc;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public String getIdbc_fille() {
        return idbc_fille;
    }

    public void setIdbc_fille(String idbc_fille) {
        this.idbc_fille = idbc_fille;
    }
}
