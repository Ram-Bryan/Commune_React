package vente;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "bon-commande-client-lignes", lecture = BonDeCommandeClientFilleCpl.class, exposee = false)
public class BonDeCommandeClientFille extends ClassFille {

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
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;
    private String iddevise;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "unites")
    private String unite;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String designation;
    private double ristourne;
    private double taux;
    private double remisearbiochem;
    private double ristournearbiochem;

    public BonDeCommandeClientFille() throws Exception {
        setNomTable("BONDECOMMANDE_CLIENT_FILLE");
        setNomClasseMere("vente.BonDeCommandeClient");
        setLiaisonMere("idbc");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BCCF", "GETSEQ_BC_CLIENT_FILLE");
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

    @Override
    public String getLiaisonMere() {
        return "idbc";
    }

    @Override
    public String getNomClasseMere() {
        return "vente.BonDeCommandeClient";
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

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public double getRistourne() {
        return ristourne;
    }

    public void setRistourne(double ristourne) {
        this.ristourne = ristourne;
    }

    public double getTaux() {
        return taux;
    }

    public void setTaux(double taux) {
        this.taux = taux;
    }

    public double getRemisearbiochem() {
        return remisearbiochem;
    }

    public void setRemisearbiochem(double remisearbiochem) {
        this.remisearbiochem = remisearbiochem;
    }

    public double getRistournearbiochem() {
        return ristournearbiochem;
    }

    public void setRistournearbiochem(double ristournearbiochem) {
        this.ristournearbiochem = ristournearbiochem;
    }
}
