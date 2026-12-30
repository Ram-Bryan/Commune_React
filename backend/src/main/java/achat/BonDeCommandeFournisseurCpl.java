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
    private Double montantht;
    @ApjChamp
    private Double montanttva;
    @ApjChamp
    private Double montantttc;
    @ApjChamp
    private Integer nb;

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

    public Double getMontantht() {
        return montantht;
    }

    public void setMontantht(Double montantht) {
        this.montantht = montantht;
    }

    public Double getMontanttva() {
        return montanttva;
    }

    public void setMontanttva(Double montanttva) {
        this.montanttva = montanttva;
    }

    public Double getMontantttc() {
        return montantttc;
    }

    public void setMontantttc(Double montantttc) {
        this.montantttc = montantttc;
    }

    public Integer getNb() {
        return nb;
    }

    public void setNb(Integer nb) {
        this.nb = nb;
    }
}
