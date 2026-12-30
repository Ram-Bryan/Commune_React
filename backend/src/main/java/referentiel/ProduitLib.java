package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "produits", recherche = "libelle",
        libelles = {"libelle"}, valeur = "id")
public class ProduitLib extends Produit {

    public ProduitLib() {
        setNomTable("APJ_PRODUIT_LIB");
    }
}
