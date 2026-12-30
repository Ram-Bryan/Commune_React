package api.registre;

import java.util.LinkedHashMap;

public final class RessourceDefinition {
    public final String nom;
    public final String classeModele;
    public final String classeLecture;
    public final boolean exposee;
    public final boolean lectureSeule;
    public final String[] champsLecture;
    public final ChampEcriture[] champsEcriture;
    public final String[] champsTri;
    public final LinkedHashMap<String, FiltreDefinition> filtres;
    public final RelationLiee[] relations;
    public final String detailEnfant;
    public final String liaisonDetail;
    public final LinkedHashMap<String, ActionRessource> actions;
    /** Liste unifiée des champs techniques exposée par les métadonnées. */
    public final ChampDefinition[] champs;

    public RessourceDefinition(String nom, String classeModele, String classeLecture,
            boolean exposee, boolean lectureSeule, String[] champsLecture,
            ChampEcriture[] champsEcriture, String[] champsTri,
            FiltreDefinition[] filtres, RelationLiee[] relations,
            String detailEnfant, String liaisonDetail, ActionRessource[] actions,
            ChampDefinition[] champs) {
        this.nom = nom;
        this.classeModele = classeModele;
        this.classeLecture = classeLecture;
        this.exposee = exposee;
        this.lectureSeule = lectureSeule;
        this.champsLecture = champsLecture;
        this.champsEcriture = champsEcriture;
        this.champsTri = champsTri;
        this.filtres = creerMapFiltres(filtres);
        this.relations = relations == null ? new RelationLiee[0] : relations;
        this.detailEnfant = detailEnfant;
        this.liaisonDetail = liaisonDetail;
        this.actions = creerMapActions(actions);
        this.champs = champs == null ? new ChampDefinition[0] : champs;
    }

    private static LinkedHashMap<String, FiltreDefinition> creerMapFiltres(
            FiltreDefinition[] filtres) {
        LinkedHashMap<String, FiltreDefinition> map =
                new LinkedHashMap<String, FiltreDefinition>();
        if (filtres != null) {
            for (int i = 0; i < filtres.length; i++) {
                map.put(filtres[i].nom, filtres[i]);
            }
        }
        return map;
    }

    private static LinkedHashMap<String, ActionRessource> creerMapActions(
            ActionRessource[] actions) {
        LinkedHashMap<String, ActionRessource> map =
                new LinkedHashMap<String, ActionRessource>();
        if (actions != null) {
            for (int i = 0; i < actions.length; i++) {
                map.put(actions[i].nom, actions[i]);
            }
        }
        return map;
    }
}
