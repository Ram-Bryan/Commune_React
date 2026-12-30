package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "unites", lecture = UniteLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class Unite extends TypeReference {

    private int actif;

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

    public int getActif() {
        return actif;
    }

    public void setActif(int actif) {
        this.actif = actif;
    }
}
