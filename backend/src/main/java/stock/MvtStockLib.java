package stock;

import api.annotation.ApjChamp;

public class MvtStockLib extends MvtStock {

    @ApjChamp
    private String idmagasinlib;
    @ApjChamp
    private String idventelib;
    @ApjChamp
    private String idtypemvstocklib;
    @ApjChamp
    private String etatlib;
    @ApjChamp
    private Double montantentree;
    @ApjChamp
    private Double montantsortie;

    public MvtStockLib() throws Exception {
        setNomTable("APJ_MVTSTOCK_LIB");
    }

    public String getIdmagasinlib() {
        return idmagasinlib;
    }

    public void setIdmagasinlib(String idmagasinlib) {
        this.idmagasinlib = idmagasinlib;
    }

    public String getIdventelib() {
        return idventelib;
    }

    public void setIdventelib(String idventelib) {
        this.idventelib = idventelib;
    }

    public String getIdtypemvstocklib() {
        return idtypemvstocklib;
    }

    public void setIdtypemvstocklib(String idtypemvstocklib) {
        this.idtypemvstocklib = idtypemvstocklib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }

    public Double getMontantentree() {
        return montantentree;
    }

    public void setMontantentree(Double montantentree) {
        this.montantentree = montantentree;
    }

    public Double getMontantsortie() {
        return montantsortie;
    }

    public void setMontantsortie(Double montantsortie) {
        this.montantsortie = montantsortie;
    }
}
