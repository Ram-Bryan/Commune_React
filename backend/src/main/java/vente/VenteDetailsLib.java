package vente;

import api.annotation.ApjChamp;

public class VenteDetailsLib extends VenteDetails {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private String unitelib;
    @ApjChamp
    private Double montantremise;
    @ApjChamp
    private Double montantht;
    @ApjChamp
    private Double montanttva;
    @ApjChamp
    private Double montantttc;
    @ApjChamp
    private Double montantrevient;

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

    public Double getMontantremise() {
        return montantremise;
    }

    public void setMontantremise(Double montantremise) {
        this.montantremise = montantremise;
    }

    public Double getMontantht() {
        return montantht;
    }

    public void setMontantht(Double montantht) {
        this.montantht = montantht;
    }

    public Double getMontanttva() {
        return montanttva;
    }

    public void setMontanttva(Double montanttva) {
        this.montanttva = montanttva;
    }

    public Double getMontantttc() {
        return montantttc;
    }

    public void setMontantttc(Double montantttc) {
        this.montantttc = montantttc;
    }

    public Double getMontantrevient() {
        return montantrevient;
    }

    public void setMontantrevient(Double montantrevient) {
        this.montantrevient = montantrevient;
    }
}
