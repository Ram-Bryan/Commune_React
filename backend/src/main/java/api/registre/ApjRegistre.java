package api.registre;

import bean.ClassFille;
import bean.ClassMAPTable;
import bean.ClassMere;
import api.action.ActionAvecCorps;
import api.annotation.ApjAction;
import api.annotation.ApjChamp;
import api.annotation.ApjLookup;
import api.annotation.ApjRelation;
import api.annotation.ApjRessource;
import api.error.ApiException;

import java.io.File;
import java.io.IOException;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.net.JarURLConnection;
import java.net.URL;
import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Enumeration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.jar.JarEntry;
import java.util.jar.JarFile;

/**
 * Registre des ressources et lookups exposés par l'API APJ.
 *
 * Les définitions sont construites à partir des classes des paquets métiers
 * déclarés ci-dessous, annotées {@link ApjRessource} ou {@link ApjLookup}. Les
 * champs accessibles doivent être annotés {@link ApjChamp} : un champ non
 * annoté n'est ni lu ni écrit. Aucune classe, table, colonne, action ou requête
 * SQL n'est lue depuis la requête HTTP.
 */
public final class ApjRegistre {

    private static final String[] PAQUETS_MODELES = {
        "commune", "referentiel", "achat", "vente", "stock"
    };

    private static final ArrayList<Class<?>> CLASSES = chargerClassesModeles();
    private static final LinkedHashMap<String, LookupDefinition> LOOKUPS = creerLookups();
    private static final LinkedHashMap<String, RessourceDefinition> RESSOURCES = creerRessources();

    private ApjRegistre() {
    }

    public static ClassMAPTable instancier(String nomClasse) throws Exception {
        try {
            return (ClassMAPTable) Class.forName(nomClasse).newInstance();
        } catch (ClassNotFoundException e) {
            throw new IllegalStateException("Classe APJ introuvable : " + nomClasse, e);
        } catch (InstantiationException e) {
            throw new IllegalStateException("Classe APJ non instanciable : " + nomClasse, e);
        } catch (IllegalAccessException e) {
            throw new IllegalStateException("Classe APJ inaccessible : " + nomClasse, e);
        }
    }

    public static String[] nomsRessourcesExposees() {
        List<String> noms = new ArrayList<String>();
        for (RessourceDefinition ressource : RESSOURCES.values()) {
            if (ressource.exposee) {
                noms.add(ressource.nom);
            }
        }
        return noms.toArray(new String[noms.size()]);
    }

    public static String[] nomsLookups() {
        return LOOKUPS.keySet().toArray(new String[LOOKUPS.size()]);
    }

    public static List<RessourceDefinition> toutesRessources() {
        return new ArrayList<RessourceDefinition>(RESSOURCES.values());
    }

    public static List<LookupDefinition> tousLookups() {
        return new ArrayList<LookupDefinition>(LOOKUPS.values());
    }

    public static RessourceDefinition trouverRessource(String nom) throws ApiException {
        RessourceDefinition ressource = RESSOURCES.get(nom);
        if (ressource == null || !ressource.exposee) {
            throw ApiException.introuvable("Ressource APJ inconnue.");
        }
        return ressource;
    }

    public static RessourceDefinition trouverInterne(String nom) throws ApiException {
        RessourceDefinition ressource = RESSOURCES.get(nom);
        if (ressource == null) {
            throw ApiException.introuvable("Ressource APJ inconnue.");
        }
        return ressource;
    }

    public static LookupDefinition trouverLookup(String nom) throws ApiException {
        LookupDefinition lookup = LOOKUPS.get(nom);
        if (lookup == null) {
            throw ApiException.introuvable("Ressource de lookup inconnue.");
        }
        return lookup;
    }

