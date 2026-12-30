package vente;

import bean.ClassMAPTable;

import java.sql.Connection;

public class EquivalenceVente extends ClassMAPTable {

    private String id;
    private String idproduit1;
    private String idproduit2;
    private Double quantite;
    private Double poids;

    public EquivalenceVente() {
        setNomTable("EQUIVALENCEVENTE");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("EQV", "GETSEQ_EQUIVALENCEVENTE");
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
        return new String[]{"id", "idproduit1", "idproduit2"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idproduit1, idproduit2};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdproduit1() {
        return idproduit1;
    }

    public void setIdproduit1(String idproduit1) {
        this.idproduit1 = idproduit1;
    }

    public String getIdproduit2() {
        return idproduit2;
    }

    public void setIdproduit2(String idproduit2) {
        this.idproduit2 = idproduit2;
    }

    public Double getQuantite() {
        return quantite;
    }

    public void setQuantite(Double quantite) {
        this.quantite = quantite;
    }

    public Double getPoids() {
        return poids;
    }

    public void setPoids(Double poids) {
        this.poids = poids;
    }
}
