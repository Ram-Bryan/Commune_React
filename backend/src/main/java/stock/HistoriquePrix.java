package stock;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "historique-prix", lecture = HistoriquePrixLib.class, lectureSeule = true)
public class HistoriquePrix extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double pv;
    @ApjChamp(lookup = "produits", filtre = TypeFiltre.SELECT)
    private String idproduit;
    @ApjChamp
    private String idfacturefournisseurfille;
    @ApjChamp
    private String remarque;
    @ApjChamp(filtre = TypeFiltre.SELECT)
    private Integer etat;

    public HistoriquePrix() {
        setNomTable("HISTORIQUEPRIX");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("HISTOP", "GETSEQ_HISTORIQUEPRIX");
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
        return new String[]{"id", "idproduit"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idproduit};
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

    public Double getPv() {
        return pv;
    }

    public void setPv(Double pv) {
        this.pv = pv;
    }

    public String getIdproduit() {
        return idproduit;
    }

    public void setIdproduit(String idproduit) {
        this.idproduit = idproduit;
    }

    public String getIdfacturefournisseurfille() {
        return idfacturefournisseurfille;
    }

    public void setIdfacturefournisseurfille(String idfacturefournisseurfille) {
        this.idfacturefournisseurfille = idfacturefournisseurfille;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public Integer getEtat() {
        return etat;
    }

    public void setEtat(Integer etat) {
        this.etat = etat;
    }
}
