package stock;

import api.annotation.ApjChamp;

public class StockEngageFilleLib extends StockEngageFille {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private String idunite;
    @ApjChamp
    private String idunitelib;

    public StockEngageFilleLib() throws Exception {
        setNomTable("APJ_STOCK_ENGAGE_FILLE_LIB");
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
}
