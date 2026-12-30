package achat;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "demande-achat-lignes", lecture = DemandeAchatFilleLib.class, exposee = false)
public class DemandeAchatFille extends ClassFille {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp
    private String idmere;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits")
    private String idproduit;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String designation;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double quantite;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double pu;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double tva;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double qtestock;
    @ApjChamp(ecriture = true, longueurMax = 500)
    private String reference;

    public DemandeAchatFille() throws Exception {
        setNomTable("DMDACHATFILLE");
        setNomClasseMere("achat.DemandeAchat");
        setLiaisonMere("idmere");
    }

    @Override
    public String getNomClasseMere() {
        return "achat.DemandeAchat";
    }

    @Override
    public String getLiaisonMere() {
        return "idmere";
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("DMDAF", "GETSEQ_DMDACHATFILLE");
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

    public String getIdmere() {
        return idmere;
    }

    public void setIdmere(String idmere) {
        this.idmere = idmere;
    }

    public String getIdproduit() {
        return idproduit;
    }

    public void setIdproduit(String idproduit) {
        this.idproduit = idproduit;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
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

    public double getTva() {
        return tva;
    }

    public void setTva(double tva) {
        this.tva = tva;
    }

    public double getQtestock() {
        return qtestock;
    }

    public void setQtestock(double qtestock) {
        this.qtestock = qtestock;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }
}
