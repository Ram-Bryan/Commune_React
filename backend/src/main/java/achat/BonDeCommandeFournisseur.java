package achat;

import bean.ClassMere;

import java.sql.Connection;
import java.sql.Date;

public class BonDeCommandeFournisseur extends ClassMere {

    private String id;
    private Date daty;
    private String remarque;
    private String designation;
    private String modepaiement;
    private String fournisseur;
    private String reference;
    private String iddevise;
    private String idmagasin;
    private Date datelimite;
    private String service;
    private String iddmdachat;
    private String refproforma;
    private Double remise;

    public BonDeCommandeFournisseur() throws Exception {
        setNomTable("AS_BONDECOMMANDE");
        setLiaisonFille("idbc");
        setNomClasseFille("achat.BonDeCommandeFournisseurFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BC", "GETSEQ_AS_BONDECOMMANDE");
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
        return new String[]{"id", "fournisseur", "reference"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, fournisseur, reference};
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

    public String getFournisseur() {
        return fournisseur;
    }

    public void setFournisseur(String fournisseur) {
        this.fournisseur = fournisseur;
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

    public Date getDatelimite() {
        return datelimite;
    }

    public void setDatelimite(Date datelimite) {
        this.datelimite = datelimite;
    }

    public String getService() {
        return service;
    }

    public void setService(String service) {
        this.service = service;
    }

    public String getIddmdachat() {
        return iddmdachat;
    }

    public void setIddmdachat(String iddmdachat) {
        this.iddmdachat = iddmdachat;
    }

    public String getRefproforma() {
        return refproforma;
    }

    public void setRefproforma(String refproforma) {
        this.refproforma = refproforma;
    }

    public Double getRemise() {
        return remise;
    }

    public void setRemise(Double remise) {
        this.remise = remise;
    }
}
