package stock;

import bean.ClassFille;

import java.sql.Connection;

public class StockEngageFille extends ClassFille {

    private String id;
    private String idmvtstock;
    private String idproduit;
    private String idventedetail;
    private String idtransfertdetail;
    private String mvtsrc;
    private String designation;
    private Double entree;
    private Double sortie;
    private Double pu;
    private Double reste;

    public StockEngageFille() throws Exception {
        setNomTable("STOCK_ENGAGE_FILLE");
        setNomClasseMere("stock.StockEngage");
        setLiaisonMere("idmvtstock");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("SEF", "GETSEQ_STOCK_ENGAGE_FILLE");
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
    public String getLiaisonMere() {
        return "idmvtstock";
    }

    @Override
    public String getNomClasseMere() {
        return "stock.StockEngage";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdmvtstock() {
        return idmvtstock;
    }

    public void setIdmvtstock(String idmvtstock) {
        this.idmvtstock = idmvtstock;
    }

    public String getIdproduit() {
        return idproduit;
    }

    public void setIdproduit(String idproduit) {
        this.idproduit = idproduit;
    }

    public String getIdventedetail() {
        return idventedetail;
    }

    public void setIdventedetail(String idventedetail) {
        this.idventedetail = idventedetail;
    }

    public String getIdtransfertdetail() {
        return idtransfertdetail;
    }

    public void setIdtransfertdetail(String idtransfertdetail) {
        this.idtransfertdetail = idtransfertdetail;
    }

    public String getMvtsrc() {
        return mvtsrc;
    }

    public void setMvtsrc(String mvtsrc) {
        this.mvtsrc = mvtsrc;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public Double getEntree() {
        return entree;
    }

    public void setEntree(Double entree) {
        this.entree = entree;
    }

    public Double getSortie() {
        return sortie;
    }

    public void setSortie(Double sortie) {
        this.sortie = sortie;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public Double getReste() {
        return reste;
    }

    public void setReste(Double reste) {
        this.reste = reste;
    }
}
