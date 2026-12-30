package referentiel;

import api.annotation.ApjLookup;

@ApjLookup(nom = "categories", recherche = "val", libelles = {"val"})
public class CategorieIngredientLib extends TypeReferenceLib {

    public CategorieIngredientLib() {
        super("APJ_CATEGORIEINGREDIENT_LIB");
    }
}
