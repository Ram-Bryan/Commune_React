package vente;

import bean.ClassMAPTable;
import java.sql.Connection;

/** Projection APJ de V_NUMEROBC_EN_COURS, utilisée pour numéroter les bons clients. */
final class NumeroBonCommandeClient extends ClassMAPTable {
    private int anneeEnCours;
    private String prochainNumFormat;

    NumeroBonCommandeClient() {
        setNomTable("V_NUMEROBC_EN_COURS");
    }

    @Override public String getTuppleID() { return Integer.toString(anneeEnCours); }
    @Override public String getAttributIDName() { return "anneeEnCours"; }
    @Override public String[] getMotCles() { return new String[0]; }
    @Override public String[] getValMotCles() { return new String[0]; }
    @Override public void construirePK(Connection connection) throws Exception { }

    public int getAnneeEnCours() {
        return anneeEnCours;
    }
    public void setAnneeEnCours(int annee) {
        anneeEnCours = annee;
    }
    public String getProchainNumFormat() { return prochainNumFormat; }
    public void setProchainNumFormat(String valeur) { prochainNumFormat = valeur; }
}
