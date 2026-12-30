package stock;

import bean.ClassMere;

import java.sql.Connection;
import java.sql.Date;

public class TransfertStock extends ClassMere {

    private String id;
    private String designation;
    private String idmagasindepart;
    private String idmagasinarrive;
    private Date daty;
    private String idof;
    private Integer isvente;
    private String iddemandetransfert;

    public TransfertStock() throws Exception {
        setNomTable("TRANSFERTSTOCK");
        setLiaisonFille("idtransfertstock");
        setNomClasseFille("stock.TransfertStockDetails");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("TS", "GETSEQ_TRANSFERTSTOCK");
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
        return new String[]{"id", "designation", "idmagasindepart", "idmagasinarrive"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, designation, idmagasindepart, idmagasinarrive};
    }

    @Override
    public String getLiaisonFille() {
        return "idtransfertstock";
    }

    @Override
    public String getNomClasseFille() {
        return "stock.TransfertStockDetails";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getIdmagasindepart() {
        return idmagasindepart;
    }

    public void setIdmagasindepart(String idmagasindepart) {
        this.idmagasindepart = idmagasindepart;
    }

    public String getIdmagasinarrive() {
        return idmagasinarrive;
    }

    public void setIdmagasinarrive(String idmagasinarrive) {
        this.idmagasinarrive = idmagasinarrive;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getIdof() {
        return idof;
    }

    public void setIdof(String idof) {
        this.idof = idof;
    }

    public Integer getIsvente() {
        return isvente;
    }

    public void setIsvente(Integer isvente) {
        this.isvente = isvente;
    }

    public String getIddemandetransfert() {
        return iddemandetransfert;
    }

    public void setIddemandetransfert(String iddemandetransfert) {
        this.iddemandetransfert = iddemandetransfert;
    }
}
