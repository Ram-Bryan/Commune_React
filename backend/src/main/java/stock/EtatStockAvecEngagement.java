package stock;

import api.annotation.ApjRessource;

@ApjRessource(nom = "etat-stock-avec-engagement", lectureSeule = true)
public class EtatStockAvecEngagement extends EtatStock {

    public EtatStockAvecEngagement() {
        setNomTable("APJ_ETATSTOCK_ING_ENG");
    }
}
