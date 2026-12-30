package vente;

import bean.ClassMere;

import java.sql.Connection;
import java.sql.Date;

public class BonDeLivraisonClient extends ClassMere {

    private String id;
    private String remarque;
    private String idvente;
    private String idbc;
    private Date daty;
    private String magasin;
    private String idorigine;
    private String idclient;
    private String description;
    private String vehicule;
    private String chauffeur;

    public BonDeLivraisonClient() throws Exception {
        setNomTable("AS_BONDELIVRAISON_CLIENT");
        setLiaisonFille("numbl");
        setNomClasseFille("vente.BonDeLivraisonClientFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BLC", "GETSEQ_BL_CLIENT");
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
    public String[] getMotCles() {
        return new String[]{"id", "idvente", "idclient"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idvente, idclient};
    }

    @Override
    public String getLiaisonFille() {
        return "numbl";
    }

    @Override
    public String getNomClasseFille() {
        return "vente.BonDeLivraisonClientFille";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public String getIdvente() {
        return idvente;
    }

    public void setIdvente(String idvente) {
        this.idvente = idvente;
    }

    public String getIdbc() {
        return idbc;
    }

    public void setIdbc(String idbc) {
        this.idbc = idbc;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getMagasin() {
        return magasin;
    }

    public void setMagasin(String magasin) {
        this.magasin = magasin;
    }

    public String getIdorigine() {
        return idorigine;
    }

    public void setIdorigine(String idorigine) {
        this.idorigine = idorigine;
    }

    public String getIdclient() {
        return idclient;
    }

    public void setIdclient(String idclient) {
        this.idclient = idclient;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getVehicule() {
        return vehicule;
    }

    public void setVehicule(String vehicule) {
        this.vehicule = vehicule;
    }

    public String getChauffeur() {
        return chauffeur;
    }

    public void setChauffeur(String chauffeur) {
        this.chauffeur = chauffeur;
    }
}
