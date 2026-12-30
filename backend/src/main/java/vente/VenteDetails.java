package vente;

import bean.ClassFille;
import api.annotation.ApjLookup;

import java.sql.Connection;

@ApjLookup(nom = "lignes-vente", recherche = "idproduit",
        libelles = {"idproduit"}, valeur = "id",
        contexte = {"idvente"}, valeurs = {"idproduit", "unite", "qte"})
public class VenteDetails extends ClassFille {

    private String id;
    private String idvente;
    private String idproduit;
    private String idorigine;
    private Double qte;
    private String iddevise;
    private Double tauxdechange;
    private String designation;
    private String compte;
    private String idbcfille;
    private String unite;
    private Double poids;
    private Double ristourne;
    private String idprevision;
    private Double pu;
    private Double remise;
    private Double tva;
    private Double puachat;
    private Double puvente;
    private Double purevient;
    private String idremise;
    private Double remisemontant;
    private String photo;
    private Double qte_tmp;
    private String reference;
    private Double montant;
    private Double remisearbiochem;
    private Double ristournearbiochem;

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

    public Double getQte() {
        return qte;
    }

    public void setQte(Double qte) {
        this.qte = qte;
    }

    public String getIddevise() {
        return iddevise;
    }

    public void setIddevise(String iddevise) {
        this.iddevise = iddevise;
    }

    public Double getTauxdechange() {
        return tauxdechange;
    }

    public void setTauxdechange(Double tauxdechange) {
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

    public Double getPoids() {
        return poids;
    }

    public void setPoids(Double poids) {
        this.poids = poids;
    }

    public Double getRistourne() {
        return ristourne;
    }

    public void setRistourne(Double ristourne) {
        this.ristourne = ristourne;
    }

    public String getIdprevision() {
        return idprevision;
    }

    public void setIdprevision(String idprevision) {
        this.idprevision = idprevision;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public Double getRemise() {
        return remise;
    }

    public void setRemise(Double remise) {
        this.remise = remise;
    }

    public Double getTva() {
        return tva;
    }

    public void setTva(Double tva) {
        this.tva = tva;
    }

    public Double getPuachat() {
        return puachat;
    }

    public void setPuachat(Double puachat) {
        this.puachat = puachat;
    }

    public Double getPuvente() {
        return puvente;
    }

    public void setPuvente(Double puvente) {
        this.puvente = puvente;
    }

    public Double getPurevient() {
        return purevient;
    }

    public void setPurevient(Double purevient) {
        this.purevient = purevient;
    }

    public String getIdremise() {
        return idremise;
    }

    public void setIdremise(String idremise) {
        this.idremise = idremise;
    }

    public Double getRemisemontant() {
        return remisemontant;
    }

    public void setRemisemontant(Double remisemontant) {
        this.remisemontant = remisemontant;
    }

    public String getPhoto() {
        return photo;
    }

    public void setPhoto(String photo) {
        this.photo = photo;
    }

    public Double getQte_tmp() {
        return qte_tmp;
    }

    public void setQte_tmp(Double qte_tmp) {
        this.qte_tmp = qte_tmp;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public Double getMontant() {
        return montant;
    }

    public void setMontant(Double montant) {
        this.montant = montant;
    }

    public Double getRemisearbiochem() {
        return remisearbiochem;
    }

    public void setRemisearbiochem(Double remisearbiochem) {
        this.remisearbiochem = remisearbiochem;
    }

    public Double getRistournearbiochem() {
        return ristournearbiochem;
    }

    public void setRistournearbiochem(Double ristournearbiochem) {
        this.ristournearbiochem = ristournearbiochem;
    }
}
