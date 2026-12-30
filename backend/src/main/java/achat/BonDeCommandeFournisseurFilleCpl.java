package achat;

import api.annotation.ApjChamp;

public class BonDeCommandeFournisseurFilleCpl extends BonDeCommandeFournisseurFille {

    @ApjChamp
    private String produitlib;
    @ApjChamp
    private String unitelib;
    @ApjChamp
    private Double remisemontant;
    @ApjChamp
    private Double montantht;
    @ApjChamp
    private Double montanttva;
    @ApjChamp
    private Double montantttc;

    public BonDeCommandeFournisseurFilleCpl() throws Exception {
        setNomTable("APJ_BC_FOURNISSEUR_FILLE_CPL");
    }

    public String getProduitlib() {
        return produitlib;
    }

    public void setProduitlib(String produitlib) {
        this.produitlib = produitlib;
    }

    public String getUnitelib() {
        return unitelib;
    }

    public void setUnitelib(String unitelib) {
        this.unitelib = unitelib;
    }

    public Double getRemisemontant() {
        return remisemontant;
    }

    public void setRemisemontant(Double remisemontant) {
        this.remisemontant = remisemontant;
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
}
