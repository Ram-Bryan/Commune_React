package user;

import bean.ClassMAPTable;

/**
 * Exception enveloppant l'échec d'une ligne de détail (maître/détail).
 *
 * La façade conserve la ligne fautive afin que la couche REST puisse
 * retrouver son index dans {@code lignesAjoutees}, {@code lignesModifiees}
 * ou {@code lignesSupprimees} sans connaître les règles métier.
 */
public class ErreurLigneDetail extends Exception {

    private static final long serialVersionUID = 1L;
    private final ClassMAPTable ligne;

    public ErreurLigneDetail(ClassMAPTable ligne, Exception cause) {
        super(messageDe(cause), cause);
        this.ligne = ligne;
    }

    public ClassMAPTable getLigne() {
        return ligne;
    }

    private static String messageDe(Exception cause) {
        if (cause == null || cause.getMessage() == null
                || cause.getMessage().trim().isEmpty()) {
            return "Erreur sur une ligne de détail.";
        }
        return cause.getMessage();
    }
}
