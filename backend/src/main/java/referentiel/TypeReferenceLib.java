package referentiel;

import bean.TypeObjet;

public abstract class TypeReferenceLib extends TypeObjet {

    protected TypeReferenceLib(String nomTable) {
        super();
        setNomTable(nomTable);
    }
}
