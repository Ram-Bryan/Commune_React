package commune.api.registre;

public final class LookupDefinition {
    public final String nom;
    public final String classeModele;
    public final String champRecherche;
    public final String[] champsLibelle;
    public final String champValeur;

    public LookupDefinition(String nom, String classeModele, String champRecherche,
            String[] champsLibelle, String champValeur) {
        this.nom = nom;
        this.classeModele = classeModele;
        this.champRecherche = champRecherche;
        this.champsLibelle = champsLibelle;
        this.champValeur = champValeur;
    }
}
