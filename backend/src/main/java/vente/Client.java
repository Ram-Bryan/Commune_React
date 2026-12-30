package vente;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "clients", lecture = ClientLib.class, lectureSeule = true)
public class Client extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(tri = true, filtre = TypeFiltre.TEXTE)
    private String nom;

    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String telephone;

    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String mail;

    @ApjChamp
    private String adresse;

    private String remarque;
    private String compte;
    private String compteauxiliaire;
    private String idtypeclient;
    private String idprovince;
    private Double echeance;
    private String telfixe;
    private String nif;
    private String stat;
    private String carte;
    private Date datecarte;
    private Double taxe;
    private String codeclient;
    private Integer estactif;
    private String quittance;
    private String whatsapp;
    private String idmodepaiement;
    private String idpoint;
    private String niveau;
    private Date dateecheancepaiement;
    private String societemere;
    private String idecheancepaiement;
    private Integer actif;
    private String bdc;
    private String demande;
    private String frequence;
    private Double seuil;

    @ApjChamp(lookup = "personnes")
    private String idpersonne;

    public Client() {
        setNomTable("CLIENT");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("CLI", "GETSEQ_CLIENT");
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
        return new String[]{"id", "nom", "codeclient", "telephone"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, nom, codeclient, telephone};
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

    public String getTelephone() {
        return telephone;
    }

    public void setTelephone(String telephone) {
        this.telephone = telephone;
    }

    public String getMail() {
        return mail;
    }

    public void setMail(String mail) {
        this.mail = mail;
    }

    public String getAdresse() {
        return adresse;
    }

    public void setAdresse(String adresse) {
        this.adresse = adresse;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public String getCompte() {
        return compte;
    }

    public void setCompte(String compte) {
        this.compte = compte;
    }

    public String getCompteauxiliaire() {
        return compteauxiliaire;
    }

    public void setCompteauxiliaire(String compteauxiliaire) {
        this.compteauxiliaire = compteauxiliaire;
    }

    public String getIdtypeclient() {
        return idtypeclient;
    }

    public void setIdtypeclient(String idtypeclient) {
        this.idtypeclient = idtypeclient;
    }

    public String getIdprovince() {
        return idprovince;
    }

    public void setIdprovince(String idprovince) {
        this.idprovince = idprovince;
    }

    public Double getEcheance() {
        return echeance;
    }

    public void setEcheance(Double echeance) {
        this.echeance = echeance;
    }

    public String getTelfixe() {
        return telfixe;
    }

    public void setTelfixe(String telfixe) {
        this.telfixe = telfixe;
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

    public String getCarte() {
        return carte;
    }

    public void setCarte(String carte) {
        this.carte = carte;
    }

    public Date getDatecarte() {
        return datecarte;
    }

    public void setDatecarte(Date datecarte) {
        this.datecarte = datecarte;
    }

    public Double getTaxe() {
        return taxe;
    }

    public void setTaxe(Double taxe) {
        this.taxe = taxe;
    }

    public String getCodeclient() {
        return codeclient;
    }

    public void setCodeclient(String codeclient) {
        this.codeclient = codeclient;
    }

    public Integer getEstactif() {
        return estactif;
    }

    public void setEstactif(Integer estactif) {
        this.estactif = estactif;
    }

    public String getQuittance() {
        return quittance;
    }

    public void setQuittance(String quittance) {
        this.quittance = quittance;
    }

    public String getWhatsapp() {
        return whatsapp;
    }

    public void setWhatsapp(String whatsapp) {
        this.whatsapp = whatsapp;
    }

    public String getIdmodepaiement() {
        return idmodepaiement;
    }

    public void setIdmodepaiement(String idmodepaiement) {
        this.idmodepaiement = idmodepaiement;
    }

    public String getIdpoint() {
        return idpoint;
    }

    public void setIdpoint(String idpoint) {
        this.idpoint = idpoint;
    }

    public String getNiveau() {
        return niveau;
    }

    public void setNiveau(String niveau) {
        this.niveau = niveau;
    }

    public Date getDateecheancepaiement() {
        return dateecheancepaiement;
    }

    public void setDateecheancepaiement(Date dateecheancepaiement) {
        this.dateecheancepaiement = dateecheancepaiement;
    }

    public String getSocietemere() {
        return societemere;
    }

    public void setSocietemere(String societemere) {
        this.societemere = societemere;
    }

    public String getIdecheancepaiement() {
        return idecheancepaiement;
    }

    public void setIdecheancepaiement(String idecheancepaiement) {
        this.idecheancepaiement = idecheancepaiement;
    }

    public Integer getActif() {
        return actif;
    }

    public void setActif(Integer actif) {
        this.actif = actif;
    }

    public String getBdc() {
        return bdc;
    }

    public void setBdc(String bdc) {
        this.bdc = bdc;
    }

    public String getDemande() {
        return demande;
    }

    public void setDemande(String demande) {
        this.demande = demande;
    }

    public String getFrequence() {
        return frequence;
    }

    public void setFrequence(String frequence) {
        this.frequence = frequence;
    }

    public Double getSeuil() {
        return seuil;
    }

    public void setSeuil(Double seuil) {
        this.seuil = seuil;
    }

    public String getIdpersonne() {
        return idpersonne;
    }

    public void setIdpersonne(String idpersonne) {
        this.idpersonne = idpersonne;
    }
}
