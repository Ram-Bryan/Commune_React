package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "types-magasin", recherche = "val", libelles = {"val"})
public class TypeMagasinLib extends TypeReferenceLib {

    public TypeMagasinLib() {
        super("APJ_TYPEMAGASIN_LIB");
    }
}
