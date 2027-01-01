package api.annotation;

import api.registre.TypeAction;

import java.lang.annotation.ElementType;
import java.lang.annotation.Repeatable;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Déclare une action métier explicite autorisée sur une ressource.
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
@Repeatable(ApjActions.class)
public @interface ApjAction {

    String nom();

    TypeAction type();

    /**
     * Indique si l'action est publiée dans {@code GET /api/v1/apj/metadata}.
     * Une action interne peut être déclarée avec {@code publiee = false} tout
     * en restant appelable par son endpoint explicite.
     */
    boolean publiee() default true;
}
