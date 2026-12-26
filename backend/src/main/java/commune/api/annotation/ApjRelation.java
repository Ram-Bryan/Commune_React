package commune.api.annotation;

import bean.ClassMAPTable;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Déclare une relation de fiche (liste d'objets liés par un champ).
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface ApjRelation {

    String nom();

    Class<? extends ClassMAPTable> modele();

    String[] champsLecture();

    String liaison();

    String apresWhere() default "";
}
