package commune;


public class LogementLib extends Logement {
    private String fokontanylib;
    private String idcommune;
    private String communelib;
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
