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
        nom = "demandes-achat",
        lecture = DemandeAchatLib.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class DemandeAchat extends ClassMere {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "fournisseurs", filtre = TypeFiltre.SELECT)
    private String fournisseur;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String remarque;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datelimite;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "categories", filtre = TypeFiltre.SELECT)
    private String idcategorie;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String idobjet;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String service;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String idprovenance;

    public DemandeAchat() throws Exception {
        setNomTable("DMDACHAT");
        setLiaisonFille("idmere");
        setNomClasseFille("achat.DemandeAchatFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("DMD", "GETSEQ_DMDACHAT");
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
        return new String[]{"id", "fournisseur", "remarque"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, fournisseur, remarque};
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

    public String getFournisseur() {
        return fournisseur;
    }

    public void setFournisseur(String fournisseur) {
        this.fournisseur = fournisseur;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public Date getDatelimite() {
        return datelimite;
    }

    public void setDatelimite(Date datelimite) {
        this.datelimite = datelimite;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public String getIdcategorie() {
        return idcategorie;
    }

    public void setIdcategorie(String idcategorie) {
        this.idcategorie = idcategorie;
    }

    public String getIdobjet() {
        return idobjet;
    }

    public void setIdobjet(String idobjet) {
        this.idobjet = idobjet;
    }

    public String getService() {
        return service;
    }

    public void setService(String service) {
        this.service = service;
    }

    public String getIdprovenance() {
        return idprovenance;
    }

    public void setIdprovenance(String idprovenance) {
        this.idprovenance = idprovenance;
    }
}
