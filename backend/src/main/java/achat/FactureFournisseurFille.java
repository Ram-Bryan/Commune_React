package achat;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "facture-fournisseur-lignes", lecture = FactureFournisseurFilleCpl.class, exposee = false)
public class FactureFournisseurFille extends ClassFille {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp
    private String idfacturefournisseur;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits")
    private String idproduit;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double pu;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remises;
    @ApjChamp(ecriture = true, longueurMax = 50,
            lookup = "lignes-bons-commande-fournisseur", filtre = TypeFiltre.SELECT)
    private String idbcdetail;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double tva;
    private String devise;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double tauxdechange;
    private String iddevise;
    @ApjChamp(ecriture = true, longueurMax = 200)
    private String designation;
    private String compte;
    private int mois;
    private int annee;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double qte;
    private double montantpertegain;
    private String idprevision;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double ristourne;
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

    public double getPu() {
        return pu;
    }

    public void setPu(double pu) {
        this.pu = pu;
    }

    public double getRemises() {
        return remises;
    }

    public void setRemises(double remises) {
        this.remises = remises;
    }

    public String getIdbcdetail() {
        return idbcdetail;
    }

    public void setIdbcdetail(String idbcdetail) {
        this.idbcdetail = idbcdetail;
    }

    public double getTva() {
        return tva;
    }

    public void setTva(double tva) {
        this.tva = tva;
    }

    public String getDevise() {
        return devise;
    }

    public void setDevise(String devise) {
        this.devise = devise;
    }

    public double getTauxdechange() {
        return tauxdechange;
    }

    public void setTauxdechange(double tauxdechange) {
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

    public int getMois() {
        return mois;
    }

    public void setMois(int mois) {
        this.mois = mois;
    }

    public int getAnnee() {
        return annee;
    }

    public void setAnnee(int annee) {
        this.annee = annee;
    }

    public double getQte() {
        return qte;
    }

    public void setQte(double qte) {
        this.qte = qte;
    }

    public double getMontantpertegain() {
        return montantpertegain;
    }

    public void setMontantpertegain(double montantpertegain) {
        this.montantpertegain = montantpertegain;
    }

    public String getIdprevision() {
        return idprevision;
    }

    public void setIdprevision(String idprevision) {
        this.idprevision = idprevision;
    }

    public double getRemise() {
        return remise;
    }

    public void setRemise(double remise) {
        this.remise = remise;
    }

    public double getRistourne() {
        return ristourne;
    }

    public void setRistourne(double ristourne) {
        this.ristourne = ristourne;
    }

    public String getCompteanalytique() {
        return compteanalytique;
    }

    public void setCompteanalytique(String compteanalytique) {
        this.compteanalytique = compteanalytique;
    }
}
