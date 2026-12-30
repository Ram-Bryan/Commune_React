package vente;

import bean.ClassMere;

import java.sql.Connection;
import java.sql.Date;

public class BonDeCommandeClient extends ClassMere {

    private String id;
    private Date daty;
    private String remarque;
    private String designation;
    private String modepaiement;
    private String idclient;
    private String reference;
    private String iddevise;
    private String idmagasin;
    private Date datebesoin;
    private String idproforma;
    private Integer modelivraison;
    private Date datelivraison;
    private String lieulivraison;
    private Double fraislivraison;
    private String numerobc;
    private String idrepresentant;

    public BonDeCommandeClient() throws Exception {
        setNomTable("BONDECOMMANDE_CLIENT");
        setLiaisonFille("idbc");
        setNomClasseFille("vente.BonDeCommandeClientFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BCC", "GETSEQ_BC_CLIENT");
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
        return new String[]{"id", "idclient", "reference", "numerobc"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idclient, reference, numerobc};
    }

    @Override
    public String getLiaisonFille() {
        return "idbc";
    }

    @Override
    public String getNomClasseFille() {
        return "vente.BonDeCommandeClientFille";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getModepaiement() {
        return modepaiement;
    }

    public void setModepaiement(String modepaiement) {
        this.modepaiement = modepaiement;
    }

    public String getIdclient() {
        return idclient;
    }

    public void setIdclient(String idclient) {
        this.idclient = idclient;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public String getIddevise() {
        return iddevise;
    }

    public void setIddevise(String iddevise) {
        this.iddevise = iddevise;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public Date getDatebesoin() {
        return datebesoin;
    }

    public void setDatebesoin(Date datebesoin) {
        this.datebesoin = datebesoin;
    }

    public String getIdproforma() {
        return idproforma;
    }

    public void setIdproforma(String idproforma) {
        this.idproforma = idproforma;
    }

    public Integer getModelivraison() {
        return modelivraison;
    }

    public void setModelivraison(Integer modelivraison) {
        this.modelivraison = modelivraison;
    }

    public Date getDatelivraison() {
        return datelivraison;
    }

    public void setDatelivraison(Date datelivraison) {
        this.datelivraison = datelivraison;
    }

    public String getLieulivraison() {
        return lieulivraison;
    }

    public void setLieulivraison(String lieulivraison) {
        this.lieulivraison = lieulivraison;
    }

    public Double getFraislivraison() {
        return fraislivraison;
    }

    public void setFraislivraison(Double fraislivraison) {
        this.fraislivraison = fraislivraison;
    }

    public String getNumerobc() {
        return numerobc;
    }

    public void setNumerobc(String numerobc) {
        this.numerobc = numerobc;
    }

    public String getIdrepresentant() {
        return idrepresentant;
    }

    public void setIdrepresentant(String idrepresentant) {
        this.idrepresentant = idrepresentant;
    }
}
