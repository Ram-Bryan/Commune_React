package achat;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "bon-livraison-fournisseur-lignes", lecture = BonDeLivraisonFournisseurFilleCpl.class, exposee = false)
public class BonDeLivraisonFournisseurFille extends ClassFille {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits")
    private String produit;
    @ApjChamp
    private String numbl;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double quantite;
    @ApjChamp
    private String iddetailsfacturefournisseur;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "unites")
    private String unite;
    @ApjChamp(ecriture = true, longueurMax = 50,
            lookup = "lignes-bons-commande-fournisseur", filtre = TypeFiltre.SELECT)
    private String idbc_fille;
    @ApjChamp
    private String idfacturefournisseur;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double pu;
    @ApjChamp(ecriture = true, longueurMax = 100)
    private String designation;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double tauxdechange;

    public BonDeLivraisonFournisseurFille() throws Exception {
        setNomTable("AS_BONDELIVRAISON_FILLE");
        setNomClasseMere("achat.BonDeLivraisonFournisseur");
        setLiaisonMere("numbl");
    }

    @Override
    public String getNomClasseMere() {
        return "achat.BonDeLivraisonFournisseur";
    }

    @Override
    public String getLiaisonMere() {
        return "numbl";
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BLF", "GETSEQ_AS_BONDELIVRAISON_FILLE");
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

    public String getNumbl() {
        return numbl;
    }

    public void setNumbl(String numbl) {
        this.numbl = numbl;
    }

    public double getQuantite() {
        return quantite;
    }

    public void setQuantite(double quantite) {
        this.quantite = quantite;
    }

    public String getIddetailsfacturefournisseur() {
        return iddetailsfacturefournisseur;
    }

    public void setIddetailsfacturefournisseur(String iddetailsfacturefournisseur) {
        this.iddetailsfacturefournisseur = iddetailsfacturefournisseur;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public String getIdbc_fille() {
        return idbc_fille;
    }

    public void setIdbc_fille(String idbc_fille) {
        this.idbc_fille = idbc_fille;
    }

    public String getIdfacturefournisseur() {
        return idfacturefournisseur;
    }

    public void setIdfacturefournisseur(String idfacturefournisseur) {
        this.idfacturefournisseur = idfacturefournisseur;
    }

    public double getPu() {
        return pu;
    }

    public void setPu(double pu) {
        this.pu = pu;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public double getTauxdechange() {
        return tauxdechange;
    }

    public void setTauxdechange(double tauxdechange) {
        this.tauxdechange = tauxdechange;
    }
}
