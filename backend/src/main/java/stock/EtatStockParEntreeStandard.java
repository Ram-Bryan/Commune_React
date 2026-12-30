package stock;

import api.annotation.ApjRessource;

@ApjRessource(nom = "etat-stock-par-entree-standard", lectureSeule = true)
public class EtatStockParEntreeStandard extends EtatStock {

    public EtatStockParEntreeStandard() {
        setNomTable("APJ_ETATSTOCK_ENTREE_STD");
    }
}
