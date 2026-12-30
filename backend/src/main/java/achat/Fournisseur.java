package achat;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "fournisseurs", lecture = FournisseurLib.class, lectureSeule = true)
public class Fournisseur extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(tri = true, filtre = TypeFiltre.TEXTE)
    private String nom;

    @ApjChamp
    private String nif;

    @ApjChamp
    private String stat;

    @ApjChamp
    private String adresse;

    @ApjChamp
    private String contact;

    @ApjChamp
    private String codepostal;

    private String compte;

    @ApjChamp(lookup = "types-fournisseur")
    private String idtypefournisseur;

    private String compteauxiliaire;

    @ApjChamp
    private Integer estactif;

    private Double echeance;
    private String devise;

    @ApjChamp
    private String mail;

    private String banque;

    public Fournisseur() {
        setNomTable("FOURNISSEUR");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("FRN", "GETSEQ_FOURNISSEUR");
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
        return new String[]{"id", "nom", "compte"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, nom, compte};
    }

    @Override
    public String getValColLibelle() {
        return nom;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getNif() {
        return nif;
    }

    public void setNif(String nif) {
        this.nif = nif;
    }

    public String getStat() {
        return stat;
    }

    public void setStat(String stat) {
        this.stat = stat;
    }

    public String getAdresse() {
        return adresse;
    }

    public void setAdresse(String adresse) {
        this.adresse = adresse;
    }

    public String getContact() {
        return contact;
    }

    public void setContact(String contact) {
        this.contact = contact;
    }

    public String getCodepostal() {
        return codepostal;
    }

    public void setCodepostal(String codepostal) {
        this.codepostal = codepostal;
    }

    public String getCompte() {
        return compte;
    }

    public void setCompte(String compte) {
        this.compte = compte;
    }

    public String getIdtypefournisseur() {
        return idtypefournisseur;
    }

    public void setIdtypefournisseur(String idtypefournisseur) {
        this.idtypefournisseur = idtypefournisseur;
    }

    public String getCompteauxiliaire() {
        return compteauxiliaire;
    }

    public void setCompteauxiliaire(String compteauxiliaire) {
        this.compteauxiliaire = compteauxiliaire;
    }

    public Integer getEstactif() {
        return estactif;
    }

    public void setEstactif(Integer estactif) {
        this.estactif = estactif;
    }

    public Double getEcheance() {
        return echeance;
    }

    public void setEcheance(Double echeance) {
        this.echeance = echeance;
    }

    public String getDevise() {
        return devise;
    }

    public void setDevise(String devise) {
        this.devise = devise;
    }

    public String getMail() {
        return mail;
    }

    public void setMail(String mail) {
        this.mail = mail;
    }

    public String getBanque() {
        return banque;
    }

    public void setBanque(String banque) {
        this.banque = banque;
    }
}
