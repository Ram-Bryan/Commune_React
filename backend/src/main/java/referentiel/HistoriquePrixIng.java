package referentiel;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "historique-prix-produits", lecture = HistoriquePrixIngLib.class, lectureSeule = true)
public class HistoriquePrixIng extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double pu;
    @ApjChamp
    private String remarque;
    @ApjChamp(lookup = "produits", filtre = TypeFiltre.SELECT)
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
