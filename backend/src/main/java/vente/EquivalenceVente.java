package vente;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "equivalences-vente", lecture = EquivalenceVenteLib.class)
public class EquivalenceVente extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits", filtre = TypeFiltre.SELECT)
    private String idproduit1;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "produits", filtre = TypeFiltre.SELECT)
    private String idproduit2;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private double quantite;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double poids;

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

    public double getQuantite() {
        return quantite;
    }

    public void setQuantite(double quantite) {
        this.quantite = quantite;
    }

    public double getPoids() {
        return poids;
    }

    public void setPoids(double poids) {
        this.poids = poids;
    }
}
