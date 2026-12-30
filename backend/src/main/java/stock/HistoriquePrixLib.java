package stock;

import api.annotation.ApjChamp;
import api.registre.TypeFiltre;

public class HistoriquePrixLib extends HistoriquePrix {

    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String produit;
    @ApjChamp
    private String etatlib;

    public HistoriquePrixLib() {
        setNomTable("APJ_HISTORIQUEPRIX_LIB");
    }

    public String getProduit() {
        return produit;
    }

    public void setProduit(String produit) {
        this.produit = produit;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }
}
