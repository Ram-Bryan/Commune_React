package referentiel;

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
