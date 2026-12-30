package referentiel;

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
