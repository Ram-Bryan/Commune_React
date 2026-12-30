package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "types-mvt-stock", recherche = "val", libelles = {"val"})
public class TypeMvtStockLib extends TypeReferenceLib {

    public TypeMvtStockLib() {
        super("APJ_TYPEMVTSTOCK_LIB");
    }
}
