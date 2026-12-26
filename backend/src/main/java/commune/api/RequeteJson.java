package commune.api;

import bean.ClassMAPTable;
import com.google.gson.JsonElement;
import com.google.gson.JsonNull;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Lecture typée d'un corps JSON à partir des champs déclarés au registre.
 *
 * Le type Java cible de chaque champ est lu sur le modèle APJ par réflexion.
 * Les valeurs sont ensuite transmises au modèle via {@code setValChamp}, afin
 * que les règles métier restent portées par les classes APJ.
 */
final class RequeteJson {

    private final JsonObject body;
    private final ApjRegistre.ChampEcriture[] specs;
    private final ClassMAPTable modele;
    private final LinkedHashMap<String, Object> valeurs =
            new LinkedHashMap<String, Object>();
    private final LinkedHashMap<String, List<String>> errors =
            new LinkedHashMap<String, List<String>>();

    RequeteJson(JsonObject body, ApjRegistre.ChampEcriture[] specs, ClassMAPTable modele) {
        this.body = body;
        this.specs = specs == null ? new ApjRegistre.ChampEcriture[0] : specs;
        this.modele = modele;
        verifierChampsInconnus();
        for (int i = 0; i < this.specs.length; i++) {
            ApjRegistre.ChampEcriture spec = this.specs[i];
            lireChamp(spec);
        }
    }

    String valeurTexte(String nom) {
        Object valeur = valeurs.get(nom);
        return valeur == null ? null : String.valueOf(valeur);
    }

    Object valeur(String nom) {
        return valeurs.get(nom);
    }

    boolean estNull(String nom) {
        return valeurs.get(nom) == null;
    }

    void verifier() throws ApiException {
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
    }

    void appliquer(ClassMAPTable cible) throws Exception {
        for (int i = 0; i < specs.length; i++) {
            ApjRegistre.ChampEcriture spec = specs[i];
            Object valeur = valeurs.get(spec.nom);
            if (valeur == null) {
                Field field = cible.getFieldByName(spec.nom);
                if (field != null && field.getType().isPrimitive()) {
                    continue;
                }
            }
            cible.setValChamp(spec.nom, valeur);
        }
    }

    /**
     * Réapplique les valeurs nulles déclarées après relecture du modèle.
     *
     * La transformation SQL du framework peut convertir certains nombres nuls
     * en zéro ; on restitue donc les champs optionnels explicitement laissés
     * vides par la requête.
     */
    void appliquerChampsNuls(ClassMAPTable cible) throws Exception {
        for (int i = 0; i < specs.length; i++) {
            ApjRegistre.ChampEcriture spec = specs[i];
            if (valeurs.get(spec.nom) != null) {
                continue;
            }
            Field field = cible.getFieldByName(spec.nom);
            if (field == null) {
                throw new IllegalStateException(
                        "Le champ APJ " + spec.nom + " est introuvable dans "
                                + cible.getClass().getName() + ".");
            }
            if (!field.getType().isPrimitive()) {
                cible.setValChamp(spec.nom, null);
            }
        }
    }

    static Object valeurChamp(ClassMAPTable modele, String champ) throws Exception {
        return modele.getValeur(champ);
    }

    static JsonObject versJson(ClassMAPTable modele, String[] champs) throws Exception {
        JsonObject json = new JsonObject();
        if (champs == null) {
            return json;
        }
        for (int i = 0; i < champs.length; i++) {
            String champ = champs[i];
            Object valeur = modele.getValeur(champ);
            json.add(champ, versElement(valeur));
        }
        return json;
    }

    private static JsonElement versElement(Object valeur) {
        if (valeur == null) {
            return JsonNull.INSTANCE;
        }
        if (valeur instanceof JsonElement) {
            return (JsonElement) valeur;
        }
        if (valeur instanceof String) {
            return new JsonPrimitive((String) valeur);
        }
        if (valeur instanceof Number) {
            return new JsonPrimitive((Number) valeur);
        }
        if (valeur instanceof Boolean) {
            return new JsonPrimitive((Boolean) valeur);
        }
        if (valeur instanceof Character) {
            return new JsonPrimitive((Character) valeur);
        }
        if (valeur instanceof Date) {
            return new JsonPrimitive(valeur.toString());
        }
        return new JsonPrimitive(String.valueOf(valeur));
    }

