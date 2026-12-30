package stock;

import api.annotation.ApjRessource;

@ApjRessource(nom = "etat-stock-engage", lectureSeule = true)
public class EtatStockEngage extends EtatStock {

    public EtatStockEngage() {
        setNomTable("APJ_ETATSTOCK_ENGAGE");
    }
}
