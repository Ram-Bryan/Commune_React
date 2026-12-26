package commune;

import commune.api.annotation.ApjLookup;

@ApjLookup(
        nom = "personnes",
        recherche = "nomcomplet",
        libelles = {"nomcomplet", "prenom", "nom"},
        valeur = "id")
public class PersonneLib extends Personne {
    private String nomcomplet;
    private String sexelib;
    private String statutlib;
    private String idlogement;
    private String logementlib;
    private double longitude;
    private double latitude;
    private String idfokontany;
    private String fokontanylib;
    private String idcommune;
    private String communelib;

    public PersonneLib() throws Exception {
        this.setNomTable("personne_lib");
    }

    public String getNomcomplet() {
        return nomcomplet;
    }

    public void setNomcomplet(String nomcomplet) {
        this.nomcomplet = nomcomplet;
    }

    public String getSexelib() {
        return sexelib;
    }

    public void setSexelib(String sexelib) {
        this.sexelib = sexelib;
    }

    public String getStatutlib() {
        return statutlib;
    }

    public void setStatutlib(String statutlib) {
        this.statutlib = statutlib;
    }

    public String getIdlogement() {
        return idlogement;
    }

    public void setIdlogement(String idlogement) {
        this.idlogement = idlogement;
    }

    public String getLogementlib() {
        return logementlib;
    }

    public void setLogementlib(String logementlib) {
        this.logementlib = logementlib;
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

}
