package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "unites", lecture = UniteLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class Unite extends TypeReference {

    private Integer actif;

    public Unite() {
        super("AS_UNITE");
    }

    @Override
    protected String getPrefixeSequence() {
        return "UNT";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_UNITE";
    }

    public Integer getActif() {
        return actif;
    }

    public void setActif(Integer actif) {
        this.actif = actif;
    }
}
