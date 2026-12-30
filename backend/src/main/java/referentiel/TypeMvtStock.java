package referentiel;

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
