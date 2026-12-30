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
    private double montantentree;
    @ApjChamp
    private double montantsortie;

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

    public double getMontantentree() {
        return montantentree;
    }

    public void setMontantentree(double montantentree) {
        this.montantentree = montantentree;
    }

    public double getMontantsortie() {
        return montantsortie;
    }

    public void setMontantsortie(double montantsortie) {
        this.montantsortie = montantsortie;
    }
}
