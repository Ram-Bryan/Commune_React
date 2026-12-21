package commune;


public class FokontanyLib extends Fokontany {
    private String communelib;
    private int nombrelogements;

    public FokontanyLib() throws Exception {
        this.setNomTable("fokontany_lib");
    }

    public String getCommunelib() {
        return communelib;
    }

    public void setCommunelib(String communelib) {
        this.communelib = communelib;
    }

    public int getNombrelogements() {
        return nombrelogements;
    }

    public void setNombrelogements(int nombrelogements) {
        this.nombrelogements = nombrelogements;
    }

}