    private static ArrayList<Class<?>> chargerClassesModeles() {
        ClassLoader chargeur = ApjRegistre.class.getClassLoader();
        if (chargeur == null) {
            throw new IllegalStateException("Chargeur de classes APJ introuvable.");
        }
        ArrayList<String> noms = new ArrayList<String>();
        for (String paquet : PAQUETS_MODELES) {
            chargerNomsClasses(chargeur, paquet, noms);
        }
        if (noms.isEmpty()) {
            throw new IllegalStateException("Aucune classe trouvée dans les paquets métiers.");
        }
        Collections.sort(noms);

        ArrayList<Class<?>> classes = new ArrayList<Class<?>>();
        for (int i = 0; i < noms.size(); i++) {
            String nom = noms.get(i);
            int separateur = nom.lastIndexOf('.');
            String paquet = separateur < 0 ? "" : nom.substring(0, separateur);
            if (!estPaquetModele(paquet)) {
                continue;
            }
            try {
                classes.add(Class.forName(nom, false, chargeur));
            } catch (ClassNotFoundException e) {
                throw new IllegalStateException("Classe APJ introuvable : " + nom, e);
            } catch (LinkageError e) {
                throw new IllegalStateException("Classe APJ illisible : " + nom, e);
            }
        }
        return classes;
    }

    private static void chargerNomsClasses(ClassLoader chargeur, String paquet,
            ArrayList<String> noms) {
        ArrayList<URL> urls = new ArrayList<URL>();
        try {
            Enumeration<URL> ressources = chargeur.getResources(paquet.replace('.', '/'));
            while (ressources.hasMoreElements()) {
                ajouterUrl(urls, ressources.nextElement());
            }
        } catch (IOException e) {
            throw new IllegalStateException("Impossible de scanner le paquet " + paquet + ".", e);
        }

        for (int i = 0; i < urls.size(); i++) {
            URL url = urls.get(i);
            try {
                if ("file".equals(url.getProtocol())) {
                    listerDossier(new File(url.toURI()), paquet, noms);
                } else if ("jar".equals(url.getProtocol())) {
                    JarURLConnection connexion = (JarURLConnection) url.openConnection();
                    connexion.setUseCaches(false);
                    JarFile jar = connexion.getJarFile();
                    String prefixe = paquet.replace('.', '/') + "/";
                    try {
                        Enumeration<JarEntry> entrees = jar.entries();
                        while (entrees.hasMoreElements()) {
                            String entree = entrees.nextElement().getName();
                            if (entree.startsWith(prefixe) && entree.endsWith(".class")
                                    && entree.indexOf('$') < 0) {
                                String relative = entree.substring(
                                        prefixe.length(), entree.length() - 6);
                                ajouterNom(noms, paquet + "."
                                        + relative.replace('/', '.'));
                            }
                        }
                    } finally {
                        jar.close();
                    }
                }
            } catch (Exception e) {
                throw new IllegalStateException(
                        "Impossible de scanner les classes du paquet " + paquet + ".", e);
            }
        }
    }

    private static boolean estPaquetModele(String paquet) {
        for (String paquetModele : PAQUETS_MODELES) {
            if (paquetModele.equals(paquet)) {
                return true;
            }
        }
        return false;
    }

    private static void ajouterNom(ArrayList<String> noms, String nom) {
        if (!noms.contains(nom)) {
            noms.add(nom);
        }
    }

    private static void ajouterUrl(ArrayList<URL> urls, URL url) {
        String externe = url.toExternalForm();
        for (int i = 0; i < urls.size(); i++) {
            if (urls.get(i).toExternalForm().equals(externe)) {
                return;
            }
        }
        urls.add(url);
    }

    private static void listerDossier(File dossier, String paquet, ArrayList<String> noms) {
        File[] fichiers = dossier.listFiles();
        if (fichiers == null) {
            return;
        }
        for (int i = 0; i < fichiers.length; i++) {
            File fichier = fichiers[i];
            if (fichier.isDirectory()) {
                listerDossier(fichier, paquet + "." + fichier.getName(), noms);
            } else {
                String nomFichier = fichier.getName();
                if (nomFichier.endsWith(".class") && nomFichier.indexOf('$') < 0) {
                    ajouterNom(noms, paquet + "."
                            + nomFichier.substring(0, nomFichier.length() - 6));
                }
            }
        }
    }

