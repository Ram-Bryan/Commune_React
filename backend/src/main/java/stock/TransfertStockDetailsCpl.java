package stock;

import api.annotation.ApjChamp;

public class TransfertStockDetailsCpl extends TransfertStockDetails {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private String unite;
    @ApjChamp
    private double montant;

    public TransfertStockDetailsCpl() throws Exception {
        setNomTable("APJ_TRANSFERTSTOCKDETAILS_CPL");
    }

    public String getIdproduitlib() {
        return idproduitlib;
    }

    public void setIdproduitlib(String idproduitlib) {
        this.idproduitlib = idproduitlib;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }
}
