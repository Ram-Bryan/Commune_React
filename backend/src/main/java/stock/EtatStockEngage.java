package stock;

import api.annotation.ApjRessource;

@ApjRessource(nom = "etat-stock-engage")
public class EtatStockEngage extends EtatStock {

    public EtatStockEngage() {
        setNomTable("APJ_ETATSTOCK_ENGAGE");
    }
}
