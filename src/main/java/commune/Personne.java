package commune;

import bean.ClassMAPTable;
import java.sql.Connection;
import java.sql.Date;

public class Personne extends ClassMAPTable {
    private String id;
    private String nom;
    private String prenom;
    private String idsexe;
    private Date datenaissance;
    private String lieunaissance;
    private String idpere;
    private String idmere;
    private Date datedeces;

    public Personne() throws Exception {
        this.setNomTable("personne");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("PER", "getseq_personne");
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

    public String getPrenom() {
        return prenom;
    }

    public void setPrenom(String prenom) {
        this.prenom = prenom;
    }

    public String getIdsexe() {
        return idsexe;
    }

    public void setIdsexe(String idsexe) {
        this.idsexe = idsexe;
    }

    public Date getDatenaissance() {
        return datenaissance;
    }

    public void setDatenaissance(Date datenaissance) {
        this.datenaissance = datenaissance;
    }

    public String getLieunaissance() {
        return lieunaissance;
    }

    public void setLieunaissance(String lieunaissance) {
        this.lieunaissance = lieunaissance;
    }

    public String getIdpere() {
        return idpere;
    }

    public void setIdpere(String idpere) {
        this.idpere = idpere;
    }

    public String getIdmere() {
        return idmere;
    }

    public void setIdmere(String idmere) {
        this.idmere = idmere;
    }

    public Date getDatedeces() {
        return datedeces;
    }

    public void setDatedeces(Date datedeces) {
        this.datedeces = datedeces;
    }

}
