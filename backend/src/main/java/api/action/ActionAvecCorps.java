package api.action;

import com.google.gson.JsonObject;

import java.sql.Connection;

/**
 * Action métier APJ recevant un corps JSON et s'exécutant dans la transaction
 * ouverte par le servlet.
 *
 * Le modèle reste responsable des validations et des écritures ; le servlet
 * ne fait que vérifier les autorisations et piloter la transaction.
 */
public interface ActionAvecCorps {

    /**
     * Exécute l'action sur la connexion fournie et retourne le corps JSON de
     * la réponse. Une exception annule la transaction complète.
     *
     * @param id identifiant de la ressource pour une modification, {@code null}
     *           pour une création
     * @param corps corps JSON de la requête
     * @param connection connexion transactionnelle ouverte par le servlet
     */
    JsonObject executerAction(String id, JsonObject corps, Connection connection)
            throws Exception;

    /**
     * Identifiant de la ressource créée ou modifiée, utilisé notamment pour
     * l'en-tête {@code Location} d'une création.
     */
    default String idResultat(JsonObject reponse) {
        return null;
    }
}
