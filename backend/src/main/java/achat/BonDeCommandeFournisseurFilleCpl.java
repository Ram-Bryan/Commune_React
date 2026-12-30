package achat;

import api.annotation.ApjChamp;
import api.annotation.ApjLookup;

@ApjLookup(nom = "lignes-bons-commande-fournisseur", recherche = "produitlib",
        libelles = {"produitlib", "id"}, valeur = "id")
public class BonDeCommandeFournisseurFilleCpl extends BonDeCommandeFournisseurFille {

    @ApjChamp
    private String produitlib;
    @ApjChamp
    private String unitelib;
    @ApjChamp
    private double remisemontant;
    @ApjChamp
    private double montantht;
    @ApjChamp
    private double montanttva;
    @ApjChamp
    private double montantttc;

    public BonDeCommandeFournisseurFilleCpl() throws Exception {
        setNomTable("APJ_BC_FOURNISSEUR_FILLE_CPL");
    }

    public String getProduitlib() {
        return produitlib;
    }

    public void setProduitlib(String produitlib) {
        this.produitlib = produitlib;
    }

    public String getUnitelib() {
        return unitelib;
    }

    public void setUnitelib(String unitelib) {
        this.unitelib = unitelib;
    }

    public double getRemisemontant() {
        return remisemontant;
    }

    public void setRemisemontant(double remisemontant) {
        this.remisemontant = remisemontant;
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
