package referentiel;

public class TypeAchat extends TypeReference {

    private Integer actif;

    public TypeAchat() {
        super("TYPEACHAT");
    }

    @Override
    protected String getPrefixeSequence() {
        return "TACH";
    }

    @Override
    protected String getFonctionSequence() {
        return "GETSEQ_TYPEACHAT";
    }

    public Integer getActif() {
        return actif;
    }

    public void setActif(Integer actif) {
        this.actif = actif;
    }
}