    private static LinkedHashMap<String, RessourceDefinition> creerRessources() {
        LinkedHashMap<String, RessourceDefinition> ressources =
                new LinkedHashMap<String, RessourceDefinition>();
        for (int i = 0; i < CLASSES.size(); i++) {
            Class<?> type = CLASSES.get(i);
            ApjRessource marque = type.getAnnotation(ApjRessource.class);
            if (marque == null) {
                continue;
            }
            if (!ClassMAPTable.class.isAssignableFrom(type)) {
                throw new IllegalStateException(
                        "La ressource APJ " + marque.nom() + " doit étendre ClassMAPTable.");
            }
            if (marque.nom() == null || marque.nom().trim().isEmpty()) {
                throw new IllegalStateException(
                        "Nom de ressource APJ vide pour " + type.getName() + ".");
            }
            RessourceDefinition definition = construireDefinition(type, marque);
            if (ressources.containsKey(definition.nom)) {
                throw new IllegalStateException("Ressource APJ dupliquée : " + definition.nom);
            }
            ressources.put(definition.nom, definition);
        }
        return ressources;
    }

    private static RessourceDefinition construireDefinition(Class<?> modele,
            ApjRessource marque) {
        Class<?> classeLecture = marque.lecture() == ClassMAPTable.class
                ? modele
                : marque.lecture();

        ArrayList<String> champsLecture = new ArrayList<String>();
        ArrayList<String> champsTri = new ArrayList<String>();
        ArrayList<ChampEcriture> champsEcriture = new ArrayList<ChampEcriture>();
        ArrayList<FiltreDefinition> filtres = new ArrayList<FiltreDefinition>();

        ArrayList<ChampAnnote> lectures = champsAnnotes(classeLecture);
        for (int i = 0; i < lectures.size(); i++) {
            ChampAnnote champ = lectures.get(i);
            ApjChamp annotation = champ.annotation;
            if (annotation.lecture()) {
                champsLecture.add(champ.nom);
            }
            if (annotation.tri()) {
                champsTri.add(champ.nom);
            }
            if (annotation.filtre() != TypeFiltre.AUCUN) {
                filtres.add(new FiltreDefinition(champ.nom, annotation.filtre()));
            }
        }

        String[] supplementaires = marque.champsLectureSupplementaires();
        for (int i = 0; i < supplementaires.length; i++) {
            String nom = supplementaires[i];
            if (nom == null || nom.trim().isEmpty()) {
                throw new IllegalStateException(
                        "Champ de lecture supplémentaire vide pour " + marque.nom() + ".");
            }
            if (!existeChamp(classeLecture, nom)) {
                throw new IllegalStateException(
                        "Champ de lecture supplémentaire introuvable : " + nom
                                + " pour " + marque.nom() + ".");
            }
            if (!champsLecture.contains(nom)) {
                champsLecture.add(nom);
            }
        }

        ArrayList<ChampAnnote> ecritures = champsAnnotes(modele);
        for (int i = 0; i < ecritures.size(); i++) {
            ChampAnnote champ = ecritures.get(i);
            ApjChamp annotation = champ.annotation;
            if (annotation.ecriture()) {
                champsEcriture.add(new ChampEcriture(
                        champ.nom, annotation.obligatoire(), annotation.longueurMax(),
                        annotation.creationSeule()));
            }
        }

        RelationLiee[] relations = relationsDe(modele);
        DetailInfo detail = detailEnfantDe(modele);
        ActionRessource[] actions = actionsDe(modele);
        ChampDefinition[] champs = champsDe(modele, classeLecture, marque);

        boolean lectureSeule = marque.lectureSeule();
        if (lectureSeule && !champsEcriture.isEmpty()) {
            throw new IllegalStateException(
                    "La ressource APJ " + marque.nom()
                            + " est déclarée en lecture seule mais expose des champs en écriture.");
        }

        return new RessourceDefinition(
                marque.nom(),
                modele.getName(),
                classeLecture.getName(),
                marque.exposee(),
                lectureSeule,
                champsLecture.toArray(new String[champsLecture.size()]),
                champsEcriture.toArray(new ChampEcriture[champsEcriture.size()]),
                champsTri.toArray(new String[champsTri.size()]),
                filtres.toArray(new FiltreDefinition[filtres.size()]),
                relations,
                detail == null ? null : detail.nom,
                detail == null ? null : detail.liaison,
                actions,
                champs);
    }

