package achat;

import api.annotation.ApjChamp;
import api.annotation.ApjLookup;

@ApjLookup(nom = "factures-fournisseur", recherche = "numero",
        libelles = {"numero", "id"}, valeur = "id")
public class FactureFournisseurCpl extends FactureFournisseur {

    @ApjChamp
    private String idfournisseurlib;
    @ApjChamp
    private String idmodepaiementlib;
    @ApjChamp
    private String idmagasinlib;
    @ApjChamp
    private String typeachatlib;
    @ApjChamp
    private String etatlib;
    @ApjChamp
    private double montantht;
    @ApjChamp
    private double montanttva;
    @ApjChamp
    private double montantttc;

    public FactureFournisseurCpl() throws Exception {
        setNomTable("APJ_FACTUREFOURNISSEUR_CPL");
    }

    public String getIdfournisseurlib() {
        return idfournisseurlib;
    }

    public void setIdfournisseurlib(String idfournisseurlib) {
        this.idfournisseurlib = idfournisseurlib;
    }

    public String getIdmodepaiementlib() {
        return idmodepaiementlib;
    }

    public void setIdmodepaiementlib(String idmodepaiementlib) {
        this.idmodepaiementlib = idmodepaiementlib;
    }

    public String getIdmagasinlib() {
        return idmagasinlib;
    }

    public void setIdmagasinlib(String idmagasinlib) {
        this.idmagasinlib = idmagasinlib;
    }

    public String getTypeachatlib() {
        return typeachatlib;
    }

    public void setTypeachatlib(String typeachatlib) {
        this.typeachatlib = typeachatlib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }

    public double getMontantht() {
        return montantht;
    }

    public void setMontantht(double montantht) {
        this.montantht = montantht;
    }

    public double getMontanttva() {
        return montanttva;
    }

    public void setMontanttva(double montanttva) {
        this.montanttva = montanttva;
    }

    public double getMontantttc() {
        return montantttc;
    }

    public void setMontantttc(double montantttc) {
        this.montantttc = montantttc;
    }
}
