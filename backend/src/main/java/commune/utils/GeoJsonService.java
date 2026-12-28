package commune.utils;

import bean.ClassMAPTable;
import commune.Commune;
import commune.Fokontany;
import commune.Logement;
import commune.api.error.ApiException;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonNull;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;

import java.io.StringReader;
import java.math.BigDecimal;
import java.sql.Clob;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Types;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Lecture et écriture des points géographiques exposés par l'API.
 *
 * Commune et Fokontany lisent et écrivent leur géométrie GeoJSON en base
 * (colonne {@code GEOJSON}) ; Logement utilise directement ses coordonnées.
 * Le format de réponse est une liste de points
 * {@code { longitude, latitude }}.
 */
public final class GeoJsonService {

    private static final String SQL_COMMUNE =
            "SELECT GEOJSON FROM COMMUNE WHERE ID = ?";
    private static final String SQL_FOKONTANY =
            "SELECT GEOJSON FROM FOKONTANY WHERE ID = ?";
    private static final String SQL_ECRIRE_COMMUNE =
            "UPDATE COMMUNE SET GEOJSON = ? WHERE ID = ?";
    private static final String SQL_ECRIRE_FOKONTANY =
            "UPDATE FOKONTANY SET GEOJSON = ? WHERE ID = ?";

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

    /**
     * Retire le champ {@code points} du corps JSON en écriture lorsque le
     * modèle cible est Commune ou Fokontany.
     *
     * Retourne {@code null} si le champ est absent ou si la ressource n'accepte
     * pas d'écriture géographique : dans ce dernier cas le champ reste dans le
     * corps et sera refusé par {@code RequeteJson} comme champ inconnu.
     * Retourne {@link JsonNull#INSTANCE} pour un {@code points: null} explicite.
     */
    public static JsonElement retirerPoints(JsonObject payload, ClassMAPTable modele) {
        if (payload == null || modele == null
                || !(modele instanceof Commune) && !(modele instanceof Fokontany)
                || !payload.has("points")) {
            return null;
        }
        JsonElement points = payload.get("points");
        payload.remove("points");
        return points;
    }

    /**
     * Valide une liste écrite de points {@code { longitude, latitude }} et la
     * convertit en géométrie GeoJSON canonique {@code Polygon}.
     *
     * Un tableau vide ou {@code null} signifie l'effacement de la géométrie et
     * produit {@code null}. L'anneau doit être fermé (dernier point identique
     * au premier) et comporter au moins trois points distincts.
     */
    public static String versGeoJson(JsonElement points) throws ApiException {
        if (points == null || points.isJsonNull()) {
            return null;
        }
        if (!points.isJsonArray()) {
            throw ApiException.champInvalide("points",
                    "Le champ points doit être un tableau de coordonnées.");
        }
        JsonArray liste = points.getAsJsonArray();
        if (liste.size() == 0) {
            return null;
        }
        double[][] coordonnees = new double[liste.size()][2];
        for (int i = 0; i < liste.size(); i++) {
            JsonElement element = liste.get(i);
            if (element == null || !element.isJsonObject()) {
                throw ApiException.champInvalide("points",
                        "Chaque point doit être un objet { longitude, latitude }.");
            }
            JsonObject point = element.getAsJsonObject();
            Double longitude = lireCoordonnee(point, "longitude", 180.0);
            Double latitude = lireCoordonnee(point, "latitude", 90.0);
            if (longitude == null || latitude == null) {
                throw ApiException.champInvalide("points",
                        "Chaque point doit contenir une longitude entre -180 et 180 "
                                + "et une latitude entre -90 et 90.");
            }
            coordonnees[i][0] = longitude.doubleValue();
            coordonnees[i][1] = latitude.doubleValue();
        }
        if (coordonnees.length < 4
                || Double.compare(coordonnees[0][0], coordonnees[coordonnees.length - 1][0]) != 0
                || Double.compare(coordonnees[0][1], coordonnees[coordonnees.length - 1][1]) != 0) {
            throw ApiException.champInvalide("points",
                    "L'anneau du polygone doit être fermé (dernier point identique au premier).");
        }
        Set<String> distincts = new LinkedHashSet<String>();
        for (int i = 0; i < coordonnees.length - 1; i++) {
            distincts.add(clePoint(coordonnees[i][0], coordonnees[i][1]));
        }
        if (distincts.size() < 3) {
            throw ApiException.champInvalide("points",
                    "Un polygone doit contenir au moins trois points distincts.");
        }
        JsonArray anneau = new JsonArray();
        for (int i = 0; i < coordonnees.length; i++) {
            JsonArray position = new JsonArray();
            position.add(new JsonPrimitive(coordonnees[i][0]));
            position.add(new JsonPrimitive(coordonnees[i][1]));
            anneau.add(position);
        }
        JsonArray anneaux = new JsonArray();
        anneaux.add(anneau);
        JsonObject geometrie = new JsonObject();
        geometrie.addProperty("type", "Polygon");
        geometrie.add("coordinates", anneaux);
        return geometrie.toString();
    }

    private static Double lireCoordonnee(JsonObject point, String nom, double borne) {
        if (point == null || !point.has(nom)) {
            return null;
        }
        JsonElement element = point.get(nom);
        if (element == null || !element.isJsonPrimitive()
                || !((JsonPrimitive) element).isNumber()) {
            return null;
        }
        try {
            BigDecimal valeur = ((JsonPrimitive) element).getAsBigDecimal();
            double nombre = valeur.doubleValue();
            if (!Double.isFinite(nombre) || nombre < -borne || nombre > borne) {
                return null;
            }
            return Double.valueOf(nombre);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String clePoint(double longitude, double latitude) {
        double lon = longitude == 0.0 ? 0.0 : longitude;
        double lat = latitude == 0.0 ? 0.0 : latitude;
        return Double.toString(lon) + ":" + Double.toString(lat);
    }

    /**
     * Enregistre la géométrie GeoJSON dans le CLOB de Commune ou Fokontany, sur
     * la connexion et dans la transaction de l'opération en cours.
     *
     * {@code geojson} à {@code null} efface la géométrie.
     */
    public static void ecrireGeometrie(Connection connection, ClassMAPTable objet,
            String geojson) throws Exception {
        if (connection == null || objet == null) {
            throw new IllegalArgumentException("Connexion et objet obligatoires.");
        }
        String sql;
        if (objet instanceof Commune) {
            sql = SQL_ECRIRE_COMMUNE;
        } else if (objet instanceof Fokontany) {
            sql = SQL_ECRIRE_FOKONTANY;
        } else {
            return;
        }
        String id = objet.getTuppleID();
        if (id == null) {
            throw new IllegalStateException("Identifiant absent pour écrire la géométrie.");
        }
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            if (geojson == null) {
                statement.setNull(1, Types.CLOB);
            } else {
                statement.setCharacterStream(1, new StringReader(geojson), geojson.length());
            }
            statement.setString(2, id);
            int lignes = statement.executeUpdate();
            if (lignes != 1) {
                throw new IllegalStateException(
                        "La géométrie de l'objet " + id + " n'a pas été enregistrée.");
            }
        }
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
