package vente;

import api.annotation.ApjLookup;

@ApjLookup(nom = "bons-livraison-client", recherche = "id",
        libelles = {"id"}, valeur = "id")
public class BonDeLivraisonClientLib extends BonDeLivraisonClient {

    public BonDeLivraisonClientLib() throws Exception {
        setNomTable("APJ_BL_CLIENT_CPL");
    }
}
