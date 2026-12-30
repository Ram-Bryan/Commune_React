package achat;

import bean.ClassMAPTable;
import java.sql.Connection;
import java.sql.Date;

/** Projection de V_NUMEROFACTURE_FOURNISSEUR pour la numérotation legacy. */
final class NumeroFactureFournisseur extends ClassMAPTable {
    private String prefixe;
    private Date dateFacture;
    private String nextnum;

    NumeroFactureFournisseur() {
        setNomTable("V_NUMEROFACTURE_FOURNISSEUR");
    }

    @Override public String getTuppleID() { return prefixe; }
    @Override public String getAttributIDName() { return "prefixe"; }
    @Override public String[] getMotCles() { return new String[] { "prefixe" }; }
    @Override public String[] getValMotCles() { return new String[] { prefixe }; }
    @Override public void construirePK(Connection connection) throws Exception { }

    public String getPrefixe() { return prefixe; }
    public void setPrefixe(String valeur) { prefixe = valeur; }
    public Date getDateFacture() { return dateFacture; }
    public void setDateFacture(Date valeur) { dateFacture = valeur; }
    public String getNextnum() { return nextnum; }
    public void setNextnum(String valeur) { nextnum = valeur; }
}
