package user;

/**
 * Erreur d'authentification ou d'autorisation APJ.
 *
 * {@link #isAuthentifie()} distingue l'absence de session (401) d'un refus de
 * droits pour un utilisateur authentifié (403).
 */
public class AuthException extends Exception {

    private static final long serialVersionUID = 1L;

    private final boolean authentifie;

    public AuthException(String message, boolean authentifie) {
        super(message);
        this.authentifie = authentifie;
    }

    public boolean isAuthentifie() {
        return authentifie;
    }

    public static AuthException nonAuthentifie() {
        return new AuthException(
                "Une session APJ authentifiée est nécessaire pour effectuer cette opération.", false);
    }

    public static AuthException interdit(String message) {
        return new AuthException(message, true);
    }
}
