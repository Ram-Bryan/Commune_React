package vente;

import api.annotation.ApjChamp;
import api.annotation.ApjLookup;

@ApjLookup(nom = "bons-commande-client", recherche = "numerobc",
        libelles = {"numerobc", "id"}, valeur = "id")
public class BonDeCommandeClientCpl extends BonDeCommandeClient {

    @ApjChamp
    private String etatlib;
    @ApjChamp
    private String modepaiementlib;
    @ApjChamp
    private String idclientlib;
    @ApjChamp
    private String idmagasinlib;
    @ApjChamp
    private String modelivraisonlib;

    public BonDeCommandeClientCpl() throws Exception {
        setNomTable("APJ_BC_CLIENT_CPL");
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }

    public String getModepaiementlib() {
        return modepaiementlib;
    }

    public void setModepaiementlib(String modepaiementlib) {
        this.modepaiementlib = modepaiementlib;
    }

    public String getIdclientlib() {
        return idclientlib;
    }

    public void setIdclientlib(String idclientlib) {
        this.idclientlib = idclientlib;
    }

    public String getIdmagasinlib() {
        return idmagasinlib;
    }

    public void setIdmagasinlib(String idmagasinlib) {
        this.idmagasinlib = idmagasinlib;
    }

    public String getModelivraisonlib() {
        return modelivraisonlib;
    }

    public void setModelivraisonlib(String modelivraisonlib) {
        this.modelivraisonlib = modelivraisonlib;
    }
}
