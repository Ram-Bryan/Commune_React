package achat;

import api.annotation.ApjChamp;
import api.annotation.ApjLookup;

@ApjLookup(nom = "bons-commande-fournisseur", recherche = "reference",
        libelles = {"reference", "id"}, valeur = "id")
public class BonDeCommandeFournisseurCpl extends BonDeCommandeFournisseur {

    @ApjChamp
    private String etatlib;
    @ApjChamp
    private String modepaiementlib;
    @ApjChamp
    private String fournisseurlib;
    @ApjChamp
    private String idmagasinlib;
    @ApjChamp
    private double montantht;
    @ApjChamp
    private double montanttva;
    @ApjChamp
    private double montantttc;
    @ApjChamp
    private int nb;

    public BonDeCommandeFournisseurCpl() throws Exception {
        setNomTable("APJ_BC_FOURNISSEUR_CPL");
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

    public int getNb() {
        return nb;
    }

    public void setNb(int nb) {
        this.nb = nb;
    }
}
