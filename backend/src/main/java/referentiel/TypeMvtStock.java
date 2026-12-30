package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "types-mvt-stock", lecture = TypeMvtStockLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class TypeMvtStock extends TypeReference {

    public TypeMvtStock() {
        super("TYPEMVTSTOCK");
    }

    @Override
    protected String getPrefixeSequence() {
        return "TPMVST";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_TYPEMVTSTOCK";
    }
}
