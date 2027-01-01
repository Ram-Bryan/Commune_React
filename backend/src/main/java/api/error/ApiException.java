package api.error;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Erreur HTTP de l'API REST, sérialisée au format {@code application/problem+json}.
 */
public class ApiException extends Exception {

    private final int status;
    private final String title;
    private final String detail;
    private final Map<String, List<String>> errors;

    public ApiException(int status, String title, String detail, Map<String, List<String>> errors) {
        super(detail != null ? detail : title);
        this.status = status;
        this.title = title;
        this.detail = detail;
        this.errors = errors == null ? null : new LinkedHashMap<String, List<String>>(errors);
    }

    public static ApiException requeteInvalide(String detail) {
        return new ApiException(400, "Requête invalide", detail, null);
    }

    public static ApiException validation(Map<String, List<String>> errors) {
        return new ApiException(400, "Erreur de validation", null, errors);
    }

    public static ApiException nonAuthentifie() {
        return new ApiException(401, "Authentification requise",
                "Une session APJ authentifiée est nécessaire pour accéder à cette ressource.", null);
    }

    public static ApiException identifiantsInvalides() {
        return new ApiException(401, "Authentification refusée",
                "Identifiant ou mot de passe invalide.", null);
    }

    public static ApiException interdit() {
        return new ApiException(403, "Accès interdit",
                "L'utilisateur authentifié n'est pas autorisé à effectuer cette opération.", null);
    }

    public static ApiException lectureSeule() {
        return new ApiException(403, "Ressource en lecture seule",
                "Cette ressource ne permet pas de création, modification ou suppression.", null);
    }

    public static ApiException champInvalide(String champ, String message) {
        Map<String, List<String>> errors = new LinkedHashMap<String, List<String>>();
        errors.put(champ, Collections.singletonList(message));
        return validation(errors);
    }

    public static ApiException introuvable(String detail) {
        return new ApiException(404, "Ressource introuvable", detail, null);
    }

    public static ApiException conflit(String detail) {
        return new ApiException(409, "Conflit", detail, null);
    }

    public static ApiException methodeNonAutorisee(String methode) {
        return new ApiException(405, "Méthode non autorisée",
                "La méthode " + methode + " n'est pas supportée pour cette ressource.", null);
    }

    public static ApiException interne() {
        return new ApiException(500, "Erreur interne du serveur",
                "Une erreur interne est survenue lors du traitement de la requête.", null);
    }

    public int getStatus() {
        return status;
    }

    public Map<String, List<String>> getErrors() {
        if (errors == null) {
            return Collections.emptyMap();
        }
        return Collections.unmodifiableMap(errors);
    }

    public JsonObject versJson() {
        JsonObject json = new JsonObject();
        json.addProperty("status", status);
        json.addProperty("title", title);
        if (detail != null) {
            json.addProperty("detail", detail);
        }
        if (errors != null) {
            JsonObject erreursJson = new JsonObject();
            for (Map.Entry<String, List<String>> entree : errors.entrySet()) {
                JsonArray messages = new JsonArray();
                for (String message : entree.getValue()) {
                    messages.add(new JsonPrimitive(message));
                }
                erreursJson.add(entree.getKey(), messages);
            }
            json.add("errors", erreursJson);
        }
        return json;
    }
}
