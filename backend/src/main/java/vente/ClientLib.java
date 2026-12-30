package vente;

import api.annotation.ApjLookup;

@ApjLookup(nom = "clients", recherche = "nom",
        libelles = {"nom"}, valeur = "id")
public class ClientLib extends Client {

    public ClientLib() {
        setNomTable("APJ_CLIENT_LIB");
    }
}
