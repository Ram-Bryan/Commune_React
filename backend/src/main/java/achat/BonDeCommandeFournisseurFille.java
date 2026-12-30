package achat;

import bean.ClassFille;

import java.sql.Connection;

public class BonDeCommandeFournisseurFille extends ClassFille {

    private String id;
    private String produit;
    private String idbc;
    private Double quantite;
    private Double pu;
    private Double montant;
    private Double tva;
    private String unite;
    private Double remise;
    private String iddevise;
    private Double tauxdechange;

    public BonDeCommandeFournisseurFille() throws Exception {
        setNomTable("AS_BONDECOMMANDE_FILLE");
        setNomClasseMere("achat.BonDeCommandeFournisseur");
        setLiaisonMere("idbc");
    }

    @Override
    public String getNomClasseMere() {
        return "achat.BonDeCommandeFournisseur";
    }

    @Override
    public String getLiaisonMere() {
        return "idbc";
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BCF", "GETSEQ_AS_BONDECOMMANDE_FILLE");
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

    public String getIdbc() {
        return idbc;
    }

    public void setIdbc(String idbc) {
        this.idbc = idbc;
    }

    public Double getQuantite() {
        return quantite;
    }

    public void setQuantite(Double quantite) {
        this.quantite = quantite;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public Double getMontant() {
        return montant;
    }

    public void setMontant(Double montant) {
        this.montant = montant;
    }

    public Double getTva() {
        return tva;
    }

    public void setTva(Double tva) {
        this.tva = tva;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public Double getRemise() {
        return remise;
    }

    public void setRemise(Double remise) {
        this.remise = remise;
    }

    public String getIddevise() {
        return iddevise;
    }

    public void setIddevise(String iddevise) {
        this.iddevise = iddevise;
    }

    public Double getTauxdechange() {
        return tauxdechange;
    }

    public void setTauxdechange(Double tauxdechange) {
        this.tauxdechange = tauxdechange;
    }
}
