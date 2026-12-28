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

    /**
     * Le champ n'est accepté qu'à la création ; il est refusé en modification
     * et ignoré lorsqu'il est absent d'un payload de modification.
     */
    boolean creationSeule() default false;

    int longueurMax() default 0;

    boolean tri() default false;

    TypeFiltre filtre() default TypeFiltre.AUCUN;

    /**
     * Nom du lookup exposé par l'API APJ, ou chaîne vide si le champ n'est pas
     * relié à un lookup.
     */
    String lookup() default "";

    /**
     * Nom d'un champ statique public {@code String[]} de la classe modèle
     * exposant les valeurs autorisées (par exemple {@code OPERATIONS}).
     */
    String choix() default "";
}
