package achat;

import api.annotation.ApjChamp;

/** Projection de la vue AS_BONDECOMMANDE_CPL_RECEPT. */
public class BonDeCommandeFournisseurReceptionCpl extends BonDeCommandeFournisseurFille {
    @ApjChamp
    private double qtelivrer;
    @ApjChamp
    private double qtefacturer;

    public BonDeCommandeFournisseurReceptionCpl() throws Exception {
        setNomTable("AS_BONDECOMMANDE_CPL_RECEPT");
    }

    public double getQtelivrer() { return qtelivrer; }
    public void setQtelivrer(double valeur) { qtelivrer = valeur; }
    public double getQtefacturer() { return qtefacturer; }
    public void setQtefacturer(double valeur) { qtefacturer = valeur; }
}
