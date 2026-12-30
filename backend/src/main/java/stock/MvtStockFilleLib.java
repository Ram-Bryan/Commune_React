package stock;

import api.annotation.ApjChamp;

public class MvtStockFilleLib extends MvtStockFille {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private String idunite;
    @ApjChamp
    private String idunitelib;
    @ApjChamp
    private double montant;

    public MvtStockFilleLib() throws Exception {
        setNomTable("APJ_MVTSTOCKFILLE_LIB");
    }

    public String getIdproduitlib() {
        return idproduitlib;
    }

    public void setIdproduitlib(String idproduitlib) {
        this.idproduitlib = idproduitlib;
    }

    public String getIdunite() {
        return idunite;
    }

    public void setIdunite(String idunite) {
        this.idunite = idunite;
    }

    public String getIdunitelib() {
        return idunitelib;
    }

    public void setIdunitelib(String idunitelib) {
        this.idunitelib = idunitelib;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }
}
