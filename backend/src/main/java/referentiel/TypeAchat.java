package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "types-achat", lecture = TypeAchatLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class TypeAchat extends TypeReference {

    private int actif;

    public TypeAchat() {
        super("TYPEACHAT");
    }

    @Override
    protected String getPrefixeSequence() {
        return "TACH";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_TYPEACHAT";
    }

    public int getActif() {
        return actif;
    }

    public void setActif(int actif) {
        this.actif = actif;
    }
}
