package commune.api.registre;

public final class FiltreDefinition {
    public final String nom;
    public final TypeFiltre type;

    public FiltreDefinition(String nom, TypeFiltre type) {
        this.nom = nom;
        this.type = type;
    }
}
