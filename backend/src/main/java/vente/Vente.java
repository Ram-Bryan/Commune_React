package vente;

import bean.ClassMere;
import api.annotation.ApjAction;
import api.annotation.ApjActions;
import api.annotation.ApjChamp;
import api.annotation.ApjLookup;
import api.annotation.ApjRessource;
import api.registre.TypeAction;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;
import java.sql.Savepoint;
import java.sql.SQLException;
import java.sql.Timestamp;

import stock.StockEngage;

@ApjRessource(
        nom = "ventes",
        lecture = VenteLib.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
@ApjLookup(nom = "ventes-livrables", recherche = "id",
        libelles = {"id"}, valeur = "id", valeurs = {"idmagasin", "idclient"})
public class Vente extends ClassMere {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, longueurMax = 255, filtre = TypeFiltre.TEXTE)
    private String designation;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String remarque;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String idorigine;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "clients", filtre = TypeFiltre.SELECT)
    private String idclient;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private int estprevu;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datyprevu;
    private String idreservation;
    private Double echeancefacture;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double fraislivraison;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "modes-paiement", filtre = TypeFiltre.SELECT)
    private String modepaiement;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.SELECT)
    private int modelivraison;
    @ApjChamp(ecriture = true, longueurMax = 100, filtre = TypeFiltre.TEXTE)
    private String referencefact;
    @ApjChamp(ecriture = true, longueurMax = 100, filtre = TypeFiltre.TEXTE)
    private String numerofacture;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datelivraison;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String lieulivraison;
    private Timestamp updated_at;
    private String idmodepaiement;
    private Integer adeclarer;
    private String idecheancepaiement;
    private String heuresaisie;
    private Double montantdonne;
    private String idcommercial;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;
    private Double remisemontant;
    private String idresponsable;
    private Date dateecheance;
    private String idrepresentant;

    public Vente() throws Exception {
        setNomTable("VENTE");
        setLiaisonFille("idvente");
        setNomClasseFille("vente.VenteDetails");
    }

    @Override
    public Object validerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour valider une vente.");
        }

        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }

        try {
            Object resultat = super.validerObject(utilisateur, c);
            StockEngage.creerPourVente(utilisateur, this, c);
            if (gererTransaction) {
                c.commit();
            }
            return resultat;
        } catch (Exception e) {
            try {
                if (gererTransaction) {
                    c.rollback();
                } else if (savepoint != null) {
                    c.rollback(savepoint);
                }
            } catch (SQLException rollbackError) {
                e.addSuppressed(rollbackError);
            }
            throw e;
        } finally {
            if (gererTransaction) {
                c.setAutoCommit(true);
            }
        }
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("VNT", "GETSEQ_VENTE");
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
        return new String[]{"id", "idclient", "idmagasin", "numerofacture"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idclient, idmagasin, numerofacture};
    }

    @Override
    public String getLiaisonFille() {
        return "idvente";
    }

    @Override
    public String getNomClasseFille() {
        return "vente.VenteDetails";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public String getIdorigine() {
        return idorigine;
    }

    public void setIdorigine(String idorigine) {
        this.idorigine = idorigine;
    }

    public String getIdclient() {
        return idclient;
    }

    public void setIdclient(String idclient) {
        this.idclient = idclient;
    }

    public int getEstprevu() {
        return estprevu;
    }

    public void setEstprevu(int estprevu) {
        this.estprevu = estprevu;
    }

    public Date getDatyprevu() {
        return datyprevu;
    }

    public void setDatyprevu(Date datyprevu) {
        this.datyprevu = datyprevu;
    }

    public String getIdreservation() {
        return idreservation;
    }

    public void setIdreservation(String idreservation) {
        this.idreservation = idreservation;
    }

    public Double getEcheancefacture() {
        return echeancefacture;
    }

    public void setEcheancefacture(Double echeancefacture) {
        this.echeancefacture = echeancefacture;
    }

    public double getFraislivraison() {
        return fraislivraison;
    }

    public void setFraislivraison(double fraislivraison) {
        this.fraislivraison = fraislivraison;
    }

    public String getModepaiement() {
        return modepaiement;
    }

    public void setModepaiement(String modepaiement) {
        this.modepaiement = modepaiement;
    }

    public int getModelivraison() {
        return modelivraison;
    }

    public void setModelivraison(int modelivraison) {
        this.modelivraison = modelivraison;
    }

    public String getReferencefact() {
        return referencefact;
    }

    public void setReferencefact(String referencefact) {
        this.referencefact = referencefact;
    }

    public String getNumerofacture() {
        return numerofacture;
    }

    public void setNumerofacture(String numerofacture) {
        this.numerofacture = numerofacture;
    }

    public Date getDatelivraison() {
        return datelivraison;
    }

    public void setDatelivraison(Date datelivraison) {
        this.datelivraison = datelivraison;
    }

    public String getLieulivraison() {
        return lieulivraison;
    }

    public void setLieulivraison(String lieulivraison) {
        this.lieulivraison = lieulivraison;
    }

    public Timestamp getUpdated_at() {
        return updated_at;
    }

    public void setUpdated_at(Timestamp updated_at) {
        this.updated_at = updated_at;
    }

    public String getIdmodepaiement() {
        return idmodepaiement;
    }

    public void setIdmodepaiement(String idmodepaiement) {
        this.idmodepaiement = idmodepaiement;
    }

    public Integer getAdeclarer() {
        return adeclarer;
    }

    public void setAdeclarer(Integer adeclarer) {
        this.adeclarer = adeclarer;
    }

    public String getIdecheancepaiement() {
        return idecheancepaiement;
    }

    public void setIdecheancepaiement(String idecheancepaiement) {
        this.idecheancepaiement = idecheancepaiement;
    }

    public String getHeuresaisie() {
        return heuresaisie;
    }

    public void setHeuresaisie(String heuresaisie) {
        this.heuresaisie = heuresaisie;
    }

    public Double getMontantdonne() {
        return montantdonne;
    }

    public void setMontantdonne(Double montantdonne) {
        this.montantdonne = montantdonne;
    }

    public String getIdcommercial() {
        return idcommercial;
    }

    public void setIdcommercial(String idcommercial) {
        this.idcommercial = idcommercial;
    }

    public double getRemise() {
        return remise;
    }

    public void setRemise(double remise) {
        this.remise = remise;
    }

    public Double getRemisemontant() {
        return remisemontant;
    }

    public void setRemisemontant(Double remisemontant) {
        this.remisemontant = remisemontant;
    }

    public String getIdresponsable() {
        return idresponsable;
    }

    public void setIdresponsable(String idresponsable) {
        this.idresponsable = idresponsable;
    }

    public Date getDateecheance() {
        return dateecheance;
    }

    public void setDateecheance(Date dateecheance) {
        this.dateecheance = dateecheance;
    }

    public String getIdrepresentant() {
        return idrepresentant;
    }

    public void setIdrepresentant(String idrepresentant) {
        this.idrepresentant = idrepresentant;
    }
}
