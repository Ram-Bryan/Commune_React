package api.registre;

public final class ActionRessource {
    public final String nom;
    public final TypeAction type;
    public final boolean publiee;

    public ActionRessource(String nom, TypeAction type) {
        this(nom, type, true);
    }

    public ActionRessource(String nom, TypeAction type, boolean publiee) {
        this.nom = nom;
        this.type = type;
        this.publiee = publiee;
    }
}
