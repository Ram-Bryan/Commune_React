package referentiel;

import bean.ClassMAPTable;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "produits", lecture = ProduitLib.class, lectureSeule = true)
public class Produit extends ClassMAPTable {

    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(tri = true, filtre = TypeFiltre.TEXTE)
    private String libelle;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double seuil;

    @ApjChamp(lookup = "unites")
    private String unite;

    @ApjChamp
    private String unitelib;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double quantiteparpack;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double pu;

    @ApjChamp
    private Integer actif;

    private String photo;
    private Double calorie;
    private Integer dure;
    private Integer compose;
    private String categorieingredient;

    @ApjChamp(lookup = "fournisseurs")
    private String idfournisseur;

    private Date daty;
    private Double qtelimite;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double pv;

    private String libellevente;
    private Double seuilmin;
    private Double seuilmax;
    private Integer isvente;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Integer isachat;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private Double tva;

    private Double reste;

    @ApjChamp(lookup = "typestock")
    private String typestock;

    private String idmagasin;
    private String marque;
    private String codebarre;
    private String reference;
    private Double pvgros;
    private Double codegros;
    private String idnature;

    public Produit() {
        setNomTable("AS_INGREDIENTS");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("IG", "GETSEQ_INGREDIENTS");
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
        return new String[]{"id", "libelle", "reference", "codebarre"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, libelle, reference, codebarre};
    }

    @Override
    public String getValColLibelle() {
        return libelle;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getLibelle() {
        return libelle;
    }

    public void setLibelle(String libelle) {
        this.libelle = libelle;
    }

    public Double getSeuil() {
        return seuil;
    }

    public void setSeuil(Double seuil) {
        this.seuil = seuil;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public String getUnitelib() {
        return unitelib;
    }

    public void setUnitelib(String unitelib) {
        this.unitelib = unitelib;
    }

    public Double getQuantiteparpack() {
        return quantiteparpack;
    }

    public void setQuantiteparpack(Double quantiteparpack) {
        this.quantiteparpack = quantiteparpack;
    }

    public Double getPu() {
        return pu;
    }

    public void setPu(Double pu) {
        this.pu = pu;
    }

    public Integer getActif() {
        return actif;
    }

    public void setActif(Integer actif) {
        this.actif = actif;
    }

    public String getPhoto() {
        return photo;
    }

    public void setPhoto(String photo) {
        this.photo = photo;
    }

    public Double getCalorie() {
        return calorie;
    }

    public void setCalorie(Double calorie) {
        this.calorie = calorie;
    }

    public Integer getDure() {
        return dure;
    }

    public void setDure(Integer dure) {
        this.dure = dure;
    }

    public Integer getCompose() {
        return compose;
    }

    public void setCompose(Integer compose) {
        this.compose = compose;
    }

    public String getCategorieingredient() {
        return categorieingredient;
    }

    public void setCategorieingredient(String categorieingredient) {
        this.categorieingredient = categorieingredient;
    }

    public String getIdfournisseur() {
        return idfournisseur;
    }

    public void setIdfournisseur(String idfournisseur) {
        this.idfournisseur = idfournisseur;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public Double getQtelimite() {
        return qtelimite;
    }

    public void setQtelimite(Double qtelimite) {
        this.qtelimite = qtelimite;
    }

    public Double getPv() {
        return pv;
    }

    public void setPv(Double pv) {
        this.pv = pv;
    }

    public String getLibellevente() {
        return libellevente;
    }

    public void setLibellevente(String libellevente) {
        this.libellevente = libellevente;
    }

    public Double getSeuilmin() {
        return seuilmin;
    }

    public void setSeuilmin(Double seuilmin) {
        this.seuilmin = seuilmin;
    }

    public Double getSeuilmax() {
        return seuilmax;
    }

    public void setSeuilmax(Double seuilmax) {
        this.seuilmax = seuilmax;
    }

    public Integer getIsvente() {
        return isvente;
    }

    public void setIsvente(Integer isvente) {
        this.isvente = isvente;
    }

    public Integer getIsachat() {
        return isachat;
    }

    public void setIsachat(Integer isachat) {
        this.isachat = isachat;
    }

    public Double getTva() {
        return tva;
    }

    public void setTva(Double tva) {
        this.tva = tva;
    }

    public Double getReste() {
        return reste;
    }

    public void setReste(Double reste) {
        this.reste = reste;
    }

    public String getTypestock() {
        return typestock;
    }

    public void setTypestock(String typestock) {
        this.typestock = typestock;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public String getMarque() {
        return marque;
    }

    public void setMarque(String marque) {
        this.marque = marque;
    }

    public String getCodebarre() {
        return codebarre;
    }

    public void setCodebarre(String codebarre) {
        this.codebarre = codebarre;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public Double getPvgros() {
        return pvgros;
    }

    public void setPvgros(Double pvgros) {
        this.pvgros = pvgros;
    }

    public Double getCodegros() {
        return codegros;
    }

    public void setCodegros(Double codegros) {
        this.codegros = codegros;
    }

    public String getIdnature() {
        return idnature;
    }

    public void setIdnature(String idnature) {
        this.idnature = idnature;
    }
}
