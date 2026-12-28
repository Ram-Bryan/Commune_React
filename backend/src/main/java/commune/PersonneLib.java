package commune;

import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjLookup;

@ApjLookup(
        nom = "personnes",
        recherche = "nomcomplet",
        libelles = {"nomcomplet", "prenom", "nom"},
        valeur = "id")
public class PersonneLib extends Personne {
    @ApjChamp
    private String nomcomplet;

    @ApjChamp
    private String sexelib;

    @ApjChamp
    private String statutlib;

    @ApjChamp(lookup = "logements")
    private String idlogement;

    @ApjChamp
    private String logementlib;

    @ApjChamp
    private double longitude;

    @ApjChamp
    private double latitude;

    @ApjChamp(lookup = "fokontany")
    private String idfokontany;

    @ApjChamp
    private String fokontanylib;

    @ApjChamp(lookup = "communes")
    private String idcommune;

    @ApjChamp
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
