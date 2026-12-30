package stock;

import api.annotation.ApjChamp;

public class TransfertStockCpl extends TransfertStock {

    @ApjChamp
    private String idmagasindepartlib;
    @ApjChamp
    private String idmagasinarrivelib;
    @ApjChamp
    private String etatlib;
    @ApjChamp
    private double montantquantite;

    public TransfertStockCpl() throws Exception {
        setNomTable("APJ_TRANSFERTSTOCK_CPL");
    }

    public String getIdmagasindepartlib() {
        return idmagasindepartlib;
    }

    public void setIdmagasindepartlib(String idmagasindepartlib) {
        this.idmagasindepartlib = idmagasindepartlib;
    }

    public String getIdmagasinarrivelib() {
        return idmagasinarrivelib;
    }

    public void setIdmagasinarrivelib(String idmagasinarrivelib) {
        this.idmagasinarrivelib = idmagasinarrivelib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }

    public double getMontantquantite() {
        return montantquantite;
    }

    public void setMontantquantite(double montantquantite) {
        this.montantquantite = montantquantite;
    }
}
