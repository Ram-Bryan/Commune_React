package commune.api.registre;

/**
 * Description technique d'un champ exposé par les métadonnées APJ.
 */
public final class ChampDefinition {
    public final String nom;
    public final String type;
    public final boolean lisible;
    public final boolean ecrivable;
    public final boolean obligatoire;
    public final boolean creationSeule;
    public final int longueurMax;
    public final boolean tri;
    public final TypeFiltre filtre;
    public final boolean virtuel;
    public final String lookup;
    public final String[] choix;

    public ChampDefinition(String nom, String type, boolean lisible, boolean ecrivable,
            boolean obligatoire, boolean creationSeule, int longueurMax, boolean tri,
            TypeFiltre filtre, boolean virtuel, String lookup, String[] choix) {
        this.nom = nom;
        this.type = type;
        this.lisible = lisible;
        this.ecrivable = ecrivable;
        this.obligatoire = obligatoire;
        this.creationSeule = creationSeule;
        this.longueurMax = longueurMax;
        this.tri = tri;
        this.filtre = filtre == null ? TypeFiltre.AUCUN : filtre;
        this.virtuel = virtuel;
        this.lookup = lookup == null || lookup.trim().isEmpty() ? null : lookup.trim();
        this.choix = choix == null || choix.length == 0 ? null : choix;
    }
}
