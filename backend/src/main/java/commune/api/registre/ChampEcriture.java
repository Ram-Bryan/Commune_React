package commune.api.registre;

public final class ChampEcriture {
    public final String nom;
    public final boolean obligatoire;
    public final int longueurMax;

    public ChampEcriture(String nom, boolean obligatoire, int longueurMax) {
        this.nom = nom;
        this.obligatoire = obligatoire;
        this.longueurMax = longueurMax;
    }
}
