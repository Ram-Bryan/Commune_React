package commune;

import bean.ClassMAPTable;
import java.sql.Connection;

public class Fokontany extends ClassMAPTable {
    private String id;
    private String idcommune;
    private String nom;

    public Fokontany() throws Exception {
        this.setNomTable("fokontany");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("FOK", "getseq_fokontany");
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

    public String getIdcommune() {
        return idcommune;
    }

    public void setIdcommune(String idcommune) {
        this.idcommune = idcommune;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

}
