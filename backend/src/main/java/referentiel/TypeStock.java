package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "types-stock", lecture = TypeStockLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class TypeStock extends TypeReference {

    public TypeStock() {
        super("TYPESTOCK");
    }

    @Override
    protected String getPrefixeSequence() {
        return "TST";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_TYPESTOCK";
    }
}
