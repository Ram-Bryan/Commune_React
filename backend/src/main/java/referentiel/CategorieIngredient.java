package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "categories", lecture = CategorieIngredientLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class CategorieIngredient extends TypeReference {

    private Integer estachat;
    private Integer actif;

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

    public Integer getEstachat() {
        return estachat;
    }

    public void setEstachat(Integer estachat) {
        this.estachat = estachat;
    }

    public Integer getActif() {
        return actif;
    }

    public void setActif(Integer actif) {
        this.actif = actif;
    }
}
