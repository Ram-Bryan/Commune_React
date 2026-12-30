package vente;

import api.annotation.ApjChamp;

public class VenteDetailsLib extends VenteDetails {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private String unitelib;
    @ApjChamp
    private double montantremise;
    @ApjChamp
    private double montantht;
    @ApjChamp
    private double montanttva;
    @ApjChamp
    private double montantttc;
    @ApjChamp
    private double montantrevient;

    public VenteDetailsLib() throws Exception {
        setNomTable("APJ_VENTE_DETAILS_LIB");
    }

    public String getIdproduitlib() {
        return idproduitlib;
    }

    public void setIdproduitlib(String idproduitlib) {
        this.idproduitlib = idproduitlib;
    }

    public String getUnitelib() {
        return unitelib;
    }

    public void setUnitelib(String unitelib) {
        this.unitelib = unitelib;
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

    public double getMontantrevient() {
        return montantrevient;
    }

    public void setMontantrevient(double montantrevient) {
        this.montantrevient = montantrevient;
    }
}