    private static ChampDefinition[] champsDe(Class<?> modele, Class<?> classeLecture,
            ApjRessource marque) {
        LinkedHashMap<String, ChampDefinition> champs =
                new LinkedHashMap<String, ChampDefinition>();
        ArrayList<ChampAnnote> lectures = champsAnnotes(classeLecture);
        for (int i = 0; i < lectures.size(); i++) {
            ChampAnnote champ = lectures.get(i);
            Field field = champReflectif(classeLecture, champ.nom);
            if (field == null) {
                throw new IllegalStateException(
                        "Champ APJ introuvable : " + champ.nom + " pour " + marque.nom() + ".");
            }
            champs.put(champ.nom, creerChampDefinition(modele, field, champ.annotation, false));
        }
        ArrayList<ChampAnnote> modeles = champsAnnotes(modele);
        for (int i = 0; i < modeles.size(); i++) {
            ChampAnnote champ = modeles.get(i);
            if (champs.containsKey(champ.nom)) {
                continue;
            }
            Field field = champReflectif(modele, champ.nom);
            if (field == null) {
                throw new IllegalStateException(
                        "Champ APJ introuvable : " + champ.nom + " pour " + marque.nom() + ".");
            }
            champs.put(champ.nom, creerChampDefinition(modele, field, champ.annotation, false));
        }
        String[] supplementaires = marque.champsLectureSupplementaires();
        for (int i = 0; i < supplementaires.length; i++) {
            String nom = supplementaires[i];
            if (champs.containsKey(nom)) {
                continue;
            }
            Field field = champReflectif(classeLecture, nom);
            if (field == null) {
                throw new IllegalStateException(
                        "Champ de lecture supplémentaire introuvable : " + nom
                                + " pour " + marque.nom() + ".");
            }
            champs.put(nom, new ChampDefinition(
                    nom, typeChamp(field.getType()), true, false, false, false,
                    0, false, TypeFiltre.AUCUN, false, null, null));
        }
        if ("communes".equals(marque.nom()) || "fokontany".equals(marque.nom())) {
            champs.put("points", new ChampDefinition(
                    "points", "geoPoints", true, true, false, false,
                    0, false, TypeFiltre.AUCUN, true, null, null));
        } else if ("logements".equals(marque.nom())) {
            champs.put("points", new ChampDefinition(
                    "points", "geoPoints", true, false, false, false,
                    0, false, TypeFiltre.AUCUN, true, null, null));
        }
        return champs.values().toArray(new ChampDefinition[champs.size()]);
    }

    private static ChampDefinition creerChampDefinition(Class<?> modele, Field field,
            ApjChamp annotation, boolean virtuel) {
        String lookup = annotation.lookup() == null ? "" : annotation.lookup().trim();
        if (!lookup.isEmpty() && !LOOKUPS.containsKey(lookup)) {
            throw new IllegalStateException(
                    "Lookup APJ inconnu \"" + lookup + "\" pour le champ " + field.getName() + ".");
        }
        String nomChoix = annotation.choix() == null ? "" : annotation.choix().trim();
        String[] choix = nomChoix.isEmpty() ? null : resoudreChoix(modele, nomChoix, field.getName());
        return new ChampDefinition(
                field.getName(),
                typeChamp(field.getType()),
                annotation.lecture(),
                annotation.ecriture(),
                annotation.obligatoire(),
                annotation.creationSeule(),
                annotation.longueurMax(),
                annotation.tri(),
                annotation.filtre(),
                virtuel,
                lookup,
                choix);
    }

    private static String[] resoudreChoix(Class<?> modele, String nomChoix, String champ) {
        try {
            Field source = modele.getField(nomChoix);
            if (!Modifier.isStatic(source.getModifiers())) {
                throw new IllegalStateException(
                        "Le choix APJ " + nomChoix + " doit être statique (champ " + champ + ").");
            }
            Object valeur = source.get(null);
            if (!(valeur instanceof String[])) {
                throw new IllegalStateException(
                        "Le choix APJ " + nomChoix + " doit être un tableau String[] (champ "
                                + champ + ").");
            }
            return Arrays.copyOf((String[]) valeur, ((String[]) valeur).length);
        } catch (NoSuchFieldException e) {
            throw new IllegalStateException(
                    "Choix APJ introuvable : " + nomChoix + " pour le champ " + champ + ".", e);
        } catch (IllegalAccessException e) {
            throw new IllegalStateException(
                    "Choix APJ inaccessible : " + nomChoix + " pour le champ " + champ + ".", e);
        }
    }

