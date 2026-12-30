package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "types-magasin", lecture = TypeMagasinLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"})
public class TypeMagasin extends TypeReference {

    public TypeMagasin() {
        super("TYPEMAGASIN");
    }

    @Override
    protected String getPrefixeSequence() {
        return "TYPMG";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_TYPEMAGASIN";
    }
}
