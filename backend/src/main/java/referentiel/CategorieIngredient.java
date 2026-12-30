package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "categories", lecture = CategorieIngredientLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class CategorieIngredient extends TypeReference {

    private int estachat;
    private int actif;

    public CategorieIngredient() {
        super("CATEGORIEINGREDIENT");
    }

    @Override
    protected String getPrefixeSequence() {
        return "CATING";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_CATEGING";
    }

    public int getEstachat() {
        return estachat;
    }

    public void setEstachat(int estachat) {
        this.estachat = estachat;
    }

    public int getActif() {
        return actif;
    }

    public void setActif(int actif) {
        this.actif = actif;
    }
}
