package achat;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "bon-commande-fournisseur-lignes", lecture = BonDeCommandeFournisseurFilleCpl.class, exposee = false)
public class BonDeCommandeFournisseurFille extends ClassFille {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits")
    private String produit;
    @ApjChamp
    private String idbc;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double quantite;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double pu;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double montant;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double tva;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "unites")
    private String unite;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;
    private String iddevise;
    private double tauxdechange;

    public BonDeCommandeFournisseurFille() throws Exception {
        setNomTable("AS_BONDECOMMANDE_FILLE");
        setNomClasseMere("achat.BonDeCommandeFournisseur");
        setLiaisonMere("idbc");
    }

    @Override
    public String getNomClasseMere() {
        return "achat.BonDeCommandeFournisseur";
    }

    @Override
    public String getLiaisonMere() {
        return "idbc";
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BCF", "GETSEQ_AS_BONDECOMMANDE_FILLE");
        setId(makePK(c));
    }

    @Override
    public String getTuppleID() {
        return id;
    }

    @Override
    public String getAttributIDName() {
        return "id";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getProduit() {
        return produit;
    }

    public void setProduit(String produit) {
        this.produit = produit;
    }

    public String getIdbc() {
        return idbc;
    }

    public void setIdbc(String idbc) {
        this.idbc = idbc;
    }

    public double getQuantite() {
        return quantite;
    }

    public void setQuantite(double quantite) {
        this.quantite = quantite;
    }

    public double getPu() {
        return pu;
    }

    public void setPu(double pu) {
        this.pu = pu;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }

    public double getTva() {
        return tva;
    }

    public void setTva(double tva) {
        this.tva = tva;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public double getRemise() {
        return remise;
    }

    public void setRemise(double remise) {
        this.remise = remise;
    }

    public String getIddevise() {
        return iddevise;
    }

    public void setIddevise(String iddevise) {
        this.iddevise = iddevise;
    }

    public double getTauxdechange() {
        return tauxdechange;
    }

    public void setTauxdechange(double tauxdechange) {
        this.tauxdechange = tauxdechange;
    }
}
