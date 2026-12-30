package stock;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Date;

@ApjRessource(nom = "etat-stock-par-entree", lectureSeule = true)
public class EtatStockParEntree extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(lookup = "produits", filtre = TypeFiltre.SELECT)
    private String idproduit;
    @ApjChamp(tri = true, filtre = TypeFiltre.TEXTE)
    private String idproduitlib;
    @ApjChamp(lookup = "categories", filtre = TypeFiltre.SELECT)
    private String categorieingredient;
    @ApjChamp
    private String idtypeproduitlib;
    @ApjChamp(lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String idmagasinlib;
    @ApjChamp(lookup = "unites")
    private String unite;
    @ApjChamp
    private String idunitelib;
    @ApjChamp(tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(lookup = "fournisseurs", filtre = TypeFiltre.SELECT)
    private String idfournisseur;
    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String idfournisseurlib;
    @ApjChamp(filtre = TypeFiltre.DATE)
    private Date dateachat;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double entree;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double sortie;
    @ApjChamp(tri = true, filtre = TypeFiltre.NOMBRE)
    private double reste;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double quantite;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double pu;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double montantentree;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double montantsortie;
    @ApjChamp(tri = true, filtre = TypeFiltre.NOMBRE)
    private double montantreste;

    public EtatStockParEntree() {
        setNomTable("APJ_ETATSTOCK_ENTREE");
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
        return new String[]{"id", "idproduitlib", "idmagasinlib", "idfournisseurlib"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idproduitlib, idmagasinlib, idfournisseurlib};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdproduit() {
        return idproduit;
    }

    public void setIdproduit(String idproduit) {
        this.idproduit = idproduit;
    }

    public String getIdproduitlib() {
        return idproduitlib;
    }

    public void setIdproduitlib(String idproduitlib) {
        this.idproduitlib = idproduitlib;
    }

    public String getCategorieingredient() {
        return categorieingredient;
    }

    public void setCategorieingredient(String categorieingredient) {
        this.categorieingredient = categorieingredient;
    }

    public String getIdtypeproduitlib() {
        return idtypeproduitlib;
    }

    public void setIdtypeproduitlib(String idtypeproduitlib) {
        this.idtypeproduitlib = idtypeproduitlib;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public String getIdmagasinlib() {
        return idmagasinlib;
    }

    public void setIdmagasinlib(String idmagasinlib) {
        this.idmagasinlib = idmagasinlib;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public String getIdunitelib() {
        return idunitelib;
    }

    public void setIdunitelib(String idunitelib) {
        this.idunitelib = idunitelib;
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

    public String getIdfournisseurlib() {
        return idfournisseurlib;
    }

    public void setIdfournisseurlib(String idfournisseurlib) {
        this.idfournisseurlib = idfournisseurlib;
    }

    public Date getDateachat() {
        return dateachat;
    }

    public void setDateachat(Date dateachat) {
        this.dateachat = dateachat;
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

    public double getReste() {
        return reste;
    }

    public void setReste(double reste) {
        this.reste = reste;
    }

    public double getQuantite() {
        return quantite;
    }

    public void setQuantite(double quantite) {
        this.quantite = quantite;
    }

    public double getPu() {
        return pu;
    }

    public void setPu(double pu) {
        this.pu = pu;
    }

    public double getMontantentree() {
        return montantentree;
    }

    public void setMontantentree(double montantentree) {
        this.montantentree = montantentree;
    }

    public double getMontantsortie() {
        return montantsortie;
    }

    public void setMontantsortie(double montantsortie) {
        this.montantsortie = montantsortie;
    }

    public double getMontantreste() {
        return montantreste;
    }

    public void setMontantreste(double montantreste) {
        this.montantreste = montantreste;
    }
}
