package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "unites", recherche = "val", libelles = {"val"})
public class UniteLib extends TypeReferenceLib {

    public UniteLib() {
        super("APJ_AS_UNITE_LIB");
    }
}
