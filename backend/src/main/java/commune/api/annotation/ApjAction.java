package commune.api.annotation;

import commune.api.registre.TypeAction;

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
}
