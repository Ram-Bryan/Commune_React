package commune;

import commune.api.annotation.ApjChamp;
import commune.api.registre.TypeFiltre;

public class LogementLib extends Logement {
    @ApjChamp
    private String fokontanylib;

    @ApjChamp(lookup = "communes")
    private String idcommune;

    @ApjChamp
    private String communelib;

    @ApjChamp(tri = true, filtre = TypeFiltre.NOMBRE)
    private int nombrepersonnes;

    public LogementLib() throws Exception {
        this.setNomTable("logement_lib");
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

    public int getNombrepersonnes() {
        return nombrepersonnes;
    }

    public void setNombrepersonnes(int nombrepersonnes) {
        this.nombrepersonnes = nombrepersonnes;
    }

}
