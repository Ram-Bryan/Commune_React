package commune;

import commune.api.annotation.ApjChamp;

public class ResidenceLib extends Residence {
    @ApjChamp
    private String nom;
    @ApjChamp
    private String prenom;
    @ApjChamp
    private String personne;
    @ApjChamp
    private String logementlib;
    @ApjChamp(lookup = "fokontany")
    private String idfokontany;
    @ApjChamp
    private String fokontanylib;
    @ApjChamp(lookup = "communes")
    private String idcommune;
    @ApjChamp
    private String communelib;
    @ApjChamp
    private double longitude;
    @ApjChamp
    private double latitude;
    @ApjChamp
    private String typeactelib;

    public ResidenceLib() throws Exception {
        this.setNomTable("residence_lib");
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getPrenom() {
        return prenom;
    }

    public void setPrenom(String prenom) {
        this.prenom = prenom;
    }

    public String getPersonne() {
        return personne;
    }

    public void setPersonne(String personne) {
        this.personne = personne;
    }

    public String getLogementlib() {
        return logementlib;
    }

    public void setLogementlib(String logementlib) {
        this.logementlib = logementlib;
    }

    public String getIdfokontany() {
        return idfokontany;
    }

    public void setIdfokontany(String idfokontany) {
        this.idfokontany = idfokontany;
    }

    public String getFokontanylib() {
        return fokontanylib;
    }

    public void setFokontanylib(String fokontanylib) {
        this.fokontanylib = fokontanylib;
    }

    public String getIdcommune() {
        return idcommune;
    }

    public void setIdcommune(String idcommune) {
        this.idcommune = idcommune;
    }

    public String getCommunelib() {
        return communelib;
    }

    public void setCommunelib(String communelib) {
        this.communelib = communelib;
    }

    public double getLongitude() {
        return longitude;
    }

    public void setLongitude(double longitude) {
        this.longitude = longitude;
    }

    public double getLatitude() {
        return latitude;
    }

    public void setLatitude(double latitude) {
        this.latitude = latitude;
    }

    public String getTypeactelib() {
        return typeactelib;
    }

    public void setTypeactelib(String typeactelib) {
        this.typeactelib = typeactelib;
    }

}
