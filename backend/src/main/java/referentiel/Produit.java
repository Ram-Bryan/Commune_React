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
    private double seuil;

    @ApjChamp(lookup = "unites")
    private String unite;

    @ApjChamp
    private String unitelib;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double quantiteparpack;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double pu;

    @ApjChamp
    private int actif;

    private String photo;
    private double calorie;
    private int dure;
    private int compose;
    private String categorieingredient;

    @ApjChamp(lookup = "fournisseurs")
    private String idfournisseur;

    private Date daty;
    private double qtelimite;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double pv;

    private String libellevente;
    private double seuilmin;
    private double seuilmax;
    private int isvente;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private int isachat;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double tva;

    private double reste;

    @ApjChamp(lookup = "typestock")
    private String typestock;

    private String idmagasin;
    private String marque;
    private String codebarre;
    private String reference;
    private double pvgros;
    private double codegros;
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

    public double getSeuil() {
        return seuil;
    }

    public void setSeuil(double seuil) {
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

    public double getQuantiteparpack() {
        return quantiteparpack;
    }

    public void setQuantiteparpack(double quantiteparpack) {
        this.quantiteparpack = quantiteparpack;
    }

    public double getPu() {
        return pu;
    }

    public void setPu(double pu) {
        this.pu = pu;
    }

    public int getActif() {
        return actif;
    }

    public void setActif(int actif) {
        this.actif = actif;
    }

    public String getPhoto() {
        return photo;
    }

    public void setPhoto(String photo) {
        this.photo = photo;
    }

    public double getCalorie() {
        return calorie;
    }

    public void setCalorie(double calorie) {
        this.calorie = calorie;
    }

    public int getDure() {
        return dure;
    }

    public void setDure(int dure) {
        this.dure = dure;
    }

    public int getCompose() {
        return compose;
    }

    public void setCompose(int compose) {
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

    public double getQtelimite() {
        return qtelimite;
    }

    public void setQtelimite(double qtelimite) {
        this.qtelimite = qtelimite;
    }

    public double getPv() {
        return pv;
    }

    public void setPv(double pv) {
        this.pv = pv;
    }

    public String getLibellevente() {
        return libellevente;
    }

    public void setLibellevente(String libellevente) {
        this.libellevente = libellevente;
    }

    public double getSeuilmin() {
        return seuilmin;
    }

    public void setSeuilmin(double seuilmin) {
        this.seuilmin = seuilmin;
    }

    public double getSeuilmax() {
        return seuilmax;
    }

    public void setSeuilmax(double seuilmax) {
        this.seuilmax = seuilmax;
    }

    public int getIsvente() {
        return isvente;
    }

    public void setIsvente(int isvente) {
        this.isvente = isvente;
    }

    public int getIsachat() {
        return isachat;
    }

    public void setIsachat(int isachat) {
        this.isachat = isachat;
    }

    public double getTva() {
        return tva;
    }

    public void setTva(double tva) {
        this.tva = tva;
    }

    public double getReste() {
        return reste;
    }

    public void setReste(double reste) {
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

    public double getPvgros() {
        return pvgros;
    }

    public void setPvgros(double pvgros) {
        this.pvgros = pvgros;
    }

    public double getCodegros() {
        return codegros;
    }

    public void setCodegros(double codegros) {
        this.codegros = codegros;
    }

    public String getIdnature() {
        return idnature;
    }

    public void setIdnature(String idnature) {
        this.idnature = idnature;
    }
}
