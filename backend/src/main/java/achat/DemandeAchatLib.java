package achat;

import api.annotation.ApjChamp;

public class DemandeAchatLib extends DemandeAchat {

    @ApjChamp
    private String fournisseurlib;
    @ApjChamp
    private String idmagasinlib;
    @ApjChamp
    private String idcategorielib;
    @ApjChamp
    private String etatlib;

    public DemandeAchatLib() throws Exception {
        setNomTable("APJ_DMDACHAT_LIB");
    }

    public String getFournisseurlib() {
        return fournisseurlib;
    }

    public void setFournisseurlib(String fournisseurlib) {
        this.fournisseurlib = fournisseurlib;
    }

    public String getIdmagasinlib() {
        return idmagasinlib;
    }

    public void setIdmagasinlib(String idmagasinlib) {
        this.idmagasinlib = idmagasinlib;
    }

    public String getIdcategorielib() {
        return idcategorielib;
    }

    public void setIdcategorielib(String idcategorielib) {
        this.idcategorielib = idcategorielib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }
}
