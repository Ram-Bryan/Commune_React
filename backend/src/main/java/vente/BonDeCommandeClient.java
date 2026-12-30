package vente;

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
        nom = "bons-commande-client",
        lecture = BonDeCommandeClientCpl.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class BonDeCommandeClient extends ClassMere {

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
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "clients", filtre = TypeFiltre.SELECT)
    private String idclient;
    @ApjChamp(ecriture = true, longueurMax = 500, filtre = TypeFiltre.TEXTE)
    private String reference;
    private String iddevise;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datebesoin;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String idproforma;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.SELECT)
    private int modelivraison;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datelivraison;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String lieulivraison;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double fraislivraison;
    @ApjChamp(ecriture = true, longueurMax = 100, filtre = TypeFiltre.TEXTE)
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

    public int getModelivraison() {
        return modelivraison;
    }

    public void setModelivraison(int modelivraison) {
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

    public double getFraislivraison() {
        return fraislivraison;
    }

    public void setFraislivraison(double fraislivraison) {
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
