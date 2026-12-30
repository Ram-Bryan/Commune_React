package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "types-achat", recherche = "val", libelles = {"val"})
public class TypeAchatLib extends TypeReferenceLib {

    public TypeAchatLib() {
        super("APJ_TYPEACHAT_LIB");
    }
}
