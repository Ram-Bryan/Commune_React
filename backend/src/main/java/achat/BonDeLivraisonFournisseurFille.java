package achat;

import bean.ClassFille;

import java.sql.Connection;

public class BonDeLivraisonFournisseurFille extends ClassFille {

    private String id;
    private String produit;
    private String numbl;
    private Double quantite;
    private String iddetailsfacturefournisseur;
    private String unite;
    private String idbc_fille;
    private String idfacturefournisseur;
    private Double pu;
    private String designation;
    private Double tauxdechange;

    public BonDeLivraisonFournisseurFille() throws Exception {
        setNomTable("AS_BONDELIVRAISON_FILLE");
        setNomClasseMere("achat.BonDeLivraisonFournisseur");
        setLiaisonMere("numbl");
    }

    @Override
    public String getNomClasseMere() {
        return "achat.BonDeLivraisonFournisseur";
    }

    @Override
    public String getLiaisonMere() {
        return "numbl";
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BLF", "GETSEQ_AS_BONDELIVRAISON_FILLE");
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

    public String getIddetailsfacturefournisseur() {
        return iddetailsfacturefournisseur;
    }

    public void setIddetailsfacturefournisseur(String iddetailsfacturefournisseur) {
        this.iddetailsfacturefournisseur = iddetailsfacturefournisseur;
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

    public String getIdfacturefournisseur() {
        return idfacturefournisseur;
    }

    public void setIdfacturefournisseur(String idfacturefournisseur) {
        this.idfacturefournisseur = idfacturefournisseur;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public Double getTauxdechange() {
        return tauxdechange;
    }

    public void setTauxdechange(Double tauxdechange) {
        this.tauxdechange = tauxdechange;
    }
}
