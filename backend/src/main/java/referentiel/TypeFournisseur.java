package referentiel;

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
