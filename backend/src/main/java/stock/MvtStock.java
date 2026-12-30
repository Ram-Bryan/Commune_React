package stock;

import bean.ClassMere;

import java.sql.Connection;
import java.sql.Date;

public class MvtStock extends ClassMere {

    private String id;
    private String designation;
    private String idmagasin;
    private String idvente;
    private String idtransfert;
    private String idtypemvstock;
    private Date daty;
    private String idpoint;
    private String idobjet;
    private String fabprecedent;
    private String idcategoriestock;
    private String heure;

    public MvtStock() throws Exception {
        setNomTable("MVTSTOCK");
        setLiaisonFille("idmvtstock");
        setNomClasseFille("stock.MvtStockFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("MVT", "GETSEQ_MVTSTOCK");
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
        return new String[]{"id", "designation", "idmagasin", "idvente"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, designation, idmagasin, idvente};
    }

    @Override
    public String getLiaisonFille() {
        return "idmvtstock";
    }

    @Override
    public String getNomClasseFille() {
        return "stock.MvtStockFille";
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

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public String getIdvente() {
        return idvente;
    }

    public void setIdvente(String idvente) {
        this.idvente = idvente;
    }

    public String getIdtransfert() {
        return idtransfert;
    }

    public void setIdtransfert(String idtransfert) {
        this.idtransfert = idtransfert;
    }

    public String getIdtypemvstock() {
        return idtypemvstock;
    }

    public void setIdtypemvstock(String idtypemvstock) {
        this.idtypemvstock = idtypemvstock;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getIdpoint() {
        return idpoint;
    }

    public void setIdpoint(String idpoint) {
        this.idpoint = idpoint;
    }

    public String getIdobjet() {
        return idobjet;
    }

    public void setIdobjet(String idobjet) {
        this.idobjet = idobjet;
    }

    public String getFabprecedent() {
        return fabprecedent;
    }

    public void setFabprecedent(String fabprecedent) {
        this.fabprecedent = fabprecedent;
    }

    public String getIdcategoriestock() {
        return idcategoriestock;
    }

    public void setIdcategoriestock(String idcategoriestock) {
        this.idcategoriestock = idcategoriestock;
    }

    public String getHeure() {
        return heure;
    }

    public void setHeure(String heure) {
        this.heure = heure;
    }
}
