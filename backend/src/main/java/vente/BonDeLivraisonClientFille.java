package vente;

import bean.ClassFille;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "bon-livraison-client-lignes", exposee = false)
public class BonDeLivraisonClientFille extends ClassFille {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50)
    private String produit;
    @ApjChamp
    private String numbl;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.NOMBRE)
    private Double quantite;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50,
            lookup = "lignes-vente")
    private String idventedetail;
    @ApjChamp(ecriture = true, longueurMax = 100, lookup = "lots-disponibles")
    private String mvtsrc;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String unite;
    @ApjChamp
    private String idbc_fille;

    public BonDeLivraisonClientFille() throws Exception {
        setNomTable("AS_BONDELIVRAISON_CLIENT_FILLE");
        setNomClasseMere("vente.BonDeLivraisonClient");
        setLiaisonMere("numbl");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BLCF", "GETSEQ_BL_CLIENT_FILLE");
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
        return "numbl";
    }

    @Override
    public String getNomClasseMere() {
        return "vente.BonDeLivraisonClient";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getProduit() {
        return produit;
    }

    public void setProduit(String produit) {
        this.produit = produit;
    }

    public String getNumbl() {
        return numbl;
    }

    public void setNumbl(String numbl) {
        this.numbl = numbl;
    }

    public Double getQuantite() {
        return quantite;
    }

    public void setQuantite(Double quantite) {
        this.quantite = quantite;
    }

    public String getIdventedetail() {
        return idventedetail;
    }

    public void setIdventedetail(String idventedetail) {
        this.idventedetail = idventedetail;
    }

    public String getMvtsrc() {
        return mvtsrc;
    }

    public void setMvtsrc(String mvtsrc) {
        this.mvtsrc = mvtsrc;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public String getIdbc_fille() {
        return idbc_fille;
    }

    public void setIdbc_fille(String idbc_fille) {
        this.idbc_fille = idbc_fille;
    }
}
