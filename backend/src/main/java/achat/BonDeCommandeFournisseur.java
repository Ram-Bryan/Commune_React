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
        nom = "bons-commande-fournisseur",
        lecture = BonDeCommandeFournisseurCpl.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class BonDeCommandeFournisseur extends ClassMere {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, longueurMax = 500)
    private String remarque;
    @ApjChamp(ecriture = true, longueurMax = 500, filtre = TypeFiltre.TEXTE)
    private String designation;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "modes-paiement", filtre = TypeFiltre.SELECT)
    private String modepaiement;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "fournisseurs", filtre = TypeFiltre.SELECT)
    private String fournisseur;
    @ApjChamp(ecriture = true, longueurMax = 500, filtre = TypeFiltre.TEXTE)
    private String reference;
    private String iddevise;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datelimite;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String service;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String iddmdachat;
    @ApjChamp(ecriture = true, longueurMax = 200)
    private String refproforma;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;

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

    public double getRemise() {
        return remise;
    }

    public void setRemise(double remise) {
        this.remise = remise;
    }
}
