package achat;

import bean.ClassMere;

import java.sql.Connection;
import java.sql.Date;

public class FactureFournisseur extends ClassMere {

    private String id;
    private String idfournisseur;
    private String idmodepaiement;
    private Date daty;
    private String designation;
    private Date dateecheancepaiement;
    private String reference;
    private String idbc;
    private String devise;
    private Double taux;
    private String idmagasin;
    private String iddevise;
    private Integer estprevu;
    private Date datyprevu;
    private String numero;
    private String typeachat;
    private String idtypefacture;
    private String idobjet;
    private String idref;
    private String iddmdachat;
    private String idfactureprincipale;
    private String service;
    private String typefacturefournisseur;
    private Double echeancefacture;
    private Double remise;

    public FactureFournisseur() throws Exception {
        setNomTable("FACTUREFOURNISSEUR");
        setLiaisonFille("idfacturefournisseur");
        setNomClasseFille("achat.FactureFournisseurFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("FF", "GETSEQ_FACTUREFOURNISSEUR");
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
        return new String[]{"id", "idfournisseur", "reference", "numero"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idfournisseur, reference, numero};
    }

    @Override
    public String getLiaisonFille() {
        return "idfacturefournisseur";
    }

    @Override
    public String getNomClasseFille() {
        return "achat.FactureFournisseurFille";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdfournisseur() {
        return idfournisseur;
    }

    public void setIdfournisseur(String idfournisseur) {
        this.idfournisseur = idfournisseur;
    }

    public String getIdmodepaiement() {
        return idmodepaiement;
    }

    public void setIdmodepaiement(String idmodepaiement) {
        this.idmodepaiement = idmodepaiement;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public Date getDateecheancepaiement() {
        return dateecheancepaiement;
    }

    public void setDateecheancepaiement(Date dateecheancepaiement) {
        this.dateecheancepaiement = dateecheancepaiement;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public String getIdbc() {
        return idbc;
    }

    public void setIdbc(String idbc) {
        this.idbc = idbc;
    }

    public String getDevise() {
        return devise;
    }

    public void setDevise(String devise) {
        this.devise = devise;
    }

    public Double getTaux() {
        return taux;
    }

    public void setTaux(Double taux) {
        this.taux = taux;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public String getIddevise() {
        return iddevise;
    }

    public void setIddevise(String iddevise) {
        this.iddevise = iddevise;
    }

    public Integer getEstprevu() {
        return estprevu;
    }

    public void setEstprevu(Integer estprevu) {
        this.estprevu = estprevu;
    }

    public Date getDatyprevu() {
        return datyprevu;
    }

    public void setDatyprevu(Date datyprevu) {
        this.datyprevu = datyprevu;
    }

    public String getNumero() {
        return numero;
    }

    public void setNumero(String numero) {
        this.numero = numero;
    }

    public String getTypeachat() {
        return typeachat;
    }

    public void setTypeachat(String typeachat) {
        this.typeachat = typeachat;
    }

    public String getIdtypefacture() {
        return idtypefacture;
    }

    public void setIdtypefacture(String idtypefacture) {
        this.idtypefacture = idtypefacture;
    }

    public String getIdobjet() {
        return idobjet;
    }

    public void setIdobjet(String idobjet) {
        this.idobjet = idobjet;
    }

    public String getIdref() {
        return idref;
    }

    public void setIdref(String idref) {
        this.idref = idref;
    }

    public String getIddmdachat() {
        return iddmdachat;
    }

    public void setIddmdachat(String iddmdachat) {
        this.iddmdachat = iddmdachat;
    }

    public String getIdfactureprincipale() {
        return idfactureprincipale;
    }

    public void setIdfactureprincipale(String idfactureprincipale) {
        this.idfactureprincipale = idfactureprincipale;
    }

    public String getService() {
        return service;
    }

    public void setService(String service) {
        this.service = service;
    }

    public String getTypefacturefournisseur() {
        return typefacturefournisseur;
    }

    public void setTypefacturefournisseur(String typefacturefournisseur) {
        this.typefacturefournisseur = typefacturefournisseur;
    }

    public Double getEcheancefacture() {
        return echeancefacture;
    }

    public void setEcheancefacture(Double echeancefacture) {
        this.echeancefacture = echeancefacture;
    }

    public Double getRemise() {
        return remise;
    }

    public void setRemise(Double remise) {
        this.remise = remise;
    }
}
