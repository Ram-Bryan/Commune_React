package achat;

import bean.ClassFille;

import java.sql.Connection;

public class DemandeAchatFille extends ClassFille {

    private String id;
    private String idmere;
    private String idproduit;
    private String designation;
    private Double quantite;
    private Double pu;
    private Double tva;
    private Double qtestock;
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

    public Double getQuantite() {
        return quantite;
    }

    public void setQuantite(Double quantite) {
        this.quantite = quantite;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public Double getTva() {
        return tva;
    }

    public void setTva(Double tva) {
        this.tva = tva;
    }

    public Double getQtestock() {
        return qtestock;
    }

    public void setQtestock(Double qtestock) {
        this.qtestock = qtestock;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }
}
