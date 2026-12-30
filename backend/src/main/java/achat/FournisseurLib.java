package achat;

import api.annotation.ApjLookup;

@ApjLookup(nom = "fournisseurs", recherche = "nom",
        libelles = {"nom"}, valeur = "id")
public class FournisseurLib extends Fournisseur {

    public FournisseurLib() {
        setNomTable("APJ_FOURNISSEUR_LIB");
    }
}
