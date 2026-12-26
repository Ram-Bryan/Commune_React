package commune.api.annotation;

import bean.ClassMAPTable;
import commune.api.registre.ApjRegistre;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Déclare une ressource exposée par l'API APJ.
 *
 * Seules les classes annotées {@code @ApjRessource} sont enregistrées par
 * {@link ApjRegistre}. Les champs accessibles doivent en plus être annotés
 * {@link ApjChamp} ; un champ non annoté est ignoré.
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface ApjRessource {

    String nom();

    /**
     * Classe utilisée pour la lecture (liste, fiche, relations). Par défaut,
     * la classe modèle elle-même.
     */
    Class<? extends ClassMAPTable> lecture() default ClassMAPTable.class;

    /**
     * {@code false} pour une ressource interne, par exemple une ligne enfant
     * réservée au maître/détail.
     */
    boolean exposee() default true;

    /**
     * Champs de lecture déclarés dans une classe du framework (par exemple
     * {@code etat} ou {@code iduser}) et qui ne peuvent pas être annotés ici.
     */
    String[] champsLectureSupplementaires() default {};
}
