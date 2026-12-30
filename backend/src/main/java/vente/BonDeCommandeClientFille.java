package vente;

import bean.ClassFille;

import java.sql.Connection;

public class BonDeCommandeClientFille extends ClassFille {

    private String id;
    private String produit;
    private String idbc;
    private Double quantite;
    private Double pu;
    private Double montant;
    private Double tva;
    private Double remise;
    private String iddevise;
    private String unite;
    private String designation;
    private Double ristourne;
    private Double taux;
    private Double remisearbiochem;
    private Double ristournearbiochem;

    public BonDeCommandeClientFille() throws Exception {
        setNomTable("BONDECOMMANDE_CLIENT_FILLE");
        setNomClasseMere("vente.BonDeCommandeClient");
        setLiaisonMere("idbc");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BCCF", "GETSEQ_BC_CLIENT_FILLE");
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
        return "idbc";
    }

    @Override
    public String getNomClasseMere() {
        return "vente.BonDeCommandeClient";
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

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public Double getRistourne() {
        return ristourne;
    }

    public void setRistourne(Double ristourne) {
        this.ristourne = ristourne;
    }

    public Double getTaux() {
        return taux;
    }

    public void setTaux(Double taux) {
        this.taux = taux;
    }

    public Double getRemisearbiochem() {
        return remisearbiochem;
    }

    public void setRemisearbiochem(Double remisearbiochem) {
        this.remisearbiochem = remisearbiochem;
    }

    public Double getRistournearbiochem() {
        return ristournearbiochem;
    }

    public void setRistournearbiochem(Double ristournearbiochem) {
        this.ristournearbiochem = ristournearbiochem;
    }
}
