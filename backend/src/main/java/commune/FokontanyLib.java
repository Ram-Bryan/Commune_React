package commune;

import commune.api.annotation.ApjChamp;

public class FokontanyLib extends Fokontany {
    @ApjChamp
    private String communelib;

    @ApjChamp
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
