package commune.api;

import com.google.gson.JsonElement;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Lecture typée d'un corps JSON et contrôle des champs autorisés.
 *
 * Les valeurs sont transmises aux modèles APJ qui portent les règles métier;
 * cette classe ne vérifie que la structure JSON (présence, type, champ inconnu).
 */
final class RequeteJson {

    private final JsonObject body;
    private final Set<String> autorises;
    private final Map<String, List<String>> errors = new LinkedHashMap<String, List<String>>();

    RequeteJson(JsonObject body, String... champsAutorises) {
        this.body = body;
        this.autorises = new HashSet<String>(Arrays.asList(champsAutorises));
        for (Map.Entry<String, JsonElement> entree : body.entrySet()) {
            if (!autorises.contains(entree.getKey())) {
                errors.put(entree.getKey(), Collections.singletonList("Champ non autorisé."));
            }
        }
    }

    String chaineObligatoire(String champ) {
        JsonElement element = body.get(champ);
        if (element == null || !element.isJsonPrimitive()
                || !((JsonPrimitive) element).isString()) {
            erreurObligatoire(champ);
            return null;
        }
        String valeur = element.getAsString();
        if (valeur.trim().isEmpty()) {
            erreurObligatoire(champ);
            return null;
        }
        return valeur;
    }

    String chaineNullable(String champ) {
        if (!body.has(champ) || body.get(champ).isJsonNull()) {
            return null;
        }
        JsonElement element = body.get(champ);
        if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isString()) {
            ajouterErreur(champ, "Le champ " + champ + " doit être une chaîne de caractères.");
            return null;
        }
        return element.getAsString();
    }

    Integer entierNullable(String champ) {
        if (!body.has(champ) || body.get(champ).isJsonNull()) {
            return null;
        }
        return lireEntier(champ, body.get(champ));
    }

    int entierDefaut(String champ, int defaut) {
        if (!body.has(champ)) {
            return defaut;
        }
        if (body.get(champ).isJsonNull()) {
            ajouterErreur(champ, "Le champ " + champ + " ne peut pas être null.");
            return defaut;
        }
        Integer valeur = lireEntier(champ, body.get(champ));
        return valeur == null ? defaut : valeur.intValue();
    }

    Double decimalNullable(String champ) {
        if (!body.has(champ) || body.get(champ).isJsonNull()) {
            return null;
        }
        return lireDecimal(champ, body.get(champ));
    }

    Date dateObligatoire(String champ) {
        JsonElement element = body.get(champ);
        if (element == null || !element.isJsonPrimitive()
                || !((JsonPrimitive) element).isString()
                || element.getAsString().trim().isEmpty()) {
            erreurObligatoire(champ);
            return null;
        }
        return lireDate(champ, element);
    }

    Date dateNullable(String champ) {
        if (!body.has(champ) || body.get(champ).isJsonNull()) {
            return null;
        }
        JsonElement element = body.get(champ);
        if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isString()) {
            ajouterErreur(champ, "Le champ " + champ + " doit être une date au format AAAA-MM-JJ.");
            return null;
        }
        return lireDate(champ, element);
    }

    List<JsonObject> objetsObligatoires(String champ) {
        JsonElement element = body.get(champ);
        if (element == null || element.isJsonNull()) {
            erreurObligatoire(champ);
            return Collections.emptyList();
        }
        if (!element.isJsonArray()) {
            ajouterErreur(champ, "Le champ " + champ + " doit être un tableau.");
            return Collections.emptyList();
        }
        JsonArray tableau = element.getAsJsonArray();
        List<JsonObject> objets = new ArrayList<JsonObject>();
        for (JsonElement valeur : tableau) {
            if (!valeur.isJsonObject()) {
                ajouterErreur(champ, "Chaque élément de " + champ + " doit être un objet JSON.");
                return Collections.emptyList();
            }
            objets.add(valeur.getAsJsonObject());
        }
        return objets;
    }

    double decimalDefaut(String champ, double defaut) {
        if (!body.has(champ)) {
            return defaut;
        }
        if (body.get(champ).isJsonNull()) {
            ajouterErreur(champ, "Le champ " + champ + " ne peut pas être null.");
            return defaut;
        }
        Double valeur = lireDecimal(champ, body.get(champ));
        return valeur == null ? defaut : valeur.doubleValue();
    }

    void verifier() throws ApiException {
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
    }

    private Integer lireEntier(String champ, JsonElement element) {
        if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isNumber()) {
            ajouterErreur(champ, "Le champ " + champ + " doit être un entier.");
            return null;
        }
        try {
            BigDecimal nombre = element.getAsBigDecimal();
            return Integer.valueOf(nombre.intValueExact());
        } catch (Exception e) {
            ajouterErreur(champ, "Le champ " + champ + " doit être un entier.");
            return null;
        }
    }

    private Double lireDecimal(String champ, JsonElement element) {
        if (!element.isJsonPrimitive() || !((JsonPrimitive) element).isNumber()) {
            ajouterErreur(champ, "Le champ " + champ + " doit être un nombre.");
            return null;
        }
        try {
            double valeur = element.getAsBigDecimal().doubleValue();
            if (Double.isNaN(valeur) || Double.isInfinite(valeur)) {
                ajouterErreur(champ, "Le champ " + champ + " doit être un nombre fini.");
                return null;
            }
            return Double.valueOf(valeur);
        } catch (Exception e) {
            ajouterErreur(champ, "Le champ " + champ + " doit être un nombre.");
            return null;
        }
    }

    private Date lireDate(String champ, JsonElement element) {
        try {
            return Date.valueOf(LocalDate.parse(element.getAsString()));
        } catch (DateTimeParseException e) {
            ajouterErreur(champ, "Le champ " + champ + " doit être une date valide au format AAAA-MM-JJ.");
            return null;
        }
    }

    private void erreurObligatoire(String champ) {
        ajouterErreur(champ, "Le champ " + champ + " est obligatoire.");
    }

    private void ajouterErreur(String champ, String message) {
        errors.put(champ, Collections.singletonList(message));
    }
}
