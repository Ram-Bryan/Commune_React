package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "types-fournisseur", lecture = TypeFournisseurLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class TypeFournisseur extends TypeReference {

    public TypeFournisseur() {
        super("TYPEFOURNISSEUR");
    }

    @Override
    protected String getPrefixeSequence() {
        return "TYPFR";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_TYPEFOURNISSEUR";
    }
}
