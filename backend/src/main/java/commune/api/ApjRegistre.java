package commune.api;

import bean.ClassMAPTable;
import commune.Acte;
import commune.ActeLib;
import commune.ActePersonne;
import commune.Commune;
import commune.CommuneLib;
import commune.Fokontany;
import commune.FokontanyLib;
import commune.Logement;
import commune.LogementLib;
import commune.PersonneLib;
import commune.ResidenceActuelleLib;
import commune.TypeActe;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;

/**
 * Registre explicite des ressources et lookups exposés par l'API APJ.
 *
 * Aucune classe, table, colonne ou action n'est lue depuis la requête HTTP :
 * tout ce qui est accessible doit être déclaré ici.
 */
final class ApjRegistre {

    enum TypeFiltre {
        TEXTE,
        SELECT,
        NOMBRE,
        DATE,
        BOOLEEN
    }

    enum TypeAction {
        VALIDER,
        ANNULER
    }

    static final class ChampEcriture {
        final String nom;
        final boolean obligatoire;
        final int longueurMax;

        ChampEcriture(String nom, boolean obligatoire, int longueurMax) {
            this.nom = nom;
            this.obligatoire = obligatoire;
            this.longueurMax = longueurMax;
        }
    }

    static final class FiltreDefinition {
        final String nom;
        final TypeFiltre type;

        FiltreDefinition(String nom, TypeFiltre type) {
            this.nom = nom;
            this.type = type;
        }
    }

    static final class RelationLiee {
        final String nom;
        final String classeModele;
        final String[] champsLecture;
        final String champLiaison;
        final String apresWhere;

        RelationLiee(String nom, String classeModele, String[] champsLecture,
                String champLiaison, String apresWhere) {
            this.nom = nom;
            this.classeModele = classeModele;
            this.champsLecture = champsLecture;
            this.champLiaison = champLiaison;
            this.apresWhere = apresWhere;
        }
    }

    static final class ActionRessource {
        final String nom;
        final TypeAction type;

        ActionRessource(String nom, TypeAction type) {
            this.nom = nom;
            this.type = type;
        }
    }

    static final class RessourceDefinition {
        final String nom;
        final String classeModele;
        final String classeLecture;
        final boolean exposee;
        final String[] champsLecture;
        final ChampEcriture[] champsEcriture;
        final String[] champsTri;
        final LinkedHashMap<String, FiltreDefinition> filtres;
        final RelationLiee[] relations;
        final String detailEnfant;
        final LinkedHashMap<String, ActionRessource> actions;

        RessourceDefinition(String nom, String classeModele, String classeLecture,
                boolean exposee, String[] champsLecture, ChampEcriture[] champsEcriture,
                String[] champsTri, FiltreDefinition[] filtres, RelationLiee[] relations,
                String detailEnfant, ActionRessource[] actions) {
            this.nom = nom;
            this.classeModele = classeModele;
            this.classeLecture = classeLecture;
            this.exposee = exposee;
            this.champsLecture = champsLecture;
            this.champsEcriture = champsEcriture;
            this.champsTri = champsTri;
            this.filtres = creerMapFiltres(filtres);
            this.relations = relations == null ? new RelationLiee[0] : relations;
            this.detailEnfant = detailEnfant;
            this.actions = creerMapActions(actions);
        }
    }

    static final class LookupDefinition {
        final String nom;
        final String classeModele;
        final String champRecherche;
        final String[] champsLibelle;
        final String champValeur;

        LookupDefinition(String nom, String classeModele, String champRecherche,
                String[] champsLibelle, String champValeur) {
            this.nom = nom;
            this.classeModele = classeModele;
            this.champRecherche = champRecherche;
            this.champsLibelle = champsLibelle;
            this.champValeur = champValeur;
        }
    }

    private static final LinkedHashMap<String, RessourceDefinition> RESSOURCES = creerRessources();
    private static final LinkedHashMap<String, LookupDefinition> LOOKUPS = creerLookups();

    private ApjRegistre() {
    }

