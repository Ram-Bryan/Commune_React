package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "modes-paiement", recherche = "val", libelles = {"val"})
public class ModePaiementLib extends TypeReferenceLib {

    public ModePaiementLib() {
        super("APJ_MODEPAIEMENT_LIB");
    }
}
