package commune.utils;

import commune.Commune;
import commune.Fokontany;
import commune.Logement;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;

import java.sql.Clob;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

/**
 * Lecture des points géographiques exposés par l'API.
 *
 * Commune et Fokontany lisent leur géométrie GeoJSON en base ; Logement
 * utilise directement ses coordonnées. Le format de réponse est une liste de
 * points {@code { longitude, latitude }}.
 */
public final class GeoJsonService {

    private static final String SQL_COMMUNE =
            "SELECT GEOJSON FROM COMMUNE WHERE ID = ?";
    private static final String SQL_FOKONTANY =
            "SELECT GEOJSON FROM FOKONTANY WHERE ID = ?";

    private GeoJsonService() {
    }

    /**
     * Ajoute le champ {@code points} au JSON d'une Commune, d'un Fokontany ou
     * d'un Logement. Les autres modèles ne sont pas modifiés.
     */
    public static void ajouterPoints(Connection connection, Object objet, JsonObject json)
            throws Exception {
        if (json == null || !(objet instanceof Commune)
                && !(objet instanceof Fokontany)
                && !(objet instanceof Logement)) {
            return;
        }
        json.add("points", lirePoint(connection, objet));
    }

    /**
     * Retourne les points géographiques d'un modèle géographique.
     *
     * Les sous-classes de lecture (_Lib) héritent des types métier et passent
     * donc par les mêmes branches. Une géométrie absente ou invalide produit
     * une liste vide.
     */
    public static JsonArray lirePoint(Connection connection, Object objet) throws Exception {
        if (objet instanceof Commune) {
            return lireGeoJson(connection, SQL_COMMUNE, ((Commune) objet).getId());
        }
        if (objet instanceof Fokontany) {
            return lireGeoJson(connection, SQL_FOKONTANY, ((Fokontany) objet).getId());
        }
        if (objet instanceof Logement) {
            Logement logement = (Logement) objet;
            JsonArray points = new JsonArray();
            points.add(point(logement.getLongitude(), logement.getLatitude()));
            return points;
        }
        return new JsonArray();
    }

    private static JsonArray lireGeoJson(Connection connection, String sql, String id)
            throws Exception {
        if (connection == null || id == null) {
            return new JsonArray();
        }
        String geojson = null;
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, id);
            try (ResultSet resultat = statement.executeQuery()) {
                if (resultat.next()) {
                    Clob clob = resultat.getClob(1);
                    if (clob != null) {
                        long longueur = clob.length();
                        if (longueur > Integer.MAX_VALUE) {
                            return new JsonArray();
                        }
                        geojson = clob.getSubString(1, (int) longueur);
                    }
                }
            }
        }
        return parserPoints(geojson);
    }

    private static JsonArray parserPoints(String geojson) {
        JsonArray points = new JsonArray();
        if (geojson == null || geojson.trim().isEmpty()) {
            return points;
        }
        try {
            JsonElement racine = new JsonParser().parse(geojson);
            if (!racine.isJsonObject()) {
                return new JsonArray();
            }
            JsonObject geometrie = racine.getAsJsonObject();
            JsonElement typeElement = geometrie.get("type");
            JsonElement coordonnees = geometrie.get("coordinates");
            if (typeElement == null || !typeElement.isJsonPrimitive()
                    || !((JsonPrimitive) typeElement).isString()
                    || coordonnees == null || !coordonnees.isJsonArray()) {
                return new JsonArray();
            }
            String type = typeElement.getAsString();
            if ("Polygon".equals(type)) {
                if (!ajouterAnneauExterne(points, coordonnees)) {
                    return new JsonArray();
                }
            } else if ("MultiPolygon".equals(type)) {
                for (JsonElement polygone : coordonnees.getAsJsonArray()) {
                    if (!polygone.isJsonArray()) {
                        return new JsonArray();
                    }
                    if (!ajouterAnneauExterne(points, polygone)) {
                        return new JsonArray();
                    }
                }
            } else {
                return new JsonArray();
            }
            return points;
        } catch (RuntimeException e) {
            return new JsonArray();
        }
    }

    /**
     * Ajoute l'anneau extérieur (premier anneau) d'un polygone. Le second
     * paramètre est le tableau des anneaux du polygone.
     */
    private static boolean ajouterAnneauExterne(JsonArray points, JsonElement anneauxElement) {
        if (anneauxElement == null || !anneauxElement.isJsonArray()) {
            return false;
        }
        JsonArray anneaux = anneauxElement.getAsJsonArray();
        if (anneaux.size() == 0) {
            return true;
        }
        JsonElement anneauElement = anneaux.get(0);
        if (anneauElement == null || !anneauElement.isJsonArray()) {
            return false;
        }
        for (JsonElement positionElement : anneauElement.getAsJsonArray()) {
            if (positionElement == null || !positionElement.isJsonArray()) {
                return false;
            }
            JsonArray position = positionElement.getAsJsonArray();
            if (position.size() < 2 || !estNombre(position.get(0))
                    || !estNombre(position.get(1))) {
                return false;
            }
            double longitude = ((JsonPrimitive) position.get(0)).getAsDouble();
            double latitude = ((JsonPrimitive) position.get(1)).getAsDouble();
            if (!Double.isFinite(longitude) || !Double.isFinite(latitude)) {
                return false;
            }
            points.add(point(longitude, latitude));
        }
        return true;
    }

    private static boolean estNombre(JsonElement element) {
        return element != null && element.isJsonPrimitive()
                && ((JsonPrimitive) element).isNumber();
    }

    private static JsonObject point(double longitude, double latitude) {
        JsonObject point = new JsonObject();
        point.addProperty("longitude", longitude);
        point.addProperty("latitude", latitude);
        return point;
    }
}
