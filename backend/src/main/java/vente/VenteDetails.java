package vente;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjLookup;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "vente-lignes", lecture = VenteDetailsLib.class, exposee = false)
@ApjLookup(nom = "lignes-vente", recherche = "idproduit",
        libelles = {"idproduit"}, valeur = "id",
        contexte = {"idvente"}, valeurs = {"idproduit", "unite", "qte"})
public class VenteDetails extends ClassFille {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp
    private String idvente;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits")
    private String idproduit;
    private String idorigine;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double qte;
    private String iddevise;
    private double tauxdechange;
    @ApjChamp(ecriture = true, longueurMax = 250)
    private String designation;
    private String compte;
    @ApjChamp
    private String idbcfille;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "unites")
    private String unite;
    private double poids;
    private double ristourne;
    private String idprevision;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double pu;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double tva;
    private double puachat;
    private double puvente;
    @ApjChamp
    private double purevient;
    private String idremise;
    private double remisemontant;
    private String photo;
    private double qte_tmp;
    private String reference;
    private double montant;
    private double remisearbiochem;
    private double ristournearbiochem;

    public VenteDetails() throws Exception {
        setNomTable("VENTE_DETAILS");
        setNomClasseMere("vente.Vente");
        setLiaisonMere("idvente");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("VTD", "GETSEQ_VENTE_DETAILS");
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
        return "idvente";
    }

    @Override
    public String getNomClasseMere() {
        return "vente.Vente";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdvente() {
        return idvente;
    }

    public void setIdvente(String idvente) {
        this.idvente = idvente;
    }

    public String getIdproduit() {
        return idproduit;
    }

    public void setIdproduit(String idproduit) {
        this.idproduit = idproduit;
    }

    public String getIdorigine() {
        return idorigine;
    }

    public void setIdorigine(String idorigine) {
        this.idorigine = idorigine;
    }

    public double getQte() {
        return qte;
    }

    public void setQte(double qte) {
        this.qte = qte;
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

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getCompte() {
        return compte;
    }

    public void setCompte(String compte) {
        this.compte = compte;
    }

    public String getIdbcfille() {
        return idbcfille;
    }

    public void setIdbcfille(String idbcfille) {
        this.idbcfille = idbcfille;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public double getPoids() {
        return poids;
    }

    public void setPoids(double poids) {
        this.poids = poids;
    }

    public double getRistourne() {
        return ristourne;
    }

    public void setRistourne(double ristourne) {
        this.ristourne = ristourne;
    }

    public String getIdprevision() {
        return idprevision;
    }

    public void setIdprevision(String idprevision) {
        this.idprevision = idprevision;
    }

    public double getPu() {
        return pu;
    }

    public void setPu(double pu) {
        this.pu = pu;
    }

    public double getRemise() {
        return remise;
    }

    public void setRemise(double remise) {
        this.remise = remise;
    }

    public double getTva() {
        return tva;
    }

    public void setTva(double tva) {
        this.tva = tva;
    }

    public double getPuachat() {
        return puachat;
    }

    public void setPuachat(double puachat) {
        this.puachat = puachat;
    }

    public double getPuvente() {
        return puvente;
    }

    public void setPuvente(double puvente) {
        this.puvente = puvente;
    }

    public double getPurevient() {
        return purevient;
    }

    public void setPurevient(double purevient) {
        this.purevient = purevient;
    }

    public String getIdremise() {
        return idremise;
    }

    public void setIdremise(String idremise) {
        this.idremise = idremise;
    }

    public double getRemisemontant() {
        return remisemontant;
    }

    public void setRemisemontant(double remisemontant) {
        this.remisemontant = remisemontant;
    }

    public String getPhoto() {
        return photo;
    }

    public void setPhoto(String photo) {
        this.photo = photo;
    }

    public double getQte_tmp() {
        return qte_tmp;
    }

    public void setQte_tmp(double qte_tmp) {
        this.qte_tmp = qte_tmp;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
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
