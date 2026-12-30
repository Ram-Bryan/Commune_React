package api.service;

import bean.ClassMAPTable;
import bean.ResultatEtSomme;
import bean.ValidationException;
import user.UserEJB;
import utilitaire.UtilDB;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Opérations CRUD REST génériques passant exclusivement par la façade APJ.
 *
 * Les modèles restent responsables des validations et identifiants; la façade
 * conserve la session et les rôles. Le servlet pilote explicitement la
 * connexion et sa transaction via {@link #ouvrir()},
 * {@link #validerTransaction(Connection)} et
 * {@link #annulerTransaction(Connection)}.
 */
public class ApjRestService {

    private final UserEJB facade;

    public ApjRestService(UserEJB facade) {
        if (facade == null) {
            throw new IllegalArgumentException("La façade APJ est obligatoire.");
        }
        this.facade = facade;
    }

    public Connection ouvrir() throws Exception {
        Connection connection = new UtilDB().GetConn();
        if (connection == null) {
            throw new SQLException("Connexion à la base indisponible.");
        }
        connection.setAutoCommit(false);
        return connection;
    }

    public void validerTransaction(Connection connection) throws Exception {
        if (connection != null) {
            connection.commit();
        }
    }

    public void annulerTransaction(Connection connection) {
        if (connection == null) {
            return;
        }
        try {
            connection.rollback();
        } catch (SQLException ignore) {
            // La transaction est déjà annulée par le conteneur ou la base.
        }
    }

    public void fermer(Connection connection) {
        if (connection == null) {
            return;
        }
        try {
            connection.close();
        } catch (SQLException ignore) {
            // Rien à ajouter après la fermeture.
        }
    }

    public PageResult rechercher(ClassMAPTable filtre, int page, int pageSize, Connection connection)
            throws Exception {
        return rechercher(filtre, page, pageSize, "", connection);
    }

    public PageResult rechercher(ClassMAPTable filtre, int page, int pageSize,
            String apresWhere, Connection connection) throws Exception {
        ResultatEtSomme resultat = facade.getDataPage(
                filtre, null, null, page, apresWhere, null, connection, pageSize);
        Object[] objets = resultat == null ? null : resultat.getResultat();
        List<ClassMAPTable> rows = new ArrayList<ClassMAPTable>();
        if (objets != null) {
            for (int i = 0; i < objets.length; i++) {
                if (objets[i] instanceof ClassMAPTable) {
                    rows.add((ClassMAPTable) objets[i]);
                }
            }
        }
        int total = 0;
        if (resultat != null && resultat.getSommeEtNombre() != null
                && resultat.getSommeEtNombre().length > 0) {
            total = (int) Math.round(resultat.getSommeEtNombre()[0]);
        }
        return new PageResult(rows, total);
    }

    public ClassMAPTable obtenir(ClassMAPTable filtre, String id, Connection connection)
            throws Exception {
        if (id == null) {
            return null;
        }
        filtre.setValChamp(filtre.getAttributIDName(), id);
        Object[] resultats = facade.getData(filtre, null, null, connection, "");
        if (resultats == null) {
            return null;
        }
        // La recherche APJ sur l'ID utilise LIKE : on exige l'égalité stricte
        // pour qu'un identifiant contenant _ ou % ne corresponde pas à une autre ligne.
        for (int i = 0; i < resultats.length; i++) {
            if (resultats[i] instanceof ClassMAPTable
                    && id.equals(((ClassMAPTable) resultats[i]).getTuppleID())) {
                return (ClassMAPTable) resultats[i];
            }
        }
        return null;
    }

    public Object creer(ClassMAPTable objet, Connection connection) throws Exception {
        return facade.createObject(objet, connection);
    }

    public Object creerAvecFilles(ClassMAPTable mere, String colonneMere,
            ClassMAPTable[] filles, Connection connection) throws Exception {
        return facade.createObjectMultiple(mere, colonneMere, filles, connection);
    }

    public Object modifier(ClassMAPTable objet, Connection connection) throws Exception {
        return facade.updateObject(objet, connection);
    }

    public Object modifierAvecFilles(ClassMAPTable mere, String colonneMere,
            ClassMAPTable[] filles, Connection connection) throws Exception {
        return facade.updateObjectMultiple(mere, colonneMere, filles, connection);
    }

    public void supprimer(ClassMAPTable objet, Connection connection) throws Exception {
        facade.deleteObject(objet, connection);
    }

    public Object[] rechercherTout(ClassMAPTable filtre, Connection connection) throws Exception {
        return facade.getData(filtre, null, null, connection, "");
    }

    public Object[] rechercherTout(ClassMAPTable filtre, String apresWhere, Connection connection)
            throws Exception {
        return facade.getData(filtre, null, null, connection,
                apresWhere == null ? "" : apresWhere);
    }

    public Object valider(ClassMAPTable objet, Connection connection) throws Exception {
        return facade.validerObject(objet, connection);
    }

    public Object annuler(ClassMAPTable objet, Connection connection) throws Exception {
        return facade.annulerObject(objet, connection);
    }

    /** Message porté par une ValidationException, même enveloppée par l'APJ. */
    public static String messageValidation(Throwable e) {
        Throwable courante = e;
        String premierMessage = null;
        while (courante != null) {
            if (courante instanceof ValidationException) {
                ValidationException validation = (ValidationException) courante;
                if (validation.getMessageavalider() != null
                        && !validation.getMessageavalider().trim().isEmpty()) {
                    return validation.getMessageavalider();
                }
            }
            if (premierMessage == null && courante.getMessage() != null
                    && !courante.getMessage().trim().isEmpty()) {
                premierMessage = courante.getMessage();
            }
            courante = causeSuivante(courante);
        }
        return premierMessage == null ? "Valeur invalide." : premierMessage;
    }

    public static boolean estValidation(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if (courante instanceof ValidationException) {
                return true;
            }
            courante = causeSuivante(courante);
        }
        return false;
    }

    /** Champ à associer à une erreur de validation, ou null si le modèle n'en fournit pas. */
    public static String champValidation(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if (courante instanceof ValidationException) {
                String champ = ((ValidationException) courante).getActe();
                if (champ != null && !champ.trim().isEmpty()) {
                    return champ.trim();
                }
            }
            courante = causeSuivante(courante);
        }
        return null;
    }

    /**
     * Vrai pour une exception métier levée par un modèle achat/vente/stock/commune
     * (IllegalArgumentException/IllegalStateException) : elle porte un message
     * destiné à l'utilisateur et doit être traitée comme une validation, pas
     * comme une erreur technique.
     */
    public static boolean estErreurMetier(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if ((courante instanceof IllegalArgumentException
                    || courante instanceof IllegalStateException)
                    && provientDuMetier(courante)) {
                return true;
            }
            courante = causeSuivante(courante);
        }
        return false;
    }

    private static boolean provientDuMetier(Throwable e) {
        StackTraceElement[] trace = e.getStackTrace();
        for (int i = 0; i < trace.length; i++) {
            String classe = trace[i].getClassName();
            if (classe.startsWith("achat.")
                    || classe.startsWith("vente.")
                    || classe.startsWith("stock.")
                    || classe.startsWith("commune.")) {
                return true;
            }
        }
        return false;
    }

    /** Vrai si l'erreur Oracle est une violation de clé étrangère (ORA-02292). */
    public static boolean estReferencee(SQLException e) {
        return estReferencee((Throwable) e);
    }

    /** Vrai si l'erreur porte la trace d'une violation de clé étrangère Oracle. */
    public static boolean estReferencee(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if (courante instanceof SQLException
                    && ((SQLException) courante).getErrorCode() == 2292) {
                return true;
            }
            String message = courante.getMessage();
            if (message != null && message.contains("ORA-02292")) {
                return true;
            }
            courante = causeSuivante(courante);
        }
        return false;
    }

    /** Vrai pour un conflit d'intégrité Oracle (doublon ou clé étrangère). */
    public static boolean estViolationIntegrite(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if (courante instanceof SQLException
                    && (((SQLException) courante).getErrorCode() == 1
                    || ((SQLException) courante).getErrorCode() == 2291
                    || ((SQLException) courante).getErrorCode() == 2292)) {
                return true;
            }
            String message = courante.getMessage();
            if (message != null && (message.contains("ORA-00001")
                    || message.contains("ORA-02291")
                    || message.contains("ORA-02292"))) {
                return true;
            }
            courante = causeSuivante(courante);
        }
        return false;
    }

    /**
     * Vrai si l'exception provient d'une erreur base enveloppée par le
     * framework (SQLException ou message technique APJ).
     */
    public static boolean estErreurBase(Throwable e) {
        Throwable courante = e;
        while (courante != null) {
            if (courante instanceof SQLException) {
                return true;
            }
            String message = courante.getMessage();
            if (message != null) {
                if (message.contains("ORA-")) {
                    return true;
                }
                String texte = message.toLowerCase(Locale.ROOT);
                if (texte.contains("erreur insert_table")
                        || texte.contains("erreur insertion dans la table")
                        || texte.contains("erreur update dans la table")
                        || texte.contains("erreur modification dans la table")
                        || texte.contains("erreur deletetotable")
                        || texte.contains("erreur sql avec conn")
                        || texte.contains("erreur durant la recherche")
                        || texte.contains("erreur makewhere")
                        || texte.contains("table non existante")
                        || texte.contains("erreur lors de l'action")) {
                    return true;
                }
            }
            courante = causeSuivante(courante);
        }
        return false;
    }

    private static Throwable causeSuivante(Throwable courante) {
        if (courante instanceof SQLException
                && ((SQLException) courante).getNextException() != null
                && ((SQLException) courante).getNextException() != courante.getCause()) {
            return ((SQLException) courante).getNextException();
        }
        return courante.getCause();
    }
}
