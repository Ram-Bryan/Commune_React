package commune;

import java.sql.Date;

public class ActePersonneLib extends ActePersonne {
    private String idtypeacte;
    private String typeactelib;
    private Date dateacte;
    private double montant;
    private String iddemandeur;
    private String demandeurlib;
    private String communelib;
    private String etatlib;

    public ActePersonneLib() throws Exception {
        this.setNomTable("acte_personne_lib");
    }

    public String getIdtypeacte() {
        return idtypeacte;
    }

    public void setIdtypeacte(String idtypeacte) {
        this.idtypeacte = idtypeacte;
    }

    public String getTypeactelib() {
        return typeactelib;
    }

    public void setTypeactelib(String typeactelib) {
        this.typeactelib = typeactelib;
    }

    public Date getDateacte() {
        return dateacte;
    }

    public void setDateacte(Date dateacte) {
        this.dateacte = dateacte;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }

    public String getIddemandeur() {
        return iddemandeur;
    }

    public void setIddemandeur(String iddemandeur) {
        this.iddemandeur = iddemandeur;
    }

    public String getDemandeurlib() {
        return demandeurlib;
    }

    public void setDemandeurlib(String demandeurlib) {
        this.demandeurlib = demandeurlib;
    }

    public String getCommunelib() {
        return communelib;
    }

    public void setCommunelib(String communelib) {
        this.communelib = communelib;
    }

    public String getEtatlib() {
        return etatlib;
    }

    public void setEtatlib(String etatlib) {
        this.etatlib = etatlib;
    }

}
