package stock;

import api.annotation.ApjChamp;

public class StockEngageLib extends StockEngage {

    @ApjChamp
    private String idmagasinlib;
    @ApjChamp
    private String idventelib;
    @ApjChamp
    private String idtypemvstocklib;
    @ApjChamp
    private String etatlib;

    public StockEngageLib() throws Exception {
        setNomTable("APJ_STOCK_ENGAGE_LIB");
    }

    public String getIdmagasinlib() {
        return idmagasinlib;
    }

    public void setIdmagasinlib(String idmagasinlib) {
        this.idmagasinlib = idmagasinlib;
    }

    public String getIdventelib() {
        return idventelib;
    }

    public void setIdventelib(String idventelib) {
        this.idventelib = idventelib;
    }

    public String getIdtypemvstocklib() {
        return idtypemvstocklib;
    }

    public void setIdtypemvstocklib(String idtypemvstocklib) {
        this.idtypemvstocklib = idtypemvstocklib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }
}
