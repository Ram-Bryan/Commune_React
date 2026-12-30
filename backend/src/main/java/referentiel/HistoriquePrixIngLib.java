package referentiel;

import api.annotation.ApjChamp;
import api.registre.TypeFiltre;

public class HistoriquePrixIngLib extends HistoriquePrixIng {

    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String idingredientslib;

    public HistoriquePrixIngLib() {
        setNomTable("APJ_HISTORIQUEPUING_LIB");
    }

    public String getIdingredientslib() {
        return idingredientslib;
    }

    public void setIdingredientslib(String idingredientslib) {
        this.idingredientslib = idingredientslib;
    }
}
