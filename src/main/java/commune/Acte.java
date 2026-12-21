package commune;

import bean.ClassMere;
import java.sql.Connection;
import java.sql.Date;

public class Acte extends ClassMere {
    private String id;
    private String idtypeacte;
    private String idcommune;
    private String iddemandeur;
    private Date dateacte;
    private Date dateevenement;
    private String idlogement;
    private double montant;
    private Date dateexpiration;
    private String idacteprecedent;
    private String idactecible;
    private String designation;

    public Acte() throws Exception {
        this.setNomTable("acte");
        this.setNomClasseFille("commune.ActePersonne");
        this.setLiaisonFille("idacte");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("ACT", "getseq_acte");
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

    public String getIdtypeacte() {
        return idtypeacte;
    }

    public void setIdtypeacte(String idtypeacte) {
        this.idtypeacte = idtypeacte;
    }

    public String getIdcommune() {
        return idcommune;
    }

    public void setIdcommune(String idcommune) {
        this.idcommune = idcommune;
    }

    public String getIddemandeur() {
        return iddemandeur;
    }

    public void setIddemandeur(String iddemandeur) {
        this.iddemandeur = iddemandeur;
    }

    public Date getDateacte() {
        return dateacte;
    }

    public void setDateacte(Date dateacte) {
        this.dateacte = dateacte;
    }

    public Date getDateevenement() {
        return dateevenement;
    }

    public void setDateevenement(Date dateevenement) {
        this.dateevenement = dateevenement;
    }

    public String getIdlogement() {
        return idlogement;
    }

    public void setIdlogement(String idlogement) {
        this.idlogement = idlogement;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }

    public Date getDateexpiration() {
        return dateexpiration;
    }

    public void setDateexpiration(Date dateexpiration) {
        this.dateexpiration = dateexpiration;
    }

    public String getIdacteprecedent() {
        return idacteprecedent;
    }

    public void setIdacteprecedent(String idacteprecedent) {
        this.idacteprecedent = idacteprecedent;
    }

    public String getIdactecible() {
        return idactecible;
    }

    public void setIdactecible(String idactecible) {
        this.idactecible = idactecible;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

}
