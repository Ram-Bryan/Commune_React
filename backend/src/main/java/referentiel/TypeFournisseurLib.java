package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "types-fournisseur", recherche = "val", libelles = {"val"})
public class TypeFournisseurLib extends TypeReferenceLib {

    public TypeFournisseurLib() {
        super("APJ_TYPEFOURNISSEUR_LIB");
    }
}
