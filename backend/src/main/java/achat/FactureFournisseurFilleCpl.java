package achat;

import api.annotation.ApjChamp;

public class FactureFournisseurFilleCpl extends FactureFournisseurFille {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private Double montant;
    @ApjChamp
    private Double montantremise;
    @ApjChamp
    private Double montantht;
    @ApjChamp
    private Double montanttva;
    @ApjChamp
    private Double montantttc;

    public FactureFournisseurFilleCpl() throws Exception {
        setNomTable("APJ_FACTUREFOURNISSEURFILLE_CPL");
    }

    public String getIdproduitlib() {
        return idproduitlib;
    }

    public void setIdproduitlib(String idproduitlib) {
        this.idproduitlib = idproduitlib;
    }

    public Double getMontant() {
        return montant;
    }

    public void setMontant(Double montant) {
        this.montant = montant;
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
}
