package achat;

import api.annotation.ApjChamp;
import api.annotation.ApjLookup;

@ApjLookup(nom = "bons-livraison-fournisseur", recherche = "id",
        libelles = {"id"}, valeur = "id")
public class BonDeLivraisonFournisseurLib extends BonDeLivraisonFournisseur {

    @ApjChamp
    private String magasinlib;
    @ApjChamp
    private String idfournisseurlib;
    @ApjChamp
    private String etatlib;

    public BonDeLivraisonFournisseurLib() throws Exception {
        setNomTable("APJ_BL_FOURNISSEUR_LIB");
    }

    public String getMagasinlib() {
        return magasinlib;
    }

    public void setMagasinlib(String magasinlib) {
        this.magasinlib = magasinlib;
    }

    public String getIdfournisseurlib() {
        return idfournisseurlib;
    }

    public void setIdfournisseurlib(String idfournisseurlib) {
        this.idfournisseurlib = idfournisseurlib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }
}
