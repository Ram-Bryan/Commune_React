package achat;

import bean.ClassMere;
import api.annotation.ApjAction;
import api.annotation.ApjActions;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeAction;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(
        nom = "factures-fournisseur",
        lecture = FactureFournisseurCpl.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class FactureFournisseur extends ClassMere {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "fournisseurs", filtre = TypeFiltre.SELECT)
    private String idfournisseur;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "modes-paiement", filtre = TypeFiltre.SELECT)
    private String idmodepaiement;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, longueurMax = 400, filtre = TypeFiltre.TEXTE)
    private String designation;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date dateecheancepaiement;
    @ApjChamp(ecriture = true, longueurMax = 255, filtre = TypeFiltre.TEXTE)
    private String reference;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "bons-commande-fournisseur")
    private String idbc;
    private String devise;
    private Double taux;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    private String iddevise;
    private Integer estprevu;
    private Date datyprevu;
    @ApjChamp(ecriture = true, longueurMax = 255, filtre = TypeFiltre.TEXTE)
    private String numero;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "types-achat", filtre = TypeFiltre.SELECT)
    private String typeachat;
    private String idtypefacture;
    private String idobjet;
    private String idref;
    private String iddmdachat;
    private String idfactureprincipale;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String service;
    private String typefacturefournisseur;
    private Double echeancefacture;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;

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

    public double getRemise() {
        return remise;
    }

    public void setRemise(double remise) {
        this.remise = remise;
    }
}
