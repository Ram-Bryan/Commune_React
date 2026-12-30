package referentiel;

import bean.TypeObjet;

import java.sql.Connection;

abstract class TypeReference extends TypeObjet {

    protected TypeReference(String nomTable) {
        setNomTable(nomTable);
    }

    protected abstract String getPrefixeSequence();

    protected abstract String getFonctionSequence();

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk(getPrefixeSequence(), getFonctionSequence());
        setId(makePK(c));
    }
}
