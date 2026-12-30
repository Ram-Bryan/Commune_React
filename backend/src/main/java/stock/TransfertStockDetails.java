package stock;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "transfert-stock-lignes", lecture = TransfertStockDetailsCpl.class, exposee = false)
public class TransfertStockDetails extends ClassFille {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp
    private String idtransfertstock;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits")
    private String idproduit;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String remarque;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "lots-disponibles")
    private String idsource;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double pu;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double quantite;
    private Date daty;
    private String idfournisseur;
    private Integer estapprodv;
    private Double quantitesource;
    private Double pusource;

    public TransfertStockDetails() throws Exception {
        setNomTable("TRANSFERTSTOCKDETAILS");
        setNomClasseMere("stock.TransfertStock");
        setLiaisonMere("idtransfertstock");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("TSD", "GETSEQ_TRANSFERTSTOCKDETAILS");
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
        return "idtransfertstock";
    }

    @Override
    public String getNomClasseMere() {
        return "stock.TransfertStock";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdtransfertstock() {
        return idtransfertstock;
    }

    public void setIdtransfertstock(String idtransfertstock) {
        this.idtransfertstock = idtransfertstock;
    }

    public String getIdproduit() {
        return idproduit;
    }

    public void setIdproduit(String idproduit) {
        this.idproduit = idproduit;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public String getIdsource() {
        return idsource;
    }

    public void setIdsource(String idsource) {
        this.idsource = idsource;
    }

    public double getPu() {
        return pu;
    }

    public void setPu(double pu) {
        this.pu = pu;
    }

    public double getQuantite() {
        return quantite;
    }

    public void setQuantite(double quantite) {
        this.quantite = quantite;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getIdfournisseur() {
        return idfournisseur;
    }

    public void setIdfournisseur(String idfournisseur) {
        this.idfournisseur = idfournisseur;
    }

    public Integer getEstapprodv() {
        return estapprodv;
    }

    public void setEstapprodv(Integer estapprodv) {
        this.estapprodv = estapprodv;
    }

    public Double getQuantitesource() {
        return quantitesource;
    }

    public void setQuantitesource(Double quantitesource) {
        this.quantitesource = quantitesource;
    }

    public Double getPusource() {
        return pusource;
    }

    public void setPusource(Double pusource) {
        this.pusource = pusource;
    }
}
