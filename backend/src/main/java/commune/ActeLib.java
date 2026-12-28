package commune;

import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjLookup;

@ApjLookup(
        nom = "actes",
        recherche = "typeactelib",
        libelles = {"designation", "typeactelib", "communelib", "demandeurlib"},
        valeur = "id")
public class ActeLib extends Acte {
    @ApjChamp
    private String typeactelib;

    @ApjChamp
    private String communelib;

    @ApjChamp
    private String demandeurlib;

    @ApjChamp
    private String etatlib;

    public ActeLib() throws Exception {
        this.setNomTable("acte_lib");
    }

    public String getTypeactelib() {
        return typeactelib;
    }

    public void setTypeactelib(String typeactelib) {
        this.typeactelib = typeactelib;
    }

    public String getCommunelib() {
        return communelib;
    }

    public void setCommunelib(String communelib) {
        this.communelib = communelib;
    }

    public String getDemandeurlib() {
        return demandeurlib;
    }

    public void setDemandeurlib(String demandeurlib) {
        this.demandeurlib = demandeurlib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }

}
