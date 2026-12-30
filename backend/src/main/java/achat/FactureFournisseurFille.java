package achat;

import bean.ClassFille;

import java.sql.Connection;

public class FactureFournisseurFille extends ClassFille {

    private String id;
    private String idfacturefournisseur;
    private String idproduit;
    private Double pu;
    private Double remises;
    private String idbcdetail;
    private Double tva;
    private String devise;
    private Double tauxdechange;
    private String iddevise;
    private String designation;
    private String compte;
    private Integer mois;
    private Integer annee;
    private Double qte;
    private Double montantpertegain;
    private String idprevision;
    private Double remise;
    private Double ristourne;
    private String compteanalytique;

    public FactureFournisseurFille() throws Exception {
        setNomTable("FACTUREFOURNISSEURFILLE");
        setNomClasseMere("achat.FactureFournisseur");
        setLiaisonMere("idfacturefournisseur");
    }

    @Override
    public String getNomClasseMere() {
        return "achat.FactureFournisseur";
    }

    @Override
    public String getLiaisonMere() {
        return "idfacturefournisseur";
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("FFF", "GETSEQ_FACTUREFOURNISSEURFILLE");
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

    public String getIdfacturefournisseur() {
        return idfacturefournisseur;
    }

    public void setIdfacturefournisseur(String idfacturefournisseur) {
        this.idfacturefournisseur = idfacturefournisseur;
    }

    public String getIdproduit() {
        return idproduit;
    }

    public void setIdproduit(String idproduit) {
        this.idproduit = idproduit;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public Double getRemises() {
        return remises;
    }

    public void setRemises(Double remises) {
        this.remises = remises;
    }

    public String getIdbcdetail() {
        return idbcdetail;
    }

    public void setIdbcdetail(String idbcdetail) {
        this.idbcdetail = idbcdetail;
    }

    public Double getTva() {
        return tva;
    }

    public void setTva(Double tva) {
        this.tva = tva;
    }

    public String getDevise() {
        return devise;
    }

    public void setDevise(String devise) {
        this.devise = devise;
    }

    public Double getTauxdechange() {
        return tauxdechange;
    }

    public void setTauxdechange(Double tauxdechange) {
        this.tauxdechange = tauxdechange;
    }

    public String getIddevise() {
        return iddevise;
    }

    public void setIddevise(String iddevise) {
        this.iddevise = iddevise;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getCompte() {
        return compte;
    }

    public void setCompte(String compte) {
        this.compte = compte;
    }

    public Integer getMois() {
        return mois;
    }

    public void setMois(Integer mois) {
        this.mois = mois;
    }

    public Integer getAnnee() {
        return annee;
    }

    public void setAnnee(Integer annee) {
        this.annee = annee;
    }

    public Double getQte() {
        return qte;
    }

    public void setQte(Double qte) {
        this.qte = qte;
    }

    public Double getMontantpertegain() {
        return montantpertegain;
    }

    public void setMontantpertegain(Double montantpertegain) {
        this.montantpertegain = montantpertegain;
    }

    public String getIdprevision() {
        return idprevision;
    }

    public void setIdprevision(String idprevision) {
        this.idprevision = idprevision;
    }

    public Double getRemise() {
        return remise;
    }

    public void setRemise(Double remise) {
        this.remise = remise;
    }

    public Double getRistourne() {
        return ristourne;
    }

    public void setRistourne(Double ristourne) {
        this.ristourne = ristourne;
    }

    public String getCompteanalytique() {
        return compteanalytique;
    }

    public void setCompteanalytique(String compteanalytique) {
        this.compteanalytique = compteanalytique;
    }
}
