package vente;

import api.annotation.ApjChamp;

public class BonDeCommandeClientFilleCpl extends BonDeCommandeClientFille {

    @ApjChamp
    private String libelleproduit;
    @ApjChamp
    private String unitelib;
    @ApjChamp
    private Double qtelivre;
    @ApjChamp
    private Double qtenonlivre;

    public BonDeCommandeClientFilleCpl() throws Exception {
        setNomTable("APJ_BC_CLIENT_FILLE_CPL");
    }

    public String getLibelleproduit() {
        return libelleproduit;
    }

    public void setLibelleproduit(String libelleproduit) {
        this.libelleproduit = libelleproduit;
    }

    public String getUnitelib() {
        return unitelib;
    }

    public void setUnitelib(String unitelib) {
        this.unitelib = unitelib;
    }

    public Double getQtelivre() {
        return qtelivre;
    }

    public void setQtelivre(Double qtelivre) {
        this.qtelivre = qtelivre;
    }

    public Double getQtenonlivre() {
        return qtenonlivre;
    }

    public void setQtenonlivre(Double qtenonlivre) {
        this.qtenonlivre = qtenonlivre;
    }
}
