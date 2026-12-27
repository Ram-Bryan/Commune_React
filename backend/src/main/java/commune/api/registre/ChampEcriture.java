package commune.api.registre;

public final class ChampEcriture {
    public final String nom;
    public final boolean obligatoire;
    public final int longueurMax;
    public final boolean creationSeule;

    public ChampEcriture(String nom, boolean obligatoire, int longueurMax) {
        this(nom, obligatoire, longueurMax, false);
    }

    public ChampEcriture(String nom, boolean obligatoire, int longueurMax,
            boolean creationSeule) {
        this.nom = nom;
        this.obligatoire = obligatoire;
        this.longueurMax = longueurMax;
        this.creationSeule = creationSeule;
    }
}
