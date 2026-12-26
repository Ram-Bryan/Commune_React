package commune.api.annotation;

import commune.api.registre.TypeFiltre;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Déclare les droits de lecture/écriture et les capacités APJ d'un champ.
 *
 * Sans cette annotation, un champ n'est ni lu ni écrit par l'API.
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.FIELD)
public @interface ApjChamp {

    boolean lecture() default true;

    boolean ecriture() default false;

    boolean obligatoire() default false;

    int longueurMax() default 0;

    boolean tri() default false;

    TypeFiltre filtre() default TypeFiltre.AUCUN;
}
