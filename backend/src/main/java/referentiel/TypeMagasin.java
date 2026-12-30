package referentiel;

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
