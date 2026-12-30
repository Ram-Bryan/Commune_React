package vente;

import bean.CGenUtil;
import bean.ClassMAPTable;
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
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Savepoint;
import java.sql.Statement;
import java.sql.Timestamp;

import stock.Magasin;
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
    private double echeancefacture;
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
    private int adeclarer;
    private String idecheancepaiement;
    private String heuresaisie;
    private double montantdonne;
    private String idcommercial;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;
    private double remisemontant;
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
            verifierReferences(c);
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

    /** Annule une vente non livrée et libère son engagement de stock via l'APJ. */
    @Override
    public Object annulerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour annuler une vente.");
        }
        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }
        try {
            BonDeLivraisonClient filtre = new BonDeLivraisonClient();
            filtre.setIdvente(id);
            filtre.setEtat(11);
            filtre.addAttributRecherchePrecis("idvente");
            filtre.addAttributRecherchePrecis("etat");
            BonDeLivraisonClient[] livraisons = (BonDeLivraisonClient[]) CGenUtil.rechercher(
                    filtre, null, null, c, "");
            if (livraisons != null && livraisons.length > 0) {
                throw new IllegalStateException(
                        "Une vente livrée ne peut pas être annulée; annulez d'abord ses livraisons.");
            }
            StockEngage.annulerPourVente(utilisateur, id, c);
            Object resultat = super.annulerObject(utilisateur, c);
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

    /** Affectionne un numéro de facture annuel après verrouillage de la table VENTE. */
    @Override
    public ClassMAPTable createObject(String u, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour créer une vente.");
        }
        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }
        try {
            verifierReferences(c);
            try (Statement statement = c.createStatement()) {
                statement.execute("LOCK TABLE VENTE IN EXCLUSIVE MODE");
            }
            numerofacture = prochainNumeroFacture(c);
            ClassMAPTable resultat = super.createObject(u, c);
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

    private String prochainNumeroFacture(Connection c) throws Exception {
        String sql = "SELECT PROCHAIN_NUM_FORMAT FROM V_NUMEROFACTURE_EN_COURS";
        try (PreparedStatement statement = c.prepareStatement(sql);
                ResultSet result = statement.executeQuery()) {
            if (!result.next()) {
                throw new IllegalStateException(
                        "La vue V_NUMEROFACTURE_EN_COURS ne fournit aucun numéro.");
            }
            String numero = normaliser(result.getString(1));
            if (numero == null) {
                throw new IllegalStateException(
                        "La vue V_NUMEROFACTURE_EN_COURS ne fournit aucun numéro.");
            }
            return numero;
        }
    }

    private void verifierReferences(Connection c) throws Exception {
        if (normaliser(idmagasin) == null) {
            throw new IllegalStateException("Le magasin est obligatoire pour une vente.");
        }
        String idMagasin = normaliser(idmagasin);
        if (new Magasin().getById(idMagasin, null, c) == null) {
            throw new IllegalStateException("Magasin introuvable : " + idMagasin);
        }
        if (normaliser(idclient) != null) {
            String idClient = normaliser(idclient);
            if (new Client().getById(idClient, null, c) == null) {
                throw new IllegalStateException("Client introuvable : " + idClient);
            }
        }
    }

    private static String normaliser(String valeur) {
        return valeur == null || valeur.trim().isEmpty() ? null : valeur.trim();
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

    public double getEcheancefacture() {
        return echeancefacture;
    }

    public void setEcheancefacture(double echeancefacture) {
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

    public int getAdeclarer() {
        return adeclarer;
    }

    public void setAdeclarer(int adeclarer) {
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

    public double getMontantdonne() {
        return montantdonne;
    }

    public void setMontantdonne(double montantdonne) {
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

    public double getRemisemontant() {
        return remisemontant;
    }

    public void setRemisemontant(double remisemontant) {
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
