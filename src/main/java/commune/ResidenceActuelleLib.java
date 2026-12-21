package commune;


public class ResidenceActuelleLib extends Residence {
    private String nom;
    private String prenom;
    private String personne;

    public ResidenceActuelleLib() throws Exception {
        this.setNomTable("residence_actuelle");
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

}
