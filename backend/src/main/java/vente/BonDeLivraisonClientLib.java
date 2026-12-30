package vente;

import api.annotation.ApjLookup;

@ApjLookup(nom = "bons-livraison-client", recherche = "id",
        libelles = {"id"}, valeur = "id")
public class BonDeLivraisonClientLib extends BonDeLivraisonClient {

    public BonDeLivraisonClientLib() throws Exception {
        setNomTable("AS_BONDELIVRAISON_CLIENT_CPL");
    }
}