    private static String typeChamp(Class<?> type) {
        if (type == String.class || type == char.class || type == Character.class) {
            return "string";
        }
        if (type == int.class || type == Integer.class
                || type == long.class || type == Long.class
                || type == short.class || type == Short.class
                || type == byte.class || type == Byte.class
                || type == double.class || type == Double.class
                || type == float.class || type == Float.class
                || type == BigDecimal.class) {
            return "number";
        }
        if (type == boolean.class || type == Boolean.class) {
            return "boolean";
        }
        if (type == Date.class || type == Timestamp.class
                || type == java.util.Date.class) {
            return "date";
        }
        throw new IllegalStateException("Type Java non pris en charge pour les métadonnées APJ : "
                + type.getName());
    }

    private static ArrayList<ChampAnnote> champsAnnotes(Class<?> type) {
        ArrayList<Class<?>> classes = hierarchie(type);
        ArrayList<ChampAnnote> champs = new ArrayList<ChampAnnote>();
        for (int i = 0; i < classes.size(); i++) {
            Field[] declares = classes.get(i).getDeclaredFields();
            for (int j = 0; j < declares.length; j++) {
                Field champ = declares[j];
                if (Modifier.isStatic(champ.getModifiers()) || champ.isSynthetic()) {
                    continue;
                }
                ApjChamp annotation = champ.getAnnotation(ApjChamp.class);
                if (annotation == null) {
                    continue;
                }
                champs.add(new ChampAnnote(champ.getName(), annotation));
            }
        }
        return champs;
    }

    private static ArrayList<Class<?>> hierarchie(Class<?> type) {
        ArrayList<Class<?>> classes = new ArrayList<Class<?>>();
        Class<?> courante = type;
        while (courante != null && courante != Object.class) {
            classes.add(courante);
            courante = courante.getSuperclass();
        }
        ArrayList<Class<?>> ordonnees = new ArrayList<Class<?>>();
        for (int i = classes.size() - 1; i >= 0; i--) {
            ordonnees.add(classes.get(i));
        }
        return ordonnees;
    }

    private static boolean existeChamp(Class<?> type, String nom) {
        return champReflectif(type, nom) != null;
    }

    private static Field champReflectif(Class<?> type, String nom) {
        Class<?> courante = type;
        while (courante != null && courante != Object.class) {
            try {
                return courante.getDeclaredField(nom);
            } catch (NoSuchFieldException e) {
                courante = courante.getSuperclass();
            }
        }
        return null;
    }

    private static RelationLiee[] relationsDe(Class<?> modele) {
        ApjRelation marque = modele.getAnnotation(ApjRelation.class);
        if (marque == null) {
            return new RelationLiee[0];
        }
        if (marque.nom() == null || marque.nom().trim().isEmpty()
                || marque.liaison() == null || marque.liaison().trim().isEmpty()) {
            throw new IllegalStateException(
                    "Relation APJ mal déclarée pour " + modele.getName() + ".");
        }
        return new RelationLiee[] {
            new RelationLiee(
                    marque.nom(),
                    marque.modele().getName(),
                    marque.champsLecture(),
                    marque.liaison(),
                    marque.apresWhere())
        };
    }

    private static ActionRessource[] actionsDe(Class<?> modele) {
        ApjAction[] marques = modele.getAnnotationsByType(ApjAction.class);
        ArrayList<ActionRessource> actions = new ArrayList<ActionRessource>();
        for (int i = 0; i < marques.length; i++) {
            if (marques[i].nom() == null || marques[i].nom().trim().isEmpty()) {
                throw new IllegalStateException(
                        "Action APJ sans nom pour " + modele.getName() + ".");
            }
            for (int j = 0; j < actions.size(); j++) {
                if (actions.get(j).nom.equals(marques[i].nom())) {
                    throw new IllegalStateException(
                            "Action APJ dupliquée : " + marques[i].nom());
                }
            }
            if (marques[i].type() == null) {
                throw new IllegalStateException(
                        "Action APJ sans type : " + marques[i].nom());
            }
            if (marques[i].type() == TypeAction.ENREGISTRER
                    && !ActionAvecCorps.class.isAssignableFrom(modele)) {
                throw new IllegalStateException(
                        "L'action APJ ENREGISTRER " + marques[i].nom()
                                + " exige une implémentation de ActionAvecCorps pour "
                                + modele.getName() + ".");
            }
            actions.add(new ActionRessource(
                    marques[i].nom(), marques[i].type(), marques[i].publiee()));
        }
        return actions.toArray(new ActionRessource[actions.size()]);
    }

