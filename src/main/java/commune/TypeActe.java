package commune;

import bean.ClassMAPTable;
import java.sql.Connection;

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
