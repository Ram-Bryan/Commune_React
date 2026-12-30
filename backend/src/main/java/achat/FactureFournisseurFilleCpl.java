package achat;

import api.annotation.ApjChamp;

public class FactureFournisseurFilleCpl extends FactureFournisseurFille {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private double montant;
    @ApjChamp
    private double montantremise;
    @ApjChamp
    private double montantht;
    @ApjChamp
    private double montanttva;
    @ApjChamp
    private double montantttc;

    public FactureFournisseurFilleCpl() throws Exception {
        setNomTable("APJ_FACTURE_FOURN_FILLE_CPL");
    }

    public String getIdproduitlib() {
        return idproduitlib;
    }

    public void setIdproduitlib(String idproduitlib) {
        this.idproduitlib = idproduitlib;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }

    public double getMontantremise() {
        return montantremise;
    }

    public void setMontantremise(double montantremise) {
        this.montantremise = montantremise;
    }

    public double getMontantht() {
        return montantht;
    }

    public void setMontantht(double montantht) {
        this.montantht = montantht;
    }

    public double getMontanttva() {
        return montanttva;
    }

    public void setMontanttva(double montanttva) {
        this.montanttva = montanttva;
    }

    public double getMontantttc() {
        return montantttc;
    }

    public void setMontantttc(double montantttc) {
        this.montantttc = montantttc;
    }
}
