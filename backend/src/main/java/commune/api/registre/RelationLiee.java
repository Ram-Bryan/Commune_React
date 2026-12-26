package commune.api.registre;

public final class RelationLiee {
    public final String nom;
    public final String classeModele;
    public final String[] champsLecture;
    public final String champLiaison;
    public final String apresWhere;

    public RelationLiee(String nom, String classeModele, String[] champsLecture,
            String champLiaison, String apresWhere) {
        this.nom = nom;
        this.classeModele = classeModele;
        this.champsLecture = champsLecture;
        this.champLiaison = champLiaison;
        this.apresWhere = apresWhere;
    }
}
