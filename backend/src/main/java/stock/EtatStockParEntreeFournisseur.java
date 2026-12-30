package stock;

import api.annotation.ApjRessource;

@ApjRessource(nom = "etat-stock-par-entree-fournisseur", lectureSeule = true)
public class EtatStockParEntreeFournisseur extends EtatStockParEntree {

    public EtatStockParEntreeFournisseur() {
        setNomTable("APJ_ETATSTOCK_ENTREE_FRNS");
    }
}
