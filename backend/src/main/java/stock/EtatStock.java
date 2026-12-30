package stock;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

@ApjRessource(nom = "etat-stock", lectureSeule = true)
public class EtatStock extends ClassMAPTable {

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
    @ApjChamp(lookup = "typestock", filtre = TypeFiltre.SELECT)
    private String typestock;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double entree;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double sortie;
    @ApjChamp(tri = true, filtre = TypeFiltre.NOMBRE)
    private Double reste;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double quantite;
    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double pu;
    @ApjChamp(tri = true, filtre = TypeFiltre.NOMBRE)
    private Double montantreste;

    public EtatStock() {
        setNomTable("APJ_ETATSTOCK_ING");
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
        return new String[]{"id", "idproduitlib", "idmagasinlib"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idproduitlib, idmagasinlib};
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

    public String getTypestock() {
        return typestock;
    }

    public void setTypestock(String typestock) {
        this.typestock = typestock;
    }

    public Double getEntree() {
        return entree;
    }

    public void setEntree(Double entree) {
        this.entree = entree;
    }

    public Double getSortie() {
        return sortie;
    }

    public void setSortie(Double sortie) {
        this.sortie = sortie;
    }

    public Double getReste() {
        return reste;
    }

    public void setReste(Double reste) {
        this.reste = reste;
    }

    public Double getQuantite() {
        return quantite;
    }

    public void setQuantite(Double quantite) {
        this.quantite = quantite;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public Double getMontantreste() {
        return montantreste;
    }

    public void setMontantreste(Double montantreste) {
        this.montantreste = montantreste;
    }
}
