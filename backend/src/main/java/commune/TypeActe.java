package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import api.action.ActionAvecCorps;
import api.annotation.ApjAction;
import api.annotation.ApjChamp;
import api.annotation.ApjLookup;
import api.annotation.ApjRessource;
import api.error.ApiException;
import api.json.RequeteJson;
import api.registre.ApjRegistre;
import api.registre.ChampEcriture;
import api.registre.RessourceDefinition;
import api.registre.TypeAction;
import api.registre.TypeFiltre;
import api.service.ApjRestService;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@ApjRessource(nom = "types-actes")
@ApjLookup(nom = "types-actes", recherche = "nom", libelles = {"nom"}, valeur = "id")
@ApjAction(nom = "enregistrer", type = TypeAction.ENREGISTRER, publiee = false)
public class TypeActe extends ClassMAPTable implements ActionAvecCorps {
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 30,
            creationSeule = true, tri = true)
    private String id;

    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 255,
            tri = true, filtre = TypeFiltre.TEXTE)
    private String nom;

    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 30,
            filtre = TypeFiltre.SELECT, choix = "OPERATIONS")
    private String operation;

    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double prix;

    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private int dureevaliditemois;

    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private int personnesmin = 1;

    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private int personnesmax;

    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private int ageminimum;

    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private int ciblepossible;

    public TypeActe() throws Exception {
        this.setNomTable("type_acte");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("TYA", "getseq_type_acte");
        this.setId(makePK(c));
    }

    @Override
    public String getTuppleID() {
        return id;
    }

    @Override
    public String getAttributIDName() {
        return "id";
    }

    @Override
    public String[] getMotCles() {
        return new String[]{};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getOperation() {
        return operation;
    }

    public void setOperation(String operation) {
        this.operation = operation;
    }

    public double getPrix() {
        return prix;
    }

    public void setPrix(double prix) {
        this.prix = prix;
    }

    public Integer getDureevaliditemois() {
        return dureevaliditemois == 0 ? null : Integer.valueOf(dureevaliditemois);
    }

    public void setDureevaliditemois(int dureevaliditemois) {
        this.dureevaliditemois = dureevaliditemois;
    }

    public int getPersonnesmin() {
        return personnesmin;
    }

    public void setPersonnesmin(int personnesmin) {
        this.personnesmin = personnesmin;
    }

    public Integer getPersonnesmax() {
        return personnesmax == 0 ? null : Integer.valueOf(personnesmax);
    }

    public void setPersonnesmax(int personnesmax) {
        this.personnesmax = personnesmax;
    }

    public Integer getAgeminimum() {
        return ageminimum == 0 ? null : Integer.valueOf(ageminimum);
    }

    public void setAgeminimum(int ageminimum) {
        this.ageminimum = ageminimum;
    }

    public int getCiblepossible() {
        return ciblepossible;
    }

    public void setCiblepossible(int ciblepossible) {
        this.ciblepossible = ciblepossible;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (nom == null || nom.trim().isEmpty()) {
            throw new ValidationException(
                    "Le nom du type d'acte est obligatoire.", "nom");
        }
        if (operation == null || operation.trim().isEmpty()) {
            throw new ValidationException(
                    "L'opération du type d'acte est obligatoire.", "operation");
        }
        boolean operationConnue = false;
        for (String valeur : OPERATIONS) {
            if (valeur.equals(operation)) operationConnue = true;
        }
        if (!operationConnue) {
            throw new ValidationException(
                    "L'opération du type d'acte n'est pas reconnue.", "operation");
        }
        if (prix < 0) {
            throw new ValidationException(
                    "Le tarif ne peut pas être négatif.", "prix");
        }
        if (dureevaliditemois < 0) {
            throw new ValidationException(
                    "La durée de validité ne peut pas être négative.", "dureevaliditemois");
        }
        if (personnesmin < 1) {
            throw new ValidationException(
                    "Le nombre minimum de personnes doit être positif.", "personnesmin");
        }
        if (personnesmax < 0) {
            throw new ValidationException(
                    "Le nombre maximum de personnes ne peut pas être négatif.", "personnesmax");
        }
        if (personnesmax > 0 && personnesmax < personnesmin) {
            throw new ValidationException(
                    "Le nombre maximum doit être supérieur ou égal au minimum.", "personnesmax");
        }
        if (ageminimum < 0) {
            throw new ValidationException(
                    "L'âge minimum ne peut pas être négatif.", "ageminimum");
        }
        if (ciblepossible != 0 && ciblepossible != 1) {
            throw new ValidationException(
                    "Le champ cible possible doit valoir 0 ou 1.", "ciblepossible");
        }
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }

    @Override
    public int insertToTable(Connection c) throws Exception {
        if (id == null || id.trim().isEmpty() || "0".equals(id)) {
            construirePK(c);
        }
        String sql = "INSERT INTO TYPE_ACTE (id, nom, operation, prix, "
                + "dureevaliditemois, personnesmin, personnesmax, ageminimum, ciblepossible) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement stmt = c.prepareStatement(sql)) {
            stmt.setString(1, id);
            stmt.setString(2, nom);
            stmt.setString(3, operation);
            stmt.setDouble(4, prix);
            setEntierNullable(stmt, 5, dureevaliditemois);
            stmt.setInt(6, personnesmin);
            setEntierNullable(stmt, 7, personnesmax);
            setEntierNullable(stmt, 8, ageminimum);
            stmt.setInt(9, ciblepossible);
            int retour = stmt.executeUpdate();
            if (retour == 0) {
                throw new SQLException("Aucune ligne insérée dans TYPE_ACTE.");
            }
            return retour;
        } catch (Exception e) {
            if (c != null) {
                try { c.rollback(); } catch (Exception ignored) { }
            }
            throw new Exception("Erreur insertion dans la table " + getNomTable()
                    + " : " + e.getMessage(), e);
        }
    }

    @Override
    public int updateToTable(Connection c) throws Exception {
        String sql = "UPDATE TYPE_ACTE SET nom=?, operation=?, prix=?, "
                + "dureevaliditemois=?, personnesmin=?, personnesmax=?, "
                + "ageminimum=?, ciblepossible=? WHERE id=?";
        try (PreparedStatement stmt = c.prepareStatement(sql)) {
            stmt.setString(1, nom);
            stmt.setString(2, operation);
            stmt.setDouble(3, prix);
            setEntierNullable(stmt, 4, dureevaliditemois);
            stmt.setInt(5, personnesmin);
            setEntierNullable(stmt, 6, personnesmax);
            setEntierNullable(stmt, 7, ageminimum);
            stmt.setInt(8, ciblepossible);
            stmt.setString(9, id);
            int retour = stmt.executeUpdate();
            if (retour == 0) {
                throw new SQLException("Aucune ligne mise à jour dans TYPE_ACTE.");
            }
            return retour;
        } catch (Exception e) {
            if (c != null) {
                try { c.rollback(); } catch (Exception ignored) { }
            }
            throw new Exception("Erreur update dans la table " + getNomTable()
                    + " : " + e.getMessage(), e);
        }
    }

    private static void setEntierNullable(PreparedStatement stmt, int index, int valeur)
            throws SQLException {
        if (valeur == 0) {
            stmt.setNull(index, Types.INTEGER);
        } else {
            stmt.setInt(index, valeur);
        }
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Acte acte = new Acte();
        acte.addAttributRecherchePrecis("idtypeacte");
        acte.setIdtypeacte(id);
        Acte[] actes = (Acte[]) CGenUtil.rechercher(acte, null, null, c, "");
        if (actes != null && actes.length > 0) {
            throw new ValidationException("Ce type d'acte est déjà utilisé.", "id");
        }

        TypeActeChamp champ = new TypeActeChamp();
        champ.addAttributRecherchePrecis("idtypeacte");
        champ.setIdtypeacte(id);
        TypeActeChamp[] champs = (TypeActeChamp[]) CGenUtil.rechercher(champ, null, null, c, "");
        if (champs != null && champs.length > 0) {
            throw new ValidationException(
                    "Ce type d'acte possède des champs configurés.", "id");
        }

        TypeActeNecessaire necessaireMere = new TypeActeNecessaire();
        necessaireMere.addAttributRecherchePrecis("idtypemere");
        necessaireMere.setIdtypemere(id);
        TypeActeNecessaire[] necessairesMere = (TypeActeNecessaire[]) CGenUtil.rechercher(
                necessaireMere, null, null, c, "");
        if (necessairesMere != null && necessairesMere.length > 0) {
            throw new ValidationException(
                    "Ce type d'acte est référencé comme type nécessaire.", "id");
        }

        TypeActeNecessaire necessaireRequis = new TypeActeNecessaire();
        necessaireRequis.addAttributRecherchePrecis("idtyperequis");
        necessaireRequis.setIdtyperequis(id);
        TypeActeNecessaire[] necessairesRequis = (TypeActeNecessaire[]) CGenUtil.rechercher(
                necessaireRequis, null, null, c, "");
        if (necessairesRequis != null && necessairesRequis.length > 0) {
            throw new ValidationException(
                    "Ce type d'acte est référencé comme type nécessaire.", "id");
        }
    }

    @Override
    public JsonObject executerAction(String id, JsonObject corps, Connection c)
            throws Exception {
        boolean creation = id == null;
        RessourceDefinition resParent = ApjRegistre.trouverRessource("types-actes");
        RessourceDefinition resChamps = ApjRegistre.trouverInterne("types-actes-champs");
        RessourceDefinition resNecessaires =
                ApjRegistre.trouverInterne("types-actes-necessaires");
        ChampEcriture[] specsChamps = filtrerSpecs(resChamps.champsEcriture,
                new String[]{"nomchamp", "obligatoire"});
        ChampEcriture[] specsNecessaires = filtrerSpecs(resNecessaires.champsEcriture,
                new String[]{"idtyperequis"});

        Map<String, List<String>> errors = new LinkedHashMap<String, List<String>>();
        ArrayList<String> clesAutorisees = new ArrayList<String>();
        clesAutorisees.add("parent");
        clesAutorisees.add("champs");
        clesAutorisees.add("necessaires");
        for (Map.Entry<String, JsonElement> entree : corps.entrySet()) {
            if (!clesAutorisees.contains(entree.getKey())) {
                ajouterErreur(errors, entree.getKey(), "Champ non autorisé.");
            }
        }

        JsonElement parentElement = corps.get("parent");
        JsonObject parentJson = null;
        RequeteJson parentBody = null;
        if (parentElement == null || parentElement.isJsonNull()
                || !parentElement.isJsonObject()) {
            ajouterErreur(errors, "parent", "Le champ parent doit être un objet.");
        } else {
            parentJson = parentElement.getAsJsonObject();
            parentBody = new RequeteJson(parentJson, resParent.champsEcriture,
                    this, "parent.", creation);
            verifierSansLever(parentBody, errors);
        }

        JsonArray champsTableau = lireTableau(corps, "champs", errors);
        JsonArray necessairesTableau = lireTableau(corps, "necessaires", errors);

        ArrayList<LigneChamp> champs = new ArrayList<LigneChamp>();
        for (int i = 0; i < champsTableau.size(); i++) {
            String prefixe = "champs[" + i + "]";
            JsonElement element = champsTableau.get(i);
            if (element == null || !element.isJsonObject()) {
                ajouterErreur(errors, prefixe,
                        "Chaque ligne de champs doit être un objet JSON.");
                continue;
            }
            TypeActeChamp cible = new TypeActeChamp();
            RequeteJson ligneBody = new RequeteJson(element.getAsJsonObject(),
                    specsChamps, cible, prefixe + ".", true);
            verifierSansLever(ligneBody, errors);
            champs.add(new LigneChamp(ligneBody, cible));
        }

        ArrayList<LigneNecessaire> necessaires = new ArrayList<LigneNecessaire>();
        for (int i = 0; i < necessairesTableau.size(); i++) {
            String prefixe = "necessaires[" + i + "]";
            JsonElement element = necessairesTableau.get(i);
            if (element == null || !element.isJsonObject()) {
                ajouterErreur(errors, prefixe,
                        "Chaque ligne de nécessaires doit être un objet JSON.");
                continue;
            }
            TypeActeNecessaire cible = new TypeActeNecessaire();
            RequeteJson ligneBody = new RequeteJson(element.getAsJsonObject(),
                    specsNecessaires, cible, prefixe + ".", true);
            verifierSansLever(ligneBody, errors);
            necessaires.add(new LigneNecessaire(ligneBody, cible));
        }

        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }

        parentBody.appliquer(this);
        String refUser = refUser();
        try {
            if (creation) {
                createObject(refUser, c);
            } else {
                updateObject(refUser, c);
            }
        } catch (Exception e) {
            ApiException erreur = mapperErreurParent(e);
            if (erreur != null) {
                throw erreur;
            }
            throw e;
        }
        String parentId = getId();

        if (!creation) {
            supprimerEnfants(c, "DELETE FROM TYPE_ACTE_CHAMP WHERE IDTYPEACTE = ?", parentId);
            supprimerEnfants(c,
                    "DELETE FROM TYPE_ACTE_NECESSAIRE WHERE IDTYPEMERE = ?", parentId);
        }

        for (int i = 0; i < champs.size(); i++) {
            LigneChamp ligne = champs.get(i);
            try {
                ligne.body.appliquer(ligne.cible);
                ligne.cible.setIdtypeacte(parentId);
                ligne.cible.setUserEJBBean(getUserEJBBean());
                ligne.cible.createObject(refUser, c);
            } catch (Exception e) {
                ApiException erreur = mapperErreurLigne("champs[" + i + "]", e);
                if (erreur != null) {
                    throw erreur;
                }
                throw e;
            }
        }

        for (int i = 0; i < necessaires.size(); i++) {
            LigneNecessaire ligne = necessaires.get(i);
            try {
                ligne.body.appliquer(ligne.cible);
                ligne.cible.setIdtypemere(parentId);
                ligne.cible.setUserEJBBean(getUserEJBBean());
                ligne.cible.createObject(refUser, c);
            } catch (Exception e) {
                ApiException erreur = mapperErreurLigne("necessaires[" + i + "]", e);
                if (erreur != null) {
                    throw erreur;
                }
                throw e;
            }
        }

        JsonObject reponse = new JsonObject();
        reponse.add("parent", RequeteJson.versJson(this, resParent.champsLecture));

        TypeActeChamp filtreChamps = new TypeActeChamp();
        filtreChamps.addAttributRecherchePrecis("idtypeacte");
        filtreChamps.setIdtypeacte(parentId);
        TypeActeChamp[] champsEnregistres = (TypeActeChamp[]) CGenUtil.rechercher(
                filtreChamps, null, null, c, " ORDER BY id ASC");
        JsonArray champsSortie = new JsonArray();
        if (champsEnregistres != null) {
            for (int i = 0; i < champsEnregistres.length; i++) {
                champsSortie.add(RequeteJson.versJson(
                        champsEnregistres[i], resChamps.champsLecture));
            }
        }
        reponse.add("champs", champsSortie);

        TypeActeNecessaire filtreNecessaires = new TypeActeNecessaire();
        filtreNecessaires.addAttributRecherchePrecis("idtypemere");
        filtreNecessaires.setIdtypemere(parentId);
        TypeActeNecessaire[] necessairesEnregistres = (TypeActeNecessaire[]) CGenUtil.rechercher(
                filtreNecessaires, null, null, c, " ORDER BY id ASC");
        JsonArray necessairesSortie = new JsonArray();
        if (necessairesEnregistres != null) {
            for (int i = 0; i < necessairesEnregistres.length; i++) {
                necessairesSortie.add(RequeteJson.versJson(
                        necessairesEnregistres[i], resNecessaires.champsLecture));
            }
        }
        reponse.add("necessaires", necessairesSortie);
        return reponse;
    }

    @Override
    public String idResultat(JsonObject reponse) {
        return getId();
    }

    private static final class LigneChamp {
        final RequeteJson body;
        final TypeActeChamp cible;

        LigneChamp(RequeteJson body, TypeActeChamp cible) {
            this.body = body;
            this.cible = cible;
        }
    }

    private static final class LigneNecessaire {
        final RequeteJson body;
        final TypeActeNecessaire cible;

        LigneNecessaire(RequeteJson body, TypeActeNecessaire cible) {
            this.body = body;
            this.cible = cible;
        }
    }

    private static ChampEcriture[] filtrerSpecs(ChampEcriture[] source,
            String[] nomsAutorises) {
        ArrayList<ChampEcriture> resultat = new ArrayList<ChampEcriture>();
        for (int i = 0; i < source.length; i++) {
            for (int j = 0; j < nomsAutorises.length; j++) {
                if (source[i].nom.equals(nomsAutorises[j])) {
                    resultat.add(source[i]);
                    break;
                }
            }
        }
        return resultat.toArray(new ChampEcriture[resultat.size()]);
    }

    private static void verifierSansLever(RequeteJson requete,
            Map<String, List<String>> errors) {
        try {
            requete.verifier();
        } catch (ApiException e) {
            fusionnerErreurs(errors, e.getErrors());
        }
    }

    private static JsonArray lireTableau(JsonObject corps, String champ,
            Map<String, List<String>> errors) {
        JsonElement element = corps.get(champ);
        if (element == null) {
            return new JsonArray();
        }
        if (!element.isJsonArray()) {
            ajouterErreur(errors, champ,
                    "Le champ " + champ + " doit être un tableau.");
            return new JsonArray();
        }
        return element.getAsJsonArray();
    }

    private static void fusionnerErreurs(Map<String, List<String>> cible,
            Map<String, List<String>> source) {
        for (Map.Entry<String, List<String>> entree : source.entrySet()) {
            List<String> messages = cible.get(entree.getKey());
            if (messages == null) {
                messages = new ArrayList<String>();
                cible.put(entree.getKey(), messages);
            }
            for (String message : entree.getValue()) {
                if (!messages.contains(message)) {
                    messages.add(message);
                }
            }
        }
    }

    private static void ajouterErreur(Map<String, List<String>> errors,
            String cle, String message) {
        String cleEffective = cle == null || cle.trim().isEmpty() ? "global" : cle.trim();
        List<String> messages = errors.get(cleEffective);
        if (messages == null) {
            messages = new ArrayList<String>();
            errors.put(cleEffective, messages);
        }
        if (!messages.contains(message)) {
            messages.add(message);
        }
    }

    private static ApiException mapperErreurParent(Exception e) {
        if (!ApjRestService.estValidation(e)) {
            return null;
        }
        String champ = ApjRestService.champValidation(e);
        String cle = champ == null || champ.trim().isEmpty()
                ? "parent" : "parent." + champ.trim();
        return ApiException.champInvalide(cle, ApjRestService.messageValidation(e));
    }

    private static ApiException mapperErreurLigne(String prefixe, Exception e) {
        if (!ApjRestService.estValidation(e)) {
            return null;
        }
        String champ = ApjRestService.champValidation(e);
        String cle = champ == null || champ.trim().isEmpty()
                ? prefixe : prefixe + "." + champ.trim();
        return ApiException.champInvalide(cle, ApjRestService.messageValidation(e));
    }

    private static void supprimerEnfants(Connection c, String sql, String parentId)
            throws SQLException {
        try (PreparedStatement stmt = c.prepareStatement(sql)) {
            stmt.setString(1, parentId);
            stmt.executeUpdate();
        }
    }

    private String refUser() {
        if (getUserEJBBean() == null || getUserEJBBean().getUser() == null) {
            return "0";
        }
        String ref = getUserEJBBean().getUser().getTuppleID();
        if (ref != null && ref.contains("/")) {
            ref = ref.split("/")[0];
        }
        return ref == null || ref.isEmpty() ? "0" : ref;
    }

    public static final String[] OPERATIONS = {
        "NAISSANCE", "DECES", "MARIAGE", "DIVORCE", "RESIDENCE",
        "CERTIFICATION", "LEGALISATION", "DEMENAGEMENT", "CIN", "AUTRE"
    };

    public java.util.List<affichage.Liste> getListes() throws Exception {
        java.util.List<affichage.Liste> listes = new java.util.ArrayList<>();
        listes.add(new affichage.Liste("operation", OPERATIONS, "operation"));
        return listes;
    }

}
