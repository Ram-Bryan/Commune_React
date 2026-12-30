package stock;

import bean.ClassMAPTable;
import api.annotation.ApjLookup;

import java.sql.Connection;

@ApjLookup(nom = "magasins", recherche = "val",
        libelles = {"val"}, valeur = "id")
public class Magasin extends ClassMAPTable {

    private String id;
    private String val;
    private String desce;
    private String idpoint;
    private String idproduit;
    private String idtypemagasin;
    private Integer etat;
    private Double capacite;
    private Double compteur;
    private String idmagasinmere;
    private String idligne;
    private Integer actif;

    public Magasin() {
        setNomTable("MAGASIN2");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("MAG", "GETSEQ_MAGASIN2");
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
        return new String[]{"id", "val"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, val};
    }

    @Override
    public String getValColLibelle() {
        return val;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getVal() {
        return val;
    }

    public void setVal(String val) {
        this.val = val;
    }

    public String getDesce() {
        return desce;
    }

    public void setDesce(String desce) {
        this.desce = desce;
    }

    public String getIdpoint() {
        return idpoint;
    }

    public void setIdpoint(String idpoint) {
        this.idpoint = idpoint;
    }

    public String getIdproduit() {
        return idproduit;
    }

    public void setIdproduit(String idproduit) {
        this.idproduit = idproduit;
    }

    public String getIdtypemagasin() {
        return idtypemagasin;
    }

    public void setIdtypemagasin(String idtypemagasin) {
        this.idtypemagasin = idtypemagasin;
    }

    public Integer getEtat() {
        return etat;
    }

    public void setEtat(Integer etat) {
        this.etat = etat;
    }

    public Double getCapacite() {
        return capacite;
    }

    public void setCapacite(Double capacite) {
        this.capacite = capacite;
    }

    public Double getCompteur() {
        return compteur;
    }

    public void setCompteur(Double compteur) {
        this.compteur = compteur;
    }

    public String getIdmagasinmere() {
        return idmagasinmere;
    }

    public void setIdmagasinmere(String idmagasinmere) {
        this.idmagasinmere = idmagasinmere;
    }

    public String getIdligne() {
        return idligne;
    }

    public void setIdligne(String idligne) {
        this.idligne = idligne;
    }

    public Integer getActif() {
        return actif;
    }

    public void setActif(Integer actif) {
        this.actif = actif;
    }
}
