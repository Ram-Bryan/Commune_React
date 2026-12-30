package vente;

import api.annotation.ApjChamp;
import api.annotation.ApjLookup;

@ApjLookup(nom = "ventes", recherche = "designation",
        libelles = {"designation", "id"}, valeur = "id",
        valeurs = {"idmagasin", "idclient"})
public class VenteLib extends Vente {

    @ApjChamp
    private String idmagasinlib;
    @ApjChamp
    private String idclientlib;
    @ApjChamp
    private String modepaiementlib;
    @ApjChamp
    private String modelivraisonlib;
    @ApjChamp
    private String etatlib;
    @ApjChamp
    private Double montant;
    @ApjChamp
    private Double montantremise;
    @ApjChamp
    private Double montantht;
    @ApjChamp
    private Double montanttva;
    @ApjChamp
    private Double montantttc;
    @ApjChamp
    private Double montantrevient;
    @ApjChamp
    private Double margebrute;
    @ApjChamp
    private Double reste;

    public VenteLib() throws Exception {
        setNomTable("APJ_VENTE_LIB");
    }

    public String getIdmagasinlib() {
        return idmagasinlib;
    }

    public void setIdmagasinlib(String idmagasinlib) {
        this.idmagasinlib = idmagasinlib;
    }

    public String getIdclientlib() {
        return idclientlib;
    }

    public void setIdclientlib(String idclientlib) {
        this.idclientlib = idclientlib;
    }

    public String getModepaiementlib() {
        return modepaiementlib;
    }

    public void setModepaiementlib(String modepaiementlib) {
        this.modepaiementlib = modepaiementlib;
    }

    public String getModelivraisonlib() {
        return modelivraisonlib;
    }

    public void setModelivraisonlib(String modelivraisonlib) {
        this.modelivraisonlib = modelivraisonlib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }

    public Double getMontant() {
        return montant;
    }

    public void setMontant(Double montant) {
        this.montant = montant;
    }

    public Double getMontantremise() {
        return montantremise;
    }

    public void setMontantremise(Double montantremise) {
        this.montantremise = montantremise;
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

    public Double getMontantrevient() {
        return montantrevient;
    }

    public void setMontantrevient(Double montantrevient) {
        this.montantrevient = montantrevient;
    }

    public Double getMargebrute() {
        return margebrute;
    }

    public void setMargebrute(Double margebrute) {
        this.margebrute = margebrute;
    }

    public Double getReste() {
        return reste;
    }

    public void setReste(Double reste) {
        this.reste = reste;
    }
}
