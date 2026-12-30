package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "typestock", recherche = "val", libelles = {"val"})
public class TypeStockLib extends TypeReferenceLib {

    public TypeStockLib() {
        super("APJ_TYPESTOCK_LIB");
    }
}
