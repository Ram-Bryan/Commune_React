package api.registre;

public final class LookupDefinition {
    public final String nom;
    public final String classeModele;
    public final String champRecherche;
    public final String[] champsLibelle;
    public final String champValeur;
    public final String[] champsContexte;
    public final String[] champsValeurs;

    public LookupDefinition(String nom, String classeModele, String champRecherche,
            String[] champsLibelle, String champValeur, String[] champsContexte,
            String[] champsValeurs) {
        this.nom = nom;
        this.classeModele = classeModele;
        this.champRecherche = champRecherche;
        this.champsLibelle = champsLibelle;
        this.champValeur = champValeur;
        this.champsContexte = champsContexte == null
                ? new String[0] : champsContexte.clone();
        this.champsValeurs = champsValeurs == null
                ? new String[0] : champsValeurs.clone();
    }
}
