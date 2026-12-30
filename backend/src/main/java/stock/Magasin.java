package stock;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "magasins", lecture = MagasinLib.class)
public class Magasin extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 255, tri = true, filtre = TypeFiltre.TEXTE)
    private String val;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String desce;
    private String idpoint;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "produits")
    private String idproduit;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "types-magasin", filtre = TypeFiltre.SELECT)
    private String idtypemagasin;
    private Integer etat;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double capacite;
    private Double compteur;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins")
    private String idmagasinmere;
    private String idligne;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private int actif;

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

    public double getCapacite() {
        return capacite;
    }

    public void setCapacite(double capacite) {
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

    public int getActif() {
        return actif;
    }

    public void setActif(int actif) {
        this.actif = actif;
    }
}
