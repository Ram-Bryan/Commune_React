package referentiel;

import bean.ClassMAPTable;

import java.sql.Connection;
import java.sql.Date;

public class HistoriquePrixIng extends ClassMAPTable {

    private String id;
    private Date daty;
    private Double pu;
    private String remarque;
    private String idingredients;

    public HistoriquePrixIng() {
        setNomTable("HISTORIQUEPUING");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("HIG", "GETSEQ_HISTORIQUEPUING");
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
        return new String[]{"id", "idingredients"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idingredients};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public String getIdingredients() {
        return idingredients;
    }

    public void setIdingredients(String idingredients) {
        this.idingredients = idingredients;
    }
}
