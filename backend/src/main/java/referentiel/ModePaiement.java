package referentiel;

import api.annotation.ApjRessource;

@ApjRessource(nom = "modes-paiement", lecture = ModePaiementLib.class,
        champsLectureSupplementaires = {"id", "val", "desce"},
        lectureSeule = true)
public class ModePaiement extends TypeReference {

    public ModePaiement() {
        super("MODEPAIEMENT");
    }

    @Override
    protected String getPrefixeSequence() {
        return "MPAI";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_MODEPAIEMENT";
    }
}
