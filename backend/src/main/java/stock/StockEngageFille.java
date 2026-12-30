package stock;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "stock-engage-lignes", lecture = StockEngageFilleLib.class,
        exposee = false, lectureSeule = true)
public class StockEngageFille extends ClassFille {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp
    private String idmvtstock;
    @ApjChamp(lookup = "produits")
    private String idproduit;
    @ApjChamp
    private String idventedetail;
    @ApjChamp
    private String idtransfertdetail;
    @ApjChamp
    private String mvtsrc;
    @ApjChamp
    private String designation;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double entree;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double sortie;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double pu;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double reste;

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

    public double getEntree() {
        return entree;
    }

    public void setEntree(double entree) {
        this.entree = entree;
    }

    public double getSortie() {
        return sortie;
    }

    public void setSortie(double sortie) {
        this.sortie = sortie;
    }

    public double getPu() {
        return pu;
    }

    public void setPu(double pu) {
        this.pu = pu;
    }

    public double getReste() {
        return reste;
    }

    public void setReste(double reste) {
        this.reste = reste;
    }
}