    private static DetailInfo detailEnfantDe(Class<?> modele) {
        if (!ClassMere.class.isAssignableFrom(modele)) {
            return null;
        }
        ClassMere instance;
        try {
            instance = (ClassMere) instancier(modele.getName());
        } catch (Exception e) {
            throw new IllegalStateException(
                    "Impossible de lire la relation maître/détail de " + modele.getName(), e);
        }
        String nomClasseFille = instance.getNomClasseFille();
        if (nomClasseFille == null || nomClasseFille.trim().isEmpty()) {
            return null;
        }
        String liaisonFille = instance.getLiaisonFille();
        if (liaisonFille == null || liaisonFille.trim().isEmpty()) {
            throw new IllegalStateException(
                    "Liaison de classe fille absente pour " + modele.getName() + ".");
        }
        Class<?> classeFille;
        try {
            classeFille = Class.forName(nomClasseFille, false,
                    ApjRegistre.class.getClassLoader());
        } catch (ClassNotFoundException e) {
            throw new IllegalStateException(
                    "Classe fille APJ introuvable : " + nomClasseFille, e);
        }
        if (!ClassFille.class.isAssignableFrom(classeFille)) {
            throw new IllegalStateException(
                    "La classe fille APJ doit étendre ClassFille : " + nomClasseFille);
        }
        for (int i = 0; i < CLASSES.size(); i++) {
            Class<?> candidate = CLASSES.get(i);
            ApjRessource marque = candidate.getAnnotation(ApjRessource.class);
            if (marque != null && candidate.getName().equals(nomClasseFille)) {
                return new DetailInfo(marque.nom(), liaisonFille);
            }
        }
        throw new IllegalStateException(
                "Aucune ressource APJ annotée pour la classe fille " + nomClasseFille);
    }

    private static final class DetailInfo {
        final String nom;
        final String liaison;

        DetailInfo(String nom, String liaison) {
            this.nom = nom;
            this.liaison = liaison;
        }
    }

    private static LinkedHashMap<String, LookupDefinition> creerLookups() {
        LinkedHashMap<String, LookupDefinition> lookups =
                new LinkedHashMap<String, LookupDefinition>();
        for (int i = 0; i < CLASSES.size(); i++) {
            Class<?> type = CLASSES.get(i);
            ApjLookup marque = type.getAnnotation(ApjLookup.class);
            if (marque == null) {
                continue;
            }
            if (!ClassMAPTable.class.isAssignableFrom(type)) {
                throw new IllegalStateException(
                        "Le lookup APJ " + marque.nom() + " doit étendre ClassMAPTable.");
            }
            if (marque.nom() == null || marque.nom().trim().isEmpty()
                    || marque.recherche() == null || marque.recherche().trim().isEmpty()
                    || marque.libelles() == null || marque.libelles().length == 0
                    || marque.valeur() == null || marque.valeur().trim().isEmpty()) {
                throw new IllegalStateException(
                        "Lookup APJ mal déclaré pour " + type.getName() + ".");
            }
            validerChampsLookup(type, marque.contexte(), marque.nom(), "contexte");
            validerChampsLookup(type, marque.valeurs(), marque.nom(), "valeurs");
            LookupDefinition definition = new LookupDefinition(
                    marque.nom(),
                    type.getName(),
                    marque.recherche(),
                    marque.libelles(),
                    marque.valeur(),
                    marque.contexte(),
                    marque.valeurs());
            if (lookups.containsKey(definition.nom)) {
                throw new IllegalStateException("Lookup APJ dupliqué : " + definition.nom);
            }
            lookups.put(definition.nom, definition);
        }
        return lookups;
    }

    private static void validerChampsLookup(Class<?> type, String[] champs,
            String lookup, String groupe) {
        for (int i = 0; i < champs.length; i++) {
            String champ = champs[i];
            if (champ == null || champ.trim().isEmpty() || !existeChamp(type, champ)) {
                throw new IllegalStateException(
                        "Champ " + groupe + " introuvable pour le lookup " + lookup + ".");
            }
        }
    }
}
