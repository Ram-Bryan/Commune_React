package referentiel;

import api.annotation.ApjChamp;
import api.registre.TypeFiltre;

public class TarifProduitLib extends TarifProduit {

    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String idingredientlib;
    @ApjChamp
    private String unitelib;
    @ApjChamp
    private String idmagasinlib;

    public TarifProduitLib() {
        setNomTable("APJ_TARIF_PRODUIT_LIB");
    }

    public String getIdingredientlib() {
        return idingredientlib;
    }

    public void setIdingredientlib(String idingredientlib) {
        this.idingredientlib = idingredientlib;
    }

    public String getUnitelib() {
        return unitelib;
    }

    public void setUnitelib(String unitelib) {
        this.unitelib = unitelib;
    }

    public String getIdmagasinlib() {
        return idmagasinlib;
    }

    public void setIdmagasinlib(String idmagasinlib) {
        this.idmagasinlib = idmagasinlib;
    }
}
