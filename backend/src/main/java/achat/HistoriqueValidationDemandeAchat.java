package achat;

import bean.ClassMAPTable;

import java.sql.Connection;
import java.sql.Date;

public class HistoriqueValidationDemandeAchat extends ClassMAPTable {

    private String id;
    private String iddmdachat;
    private String refuser;
    private String nomuser;
    private Date daty;
    private String heure;

    public HistoriqueValidationDemandeAchat() {
        setNomTable("HISTORIQUEVALIDATIONDMDACHAT");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("HVD", "GETSEQ_HISTOVALIDATIONDMD");
        setId(makePK(c));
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
        return new String[]{"id", "iddmdachat", "nomuser"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, iddmdachat, nomuser};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIddmdachat() {
        return iddmdachat;
    }

    public void setIddmdachat(String iddmdachat) {
        this.iddmdachat = iddmdachat;
    }

    public String getRefuser() {
        return refuser;
    }

    public void setRefuser(String refuser) {
        this.refuser = refuser;
    }

    public String getNomuser() {
        return nomuser;
    }

    public void setNomuser(String nomuser) {
        this.nomuser = nomuser;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getHeure() {
        return heure;
    }

    public void setHeure(String heure) {
        this.heure = heure;
    }
}