    static ClassMAPTable instancier(String nomClasse) throws Exception {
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

    static String[] nomsRessourcesExposees() {
        List<String> noms = new ArrayList<String>();
        for (RessourceDefinition ressource : RESSOURCES.values()) {
            if (ressource.exposee) {
                noms.add(ressource.nom);
            }
        }
        return noms.toArray(new String[noms.size()]);
    }

    static String[] nomsLookups() {
        return LOOKUPS.keySet().toArray(new String[LOOKUPS.size()]);
    }

    static RessourceDefinition trouverRessource(String nom) throws ApiException {
        RessourceDefinition ressource = RESSOURCES.get(nom);
        if (ressource == null || !ressource.exposee) {
            throw ApiException.introuvable("Ressource APJ inconnue.");
        }
        return ressource;
    }

    static RessourceDefinition trouverInterne(String nom) throws ApiException {
        RessourceDefinition ressource = RESSOURCES.get(nom);
        if (ressource == null) {
            throw ApiException.introuvable("Ressource APJ inconnue.");
        }
        return ressource;
    }

    static LookupDefinition trouverLookup(String nom) throws ApiException {
        LookupDefinition lookup = LOOKUPS.get(nom);
        if (lookup == null) {
            throw ApiException.introuvable("Ressource de lookup inconnue.");
        }
        return lookup;
    }

    private static LinkedHashMap<String, FiltreDefinition> creerMapFiltres(FiltreDefinition[] filtres) {
        LinkedHashMap<String, FiltreDefinition> map =
                new LinkedHashMap<String, FiltreDefinition>();
        if (filtres != null) {
            for (int i = 0; i < filtres.length; i++) {
                map.put(filtres[i].nom, filtres[i]);
            }
        }
        return map;
    }

    private static LinkedHashMap<String, ActionRessource> creerMapActions(ActionRessource[] actions) {
        LinkedHashMap<String, ActionRessource> map =
                new LinkedHashMap<String, ActionRessource>();
        if (actions != null) {
            for (int i = 0; i < actions.length; i++) {
                map.put(actions[i].nom, actions[i]);
            }
        }
        return map;
    }

    private static ChampEcriture[] champs(ChampEcriture... champs) {
        return champs;
    }

    private static ChampEcriture requis(String nom, int longueurMax) {
        return new ChampEcriture(nom, true, longueurMax);
    }

    private static ChampEcriture optionnel(String nom, int longueurMax) {
        return new ChampEcriture(nom, false, longueurMax);
    }

    private static String[] liste(String... valeurs) {
        return Arrays.asList(valeurs).toArray(new String[valeurs.length]);
    }

    private static FiltreDefinition filtre(String nom, TypeFiltre type) {
        return new FiltreDefinition(nom, type);
    }

    private static FiltreDefinition[] filtres(FiltreDefinition... filtres) {
        return filtres;
    }

    private static RelationLiee relation(String nom, Class<?> modele, String[] champsLecture,
            String champLiaison, String apresWhere) {
        return new RelationLiee(nom, modele.getName(), champsLecture, champLiaison, apresWhere);
    }

    private static RelationLiee[] relations(RelationLiee... relations) {
        return relations;
    }

    private static ActionRessource action(String nom, TypeAction type) {
        return new ActionRessource(nom, type);
    }

    private static ActionRessource[] actions(ActionRessource... actions) {
        return actions;
    }

    private static LinkedHashMap<String, RessourceDefinition> creerRessources() {
        LinkedHashMap<String, RessourceDefinition> ressources =
                new LinkedHashMap<String, RessourceDefinition>();

        ressources.put("communes", new RessourceDefinition(
                "communes", Commune.class.getName(), CommuneLib.class.getName(), true,
                liste("id", "nom"),
                champs(requis("nom", 255)),
                liste("id", "nom"),
                filtres(filtre("nom", TypeFiltre.TEXTE)),
                relations(), null, actions()));

        ressources.put("fokontany", new RessourceDefinition(
                "fokontany", Fokontany.class.getName(), FokontanyLib.class.getName(), true,
                liste("id", "idcommune", "nom", "communelib", "nombrelogements"),
                champs(requis("idcommune", 255), requis("nom", 255)),
                liste("id", "nom"),
                filtres(
                        filtre("nom", TypeFiltre.TEXTE),
                        filtre("idcommune", TypeFiltre.SELECT)),
                relations(), null, actions()));

        ressources.put("logements", new RessourceDefinition(
                "logements", Logement.class.getName(), LogementLib.class.getName(), true,
                liste("id", "idfokontany", "nom", "longitude", "latitude",
                        "fokontanylib", "idcommune", "communelib", "nombrepersonnes"),
                champs(
                        requis("idfokontany", 255),
                        optionnel("nom", 255),
                        optionnel("longitude", 0),
                        optionnel("latitude", 0)),
                liste("id", "nom", "nombrepersonnes"),
                filtres(
                        filtre("nom", TypeFiltre.TEXTE),
                        filtre("idfokontany", TypeFiltre.SELECT),
                        filtre("nombrepersonnes", TypeFiltre.NOMBRE)),
                relations(relation(
                        "occupants", ResidenceActuelleLib.class,
                        liste("idpersonne", "nom", "prenom", "personne"),
                        "idlogement",
                        " ORDER BY LOWER(nom), LOWER(prenom), idpersonne")),
                null, actions()));

        ressources.put("actes", new RessourceDefinition(
                "actes", Acte.class.getName(), ActeLib.class.getName(), true,
                liste("id", "idtypeacte", "idcommune", "iddemandeur", "dateacte",
                        "dateevenement", "idlogement", "montant", "etat", "dateexpiration",
                        "idacteprecedent", "idactecible", "designation", "iduser",
                        "typeactelib", "communelib", "demandeurlib", "etatlib"),
                champs(
                        requis("idtypeacte", 255),
                        requis("idcommune", 255),
                        requis("iddemandeur", 255),
                        requis("dateacte", 0),
                        optionnel("dateevenement", 0),
                        optionnel("idlogement", 255),
                        optionnel("designation", 255)),
                liste("id", "dateacte"),
                filtres(
                        filtre("idtypeacte", TypeFiltre.SELECT),
                        filtre("idcommune", TypeFiltre.SELECT),
                        filtre("iddemandeur", TypeFiltre.SELECT),
                        filtre("dateacte", TypeFiltre.DATE),
                        filtre("dateevenement", TypeFiltre.DATE),
                        filtre("montant", TypeFiltre.NOMBRE)),
                relations(), "acte-personne",
                actions(
                        action("valider", TypeAction.VALIDER),
                        action("annuler", TypeAction.ANNULER))));

        ressources.put("acte-personne", new RessourceDefinition(
                "acte-personne", ActePersonne.class.getName(), ActePersonne.class.getName(),
                false,
                liste("id", "idacte", "idpersonne"),
                champs(requis("idpersonne", 255)),
                liste("id"),
                filtres(),
                relations(), null, actions()));

        return ressources;
    }

    private static LookupDefinition lookup(String nom, Class<?> modele,
            String champRecherche, String[] champsLibelle, String champValeur) {
        return new LookupDefinition(nom, modele.getName(), champRecherche,
                champsLibelle, champValeur);
    }

    private static LinkedHashMap<String, LookupDefinition> creerLookups() {
        LinkedHashMap<String, LookupDefinition> lookups =
                new LinkedHashMap<String, LookupDefinition>();
        LookupDefinition[] definitions = new LookupDefinition[] {
            lookup("communes", Commune.class, "nom", liste("nom"), "id"),
            lookup("fokontany", Fokontany.class, "nom", liste("nom"), "id"),
            lookup("logements", Logement.class, "nom", liste("nom"), "id"),
            lookup("personnes", PersonneLib.class, "nomcomplet",
                    liste("nomcomplet", "prenom", "nom"), "id"),
            lookup("types-actes", TypeActe.class, "nom", liste("nom"), "id")
        };
        for (int i = 0; i < definitions.length; i++) {
            lookups.put(definitions[i].nom, definitions[i]);
        }
        return lookups;
    }
}
