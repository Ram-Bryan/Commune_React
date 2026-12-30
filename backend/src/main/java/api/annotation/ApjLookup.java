package api.annotation;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Déclare un lookup APJ recherchable sur un champ et un libellé.
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface ApjLookup {

    String nom();

    String recherche();

    String[] libelles();

    String valeur() default "id";

    String[] contexte() default {};

    String[] valeurs() default {};
}
