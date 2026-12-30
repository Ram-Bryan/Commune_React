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
    private double montant;
    @ApjChamp
    private double montantremise;
    @ApjChamp
    private double montantht;
    @ApjChamp
    private double montanttva;
    @ApjChamp
    private double montantttc;
    @ApjChamp
    private double montantrevient;
    @ApjChamp
    private double margebrute;
    @ApjChamp
    private double reste;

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

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }

    public double getMontantremise() {
        return montantremise;
    }

    public void setMontantremise(double montantremise) {
        this.montantremise = montantremise;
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

    public double getMontantrevient() {
        return montantrevient;
    }

    public void setMontantrevient(double montantrevient) {
        this.montantrevient = montantrevient;
    }

    public double getMargebrute() {
        return margebrute;
    }

    public void setMargebrute(double margebrute) {
        this.margebrute = margebrute;
    }

    public double getReste() {
        return reste;
    }

    public void setReste(double reste) {
        this.reste = reste;
    }
}
