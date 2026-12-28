package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjLookup;
import commune.api.annotation.ApjRessource;
import commune.api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Types;

@ApjRessource(nom = "types-actes")
@ApjLookup(nom = "types-actes", recherche = "nom", libelles = {"nom"}, valeur = "id")
public class TypeActe extends ClassMAPTable {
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
