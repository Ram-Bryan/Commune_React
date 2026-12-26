package commune;

import bean.ClassMAPTable;
import commune.api.annotation.ApjLookup;
import java.sql.Connection;

@ApjLookup(nom = "types-actes", recherche = "nom", libelles = {"nom"}, valeur = "id")
public class TypeActe extends ClassMAPTable {
    private String id;
    private String nom;
    private String operation;
    private double prix;
    private int dureevaliditemois;
    private int personnesmin;
    private int personnesmax;
    private int ageminimum;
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

    public int getDureevaliditemois() {
        return dureevaliditemois;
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

    public int getPersonnesmax() {
        return personnesmax;
    }

    public void setPersonnesmax(int personnesmax) {
        this.personnesmax = personnesmax;
    }

    public int getAgeminimum() {
        return ageminimum;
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
        if (nom == null || nom.trim().isEmpty()) throw new Exception("Le nom du type d'acte est obligatoire.");
        boolean operationConnue = false;
        for (String valeur : OPERATIONS) {
            if (valeur.equals(operation)) operationConnue = true;
        }
        if (!operationConnue) throw new Exception("L'opération du type d'acte n'est pas reconnue.");
        if (prix < 0) throw new Exception("Le tarif ne peut pas être négatif.");
        if (personnesmin < 1) throw new Exception("Le nombre minimum de personnes doit être positif.");
        if (personnesmax > 0 && personnesmax < personnesmin) {
            throw new Exception("Le nombre maximum doit être supérieur ou égal au minimum.");
        }
        if (ageminimum < 0 || dureevaliditemois < 0) {
            throw new Exception("L'âge minimum et la durée de validité ne peuvent pas être négatifs.");
        }
        if (ciblepossible != 0 && ciblepossible != 1) {
            throw new Exception("Le champ cible possible doit valoir 0 ou 1.");
        }
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Acte acte = new Acte();
        acte.setIdtypeacte(id);
        Acte[] actes = (Acte[]) bean.CGenUtil.rechercher(acte, null, null, c,
                " AND idtypeacte='" + id + "'");
        if (actes != null && actes.length > 0) throw new Exception("Ce type d'acte est déjà utilisé.");

        TypeActeChamp champ = new TypeActeChamp();
        champ.setIdtypeacte(id);
        TypeActeChamp[] champs = (TypeActeChamp[]) bean.CGenUtil.rechercher(champ, null, null, c,
                " AND idtypeacte='" + id + "'");
        if (champs != null && champs.length > 0) throw new Exception("Ce type d'acte possède des champs configurés.");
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
