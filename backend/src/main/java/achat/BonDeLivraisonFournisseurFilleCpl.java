package achat;

import api.annotation.ApjChamp;

public class BonDeLivraisonFournisseurFilleCpl extends BonDeLivraisonFournisseurFille {

    @ApjChamp
    private String produitlib;
    @ApjChamp
    private String unitelib;
    @ApjChamp
    private Double montant;

    public BonDeLivraisonFournisseurFilleCpl() throws Exception {
        setNomTable("APJ_BL_FOURNISSEUR_FILLE_CPL");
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

    public Double getMontant() {
        return montant;
    }

    public void setMontant(Double montant) {
        this.montant = montant;
    }
}
