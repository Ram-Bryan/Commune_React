package vente;

import api.annotation.ApjChamp;
import api.registre.TypeFiltre;

public class EquivalenceVenteLib extends EquivalenceVente {

    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String idproduit1lib;
    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String idproduit2lib;

    public EquivalenceVenteLib() {
        setNomTable("APJ_EQUIVALENCEVENTE_LIB");
    }

    public String getIdproduit1lib() {
        return idproduit1lib;
    }

    public void setIdproduit1lib(String idproduit1lib) {
        this.idproduit1lib = idproduit1lib;
    }

    public String getIdproduit2lib() {
        return idproduit2lib;
    }

    public void setIdproduit2lib(String idproduit2lib) {
        this.idproduit2lib = idproduit2lib;
    }
}
