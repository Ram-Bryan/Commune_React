package commune;

import bean.ClassMAPTable;
import java.sql.Connection;
import java.sql.Date;

public class Residence extends ClassMAPTable {
    private String id;
    private String idpersonne;
    private String idlogement;
    private Date datedebut;
    private Date datefin;
    private String idactedebut;

    public Residence() throws Exception {
        this.setNomTable("residence");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("RES", "getseq_residence");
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

    public String getIdpersonne() {
        return idpersonne;
    }

    public void setIdpersonne(String idpersonne) {
        this.idpersonne = idpersonne;
    }

    public String getIdlogement() {
        return idlogement;
    }

    public void setIdlogement(String idlogement) {
        this.idlogement = idlogement;
    }

    public Date getDatedebut() {
        return datedebut;
    }

    public void setDatedebut(Date datedebut) {
        this.datedebut = datedebut;
    }

    public Date getDatefin() {
        return datefin;
    }

    public void setDatefin(Date datefin) {
        this.datefin = datefin;
    }

    public String getIdactedebut() {
        return idactedebut;
    }

    public void setIdactedebut(String idactedebut) {
        this.idactedebut = idactedebut;
    }

}
