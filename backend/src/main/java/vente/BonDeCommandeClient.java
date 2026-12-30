package vente;

import bean.ClassMere;
import bean.CGenUtil;
import referentiel.Produit;
import stock.Magasin;
import api.annotation.ApjAction;
import api.annotation.ApjActions;
import api.annotation.ApjChamp;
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
import java.util.ArrayList;
import java.util.List;

@ApjRessource(
        nom = "bons-commande-client",
        lecture = BonDeCommandeClientCpl.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class BonDeCommandeClient extends ClassMere {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, longueurMax = 500)
    private String remarque;
    @ApjChamp(ecriture = true, longueurMax = 500, filtre = TypeFiltre.TEXTE)
    private String designation;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "modes-paiement", filtre = TypeFiltre.SELECT)
    private String modepaiement;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "clients", filtre = TypeFiltre.SELECT)
    private String idclient;
    @ApjChamp(ecriture = true, longueurMax = 500, filtre = TypeFiltre.TEXTE)
    private String reference;
    private String iddevise;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datebesoin;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String idproforma;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.SELECT)
    private int modelivraison;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datelivraison;
    @ApjChamp(ecriture = true, longueurMax = 255)
    private String lieulivraison;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double fraislivraison;
    @ApjChamp(ecriture = true, longueurMax = 100, filtre = TypeFiltre.TEXTE)
    private String numerobc;
    private String idrepresentant;

    public BonDeCommandeClient() throws Exception {
        setNomTable("BONDECOMMANDE_CLIENT");
        setLiaisonFille("idbc");
        setNomClasseFille("vente.BonDeCommandeClientFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BCC", "GETSEQ_BC_CLIENT");
        setId(makePK(c));
    }

    /** Contrôle le document client et affecte le numéro annuel depuis la vue APJ prévue. */
    @Override
    public Object validerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) throw new IllegalArgumentException("La connexion est obligatoire pour valider un bon de commande client.");
        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) c.setAutoCommit(false); else savepoint = c.setSavepoint();
        try {
            verifierEtNumeroter(c);
            Object resultat = super.validerObject(utilisateur, c);
            if (gererTransaction) c.commit();
            return resultat;
        } catch (Exception e) {
            try { if (gererTransaction) c.rollback(); else if (savepoint != null) c.rollback(savepoint); }
            catch (SQLException rollbackError) { e.addSuppressed(rollbackError); }
            throw e;
        } finally {
            if (gererTransaction) c.setAutoCommit(true);
        }
    }

    private void verifierEtNumeroter(Connection c) throws Exception {
        if (daty == null || normaliser(idclient) == null || normaliser(idmagasin) == null) {
            throw new IllegalStateException("La date, le client et le magasin sont obligatoires.");
        }
        String idClient = normaliser(idclient);
        if (new Client().getById(idClient, null, c) == null) {
            throw new IllegalStateException("Client introuvable : " + idClient);
        }
        String idMagasin = normaliser(idmagasin);
        if (new Magasin().getById(idMagasin, null, c) == null) {
            throw new IllegalStateException("Magasin introuvable : " + idMagasin);
        }
        List<BonDeCommandeClientFille> details = lignes(c);
        if (details.isEmpty()) throw new IllegalStateException("Le bon de commande client doit contenir au moins une ligne.");
        for (BonDeCommandeClientFille detail : details) {
            String idProduit = normaliser(detail.getProduit());
            if (idProduit == null || detail.getQuantite() <= 0
                    || Double.isNaN(detail.getQuantite()) || Double.isInfinite(detail.getQuantite())
                    || Double.isNaN(detail.getPu()) || Double.isInfinite(detail.getPu()) || detail.getPu() < 0) {
                throw new IllegalStateException("Chaque ligne doit avoir un produit, une quantité positive et un prix valide.");
            }
            if (new Produit().getById(idProduit, null, c) == null) {
                throw new IllegalStateException("Produit introuvable : " + idProduit);
            }
        }
        try (Statement statement = c.createStatement()) {
            statement.execute("LOCK TABLE BONDECOMMANDE_CLIENT IN EXCLUSIVE MODE");
        }
        if (normaliser(numerobc) == null) {
            NumeroBonCommandeClient[] numeros = (NumeroBonCommandeClient[]) CGenUtil.rechercher(
                    new NumeroBonCommandeClient(), null, null, c, "");
            if (numeros == null || numeros.length == 0
                    || normaliser(numeros[0].getProchainNumFormat()) == null) {
                throw new IllegalStateException("La vue V_NUMEROBC_EN_COURS ne fournit aucun numéro.");
            }
            numerobc = normaliser(numeros[0].getProchainNumFormat());
        } else {
            numerobc = normaliser(numerobc);
        }
        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ID FROM BONDECOMMANDE_CLIENT WHERE TRIM(NUMEROBC) = ? AND ID <> ?")) {
            statement.setString(1, numerobc);
            statement.setString(2, id == null ? "" : id);
            try (ResultSet result = statement.executeQuery()) {
                if (result.next()) {
                    throw new IllegalStateException(
                            "Le numéro de bon de commande est déjà utilisé : " + numerobc);
                }
            }
        }
    }

    private List<BonDeCommandeClientFille> lignes(Connection c) throws Exception {
        BonDeCommandeClientFille[] details = (BonDeCommandeClientFille[])
                getFille("BONDECOMMANDE_CLIENT_FILLE", c, "");
        List<BonDeCommandeClientFille> resultat = new ArrayList<BonDeCommandeClientFille>();
        if (details != null) for (BonDeCommandeClientFille detail : details) resultat.add(detail);
        return resultat;
    }

    private static String normaliser(String valeur) {
        return valeur == null || valeur.trim().isEmpty() ? null : valeur.trim();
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
        return new String[]{"id", "idclient", "reference", "numerobc"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idclient, reference, numerobc};
    }

    @Override
    public String getLiaisonFille() {
        return "idbc";
    }

    @Override
    public String getNomClasseFille() {
        return "vente.BonDeCommandeClientFille";
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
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

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getModepaiement() {
        return modepaiement;
    }

    public void setModepaiement(String modepaiement) {
        this.modepaiement = modepaiement;
    }

    public String getIdclient() {
        return idclient;
    }

    public void setIdclient(String idclient) {
        this.idclient = idclient;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public String getIddevise() {
        return iddevise;
    }

    public void setIddevise(String iddevise) {
        this.iddevise = iddevise;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public Date getDatebesoin() {
        return datebesoin;
    }

    public void setDatebesoin(Date datebesoin) {
        this.datebesoin = datebesoin;
    }

    public String getIdproforma() {
        return idproforma;
    }

    public void setIdproforma(String idproforma) {
        this.idproforma = idproforma;
    }

    public int getModelivraison() {
        return modelivraison;
    }

    public void setModelivraison(int modelivraison) {
        this.modelivraison = modelivraison;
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

    public double getFraislivraison() {
        return fraislivraison;
    }

    public void setFraislivraison(double fraislivraison) {
        this.fraislivraison = fraislivraison;
    }

    public String getNumerobc() {
        return numerobc;
    }

    public void setNumerobc(String numerobc) {
        this.numerobc = numerobc;
    }

    public String getIdrepresentant() {
        return idrepresentant;
    }

    public void setIdrepresentant(String idrepresentant) {
        this.idrepresentant = idrepresentant;
    }
}
