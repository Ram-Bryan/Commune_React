package stock;

import api.annotation.ApjChamp;
import api.annotation.ApjLookup;

@ApjLookup(nom = "magasins", recherche = "val",
        libelles = {"val"}, valeur = "id")
public class MagasinLib extends Magasin {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private String idtypemagasinlib;

    public MagasinLib() {
        setNomTable("APJ_MAGASIN_LIB");
    }

    public String getIdproduitlib() {
        return idproduitlib;
    }

    public void setIdproduitlib(String idproduitlib) {
        this.idproduitlib = idproduitlib;
    }

    public String getIdtypemagasinlib() {
        return idtypemagasinlib;
    }

    public void setIdtypemagasinlib(String idtypemagasinlib) {
        this.idtypemagasinlib = idtypemagasinlib;
    }
}