    static JsonObject sansChamp(JsonObject source, String champ) {
        JsonObject copie = new JsonObject();
        for (Map.Entry<String, JsonElement> entree : source.entrySet()) {
            if (!champ.equals(entree.getKey())) {
                copie.add(entree.getKey(), entree.getValue());
            }
        }
        return copie;
    }

    private void verifierChampsInconnus() {
        for (Map.Entry<String, JsonElement> entree : body.entrySet()) {
            if (!champDeclare(entree.getKey())) {
                ajouterErreur(entree.getKey(), "Champ non autorisé.");
            }
        }
    }

    private boolean champDeclare(String nom) {
        for (int i = 0; i < specs.length; i++) {
            if (specs[i].nom.equals(nom)) {
                return true;
            }
        }
        return false;
    }

    private void lireChamp(ApjRegistre.ChampEcriture spec) {
        Field field;
        try {
            field = modele.getFieldByName(spec.nom);
        } catch (Exception e) {
            throw new IllegalStateException(
                    "Impossible de lire les champs du modèle APJ " + modele.getClass().getName(), e);
        }
        if (field == null) {
            throw new IllegalStateException(
                    "Le champ APJ " + spec.nom + " est introuvable dans "
                            + modele.getClass().getName() + ".");
        }
        JsonElement element = body.get(spec.nom);
        if (element == null || element.isJsonNull()) {
            if (spec.obligatoire) {
                erreurObligatoire(spec.nom);
            }
            valeurs.put(spec.nom, null);
            return;
        }
        Object valeur = lireValeur(spec, field.getType(), element);
        valeurs.put(spec.nom, valeur);
    }

    private Object lireValeur(ApjRegistre.ChampEcriture spec, Class<?> type, JsonElement element) {
        if (type == String.class) {
            return lireChaine(spec, element);
        }
        if (type == int.class || type == Integer.class) {
            return lireEntier(spec, element, false);
        }
        if (type == long.class || type == Long.class) {
            return lireEntier(spec, element, true);
        }
        if (type == short.class || type == Short.class) {
            return lireEntierCourt(spec, element);
        }
        if (type == byte.class || type == Byte.class) {
            return lireOctet(spec, element);
        }
        if (type == double.class || type == Double.class) {
            return lireDecimal(spec, element);
        }
        if (type == float.class || type == Float.class) {
            return lireFlottant(spec, element);
        }
        if (type == BigDecimal.class) {
            return lireGrandDecimal(spec, element);
        }
        if (type == boolean.class || type == Boolean.class) {
            return lireBooleen(spec, element);
        }
        if (type == Date.class) {
            return lireDate(spec, element);
        }
        throw new IllegalStateException(
                "Le type Java du champ APJ " + spec.nom + " n'est pas pris en charge : "
                        + type.getName());
    }

    private String lireChaine(ApjRegistre.ChampEcriture spec, JsonElement element) {
        if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isString()) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être une chaîne de caractères.");
            return null;
        }
        String valeur = element.getAsString().trim();
        if (valeur.isEmpty()) {
            if (spec.obligatoire) {
                erreurObligatoire(spec.nom);
            }
            return "";
        }
        if (spec.longueurMax > 0 && valeur.length() > spec.longueurMax) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " ne doit pas dépasser "
                    + spec.longueurMax + " caractères.");
            return null;
        }
        return valeur;
    }

    private Object lireEntier(ApjRegistre.ChampEcriture spec, JsonElement element,
            boolean longType) {
        JsonPrimitive primitive = nombrePrimitive(spec, element);
        if (primitive == null) {
            return null;
        }
        try {
            BigDecimal nombre = primitive.getAsBigDecimal();
            if (longType) {
                return Long.valueOf(nombre.longValueExact());
            }
            return Integer.valueOf(nombre.intValueExact());
        } catch (NumberFormatException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un entier.");
        } catch (ArithmeticException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un entier.");
        }
        return null;
    }

    private Short lireEntierCourt(ApjRegistre.ChampEcriture spec, JsonElement element) {
        JsonPrimitive primitive = nombrePrimitive(spec, element);
        if (primitive == null) {
            return null;
        }
        try {
            return Short.valueOf(primitive.getAsBigDecimal().shortValueExact());
        } catch (NumberFormatException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un entier.");
        } catch (ArithmeticException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un entier.");
        }
        return null;
    }

    private Byte lireOctet(ApjRegistre.ChampEcriture spec, JsonElement element) {
        JsonPrimitive primitive = nombrePrimitive(spec, element);
        if (primitive == null) {
            return null;
        }
        try {
            return Byte.valueOf(primitive.getAsBigDecimal().byteValueExact());
        } catch (NumberFormatException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un entier.");
        } catch (ArithmeticException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un entier.");
        }
        return null;
    }

    private Double lireDecimal(ApjRegistre.ChampEcriture spec, JsonElement element) {
        JsonPrimitive primitive = nombrePrimitive(spec, element);
        if (primitive == null) {
            return null;
        }
        try {
            double valeur = primitive.getAsBigDecimal().doubleValue();
            if (Double.isNaN(valeur) || Double.isInfinite(valeur)) {
                ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un nombre fini.");
                return null;
            }
            return Double.valueOf(valeur);
        } catch (NumberFormatException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un nombre.");
        }
        return null;
    }

    private Float lireFlottant(ApjRegistre.ChampEcriture spec, JsonElement element) {
        JsonPrimitive primitive = nombrePrimitive(spec, element);
        if (primitive == null) {
            return null;
        }
        try {
            float valeur = primitive.getAsBigDecimal().floatValue();
            if (Float.isNaN(valeur) || Float.isInfinite(valeur)) {
                ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un nombre fini.");
                return null;
            }
            return Float.valueOf(valeur);
        } catch (NumberFormatException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un nombre.");
        }
        return null;
    }

    private BigDecimal lireGrandDecimal(ApjRegistre.ChampEcriture spec, JsonElement element) {
        JsonPrimitive primitive = nombrePrimitive(spec, element);
        if (primitive == null) {
            return null;
        }
        try {
            return primitive.getAsBigDecimal();
        } catch (NumberFormatException e) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un nombre.");
            return null;
        }
    }

    private JsonPrimitive nombrePrimitive(ApjRegistre.ChampEcriture spec, JsonElement element) {
        if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isNumber()) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit être un nombre.");
            return null;
        }
        return (JsonPrimitive) element;
    }

    private Boolean lireBooleen(ApjRegistre.ChampEcriture spec, JsonElement element) {
        if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isBoolean()) {
            ajouterErreur(spec.nom, "Le champ " + spec.nom + " doit valoir true ou false.");
            return null;
        }
        return Boolean.valueOf(element.getAsBoolean());
    }

    private Date lireDate(ApjRegistre.ChampEcriture spec, JsonElement element) {
        if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isString()) {
            ajouterErreur(spec.nom,
                    "Le champ " + spec.nom + " doit être une date valide au format AAAA-MM-JJ.");
            return null;
        }
        String texte = element.getAsString().trim();
        if (texte.isEmpty()) {
            if (spec.obligatoire) {
                erreurObligatoire(spec.nom);
            } else {
                ajouterErreur(spec.nom,
                        "Le champ " + spec.nom
                                + " doit être une date valide au format AAAA-MM-JJ.");
            }
            return null;
        }
        try {
            return Date.valueOf(LocalDate.parse(texte));
        } catch (DateTimeParseException e) {
            ajouterErreur(spec.nom,
                    "Le champ " + spec.nom + " doit être une date valide au format AAAA-MM-JJ.");
            return null;
        }
    }

    private void erreurObligatoire(String champ) {
        ajouterErreur(champ, "Le champ " + champ + " est obligatoire.");
    }

    private void ajouterErreur(String champ, String message) {
        List<String> messages = new ArrayList<String>();
        messages.add(message);
        errors.put(champ, messages);
    }
}
