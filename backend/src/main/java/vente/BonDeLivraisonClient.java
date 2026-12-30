package vente;

import bean.ClassMere;
import bean.CGenUtil;
import api.annotation.ApjAction;
import api.annotation.ApjActions;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeAction;
import api.registre.TypeFiltre;
import referentiel.Produit;
import stock.Magasin;
import stock.MvtStock;
import stock.MvtStockFille;
import stock.StockEngage;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Savepoint;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@ApjRessource(
        nom = "bons-livraison-client",
        lecture = BonDeLivraisonClientLib.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class BonDeLivraisonClient extends ClassMere {

    private static final String TYPE_MOUVEMENT_SORTIE = "TPMVST000022";

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, longueurMax = 200)
    private String remarque;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50,
            lookup = "ventes-livrables")
    private String idvente;
    @ApjChamp
    private String idbc;
    @ApjChamp(ecriture = true, obligatoire = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50)
    private String magasin;
    private String idorigine;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String idclient;
    @ApjChamp(ecriture = true, longueurMax = 250)
    private String description;
    @ApjChamp(ecriture = true, longueurMax = 250)
    private String vehicule;
    @ApjChamp(ecriture = true, longueurMax = 250)
    private String chauffeur;

    public BonDeLivraisonClient() throws Exception {
        setNomTable("AS_BONDELIVRAISON_CLIENT");
        setLiaisonFille("numbl");
        setNomClasseFille("vente.BonDeLivraisonClientFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BLC", "GETSEQ_BL_CLIENT");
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
        return new String[]{"id", "idvente", "idclient"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idvente, idclient};
    }

    @Override
    public String getLiaisonFille() {
        return "numbl";
    }

    @Override
    public String getNomClasseFille() {
        return "vente.BonDeLivraisonClientFille";
    }

    @Override
    public Object validerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour valider une livraison client.");
        }

        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }

        try {
            creerMouvementSortie(utilisateur, c);
            Object resultat = super.validerObject(utilisateur, c);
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

    /** Annule la livraison et son mouvement de stock dans la transaction APJ courante. */
    @Override
    public Object annulerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException(
                    "La connexion est obligatoire pour annuler une livraison client.");
        }
        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }
        try {
            MvtStock filtre = new MvtStock();
            filtre.setIdobjet(id);
            filtre.setIdtypemvstock(TYPE_MOUVEMENT_SORTIE);
            filtre.setEtat(11);
            filtre.addAttributRecherchePrecis("idobjet");
            filtre.addAttributRecherchePrecis("idtypemvstock");
            filtre.addAttributRecherchePrecis("etat");
            MvtStock[] mouvements = (MvtStock[]) CGenUtil.rechercher(filtre, null, null, c, "");
            if (mouvements != null) {
                for (MvtStock mouvement : mouvements) {
                    mouvement.annulerObject(utilisateur, c);
                }
            }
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

    private void creerMouvementSortie(String utilisateur, Connection c) throws Exception {
        if (normaliser(id) == null) {
            throw new IllegalStateException("La livraison doit être enregistrée avant sa validation.");
        }

        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ETAT, IDVENTE, MAGASIN, DATY FROM AS_BONDELIVRAISON_CLIENT "
                        + "WHERE ID = ? FOR UPDATE")) {
            statement.setString(1, id);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    throw new IllegalStateException("Livraison client introuvable : " + id);
                }
                int etatActuel = result.getInt("ETAT");
                if (etatActuel == 11) {
                    throw new IllegalStateException("La livraison client est déjà validée : " + id);
                }
                if (etatActuel <= 0) {
                    throw new IllegalStateException("Une livraison client annulée ne peut pas être validée : " + id);
                }
                idvente = result.getString("IDVENTE");
                magasin = result.getString("MAGASIN");
                daty = result.getDate("DATY");
            }
        }
        if (normaliser(idvente) == null || normaliser(magasin) == null) {
            throw new IllegalStateException("La vente et le magasin sont obligatoires sur la livraison client.");
        }
        String idMagasin = normaliser(magasin);
        if (new Magasin().getById(idMagasin, null, c) == null) {
            throw new IllegalStateException("Magasin introuvable : " + idMagasin);
        }
        String idClientBl = normaliser(idclient);
        if (idClientBl != null && new Client().getById(idClientBl, null, c) == null) {
            throw new IllegalStateException("Client introuvable : " + idClientBl);
        }
        String idClientVente;
        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ETAT, IDMAGASIN, IDCLIENT FROM VENTE WHERE ID = ? FOR UPDATE")) {
            statement.setString(1, idvente);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next() || result.getInt("ETAT") != 11) {
                    throw new IllegalStateException("La vente doit être validée avant sa livraison.");
                }
                if (!idMagasin.equals(normaliser(result.getString("IDMAGASIN")))) {
                    throw new IllegalStateException(
                            "Le magasin de livraison doit correspondre au magasin de la vente.");
                }
                idClientVente = normaliser(result.getString("IDCLIENT"));
            }
        }
        if (idClientBl != null && idClientVente != null && !idClientBl.equals(idClientVente)) {
            throw new IllegalStateException(
                    "Le client de livraison doit correspondre au client de la vente.");
        }
        String idBc = normaliser(idbc);
        if (idBc != null) {
            String idClientBc = null;
            String magasinBc = null;
            try (PreparedStatement statement = c.prepareStatement(
                    "SELECT IDCLIENT, IDMAGASIN FROM BONDECOMMANDE_CLIENT WHERE ID = ? FOR UPDATE")) {
                statement.setString(1, idBc);
                try (ResultSet result = statement.executeQuery()) {
                    if (!result.next()) {
                        throw new IllegalStateException(
                                "Bon de commande client introuvable : " + idBc);
                    }
                    idClientBc = normaliser(result.getString("IDCLIENT"));
                    magasinBc = normaliser(result.getString("IDMAGASIN"));
                }
            }
            if (idClientBc != null && !idClientBc.equals(idClientVente == null ? idClientBl : idClientVente)) {
                throw new IllegalStateException(
                        "Le client de la livraison ne correspond pas au bon de commande client.");
            }
            if (magasinBc != null && !magasinBc.equals(idMagasin)) {
                throw new IllegalStateException(
                        "Le magasin de la livraison ne correspond pas au bon de commande client.");
            }
        }

        BonDeLivraisonClientFille[] details =
                (BonDeLivraisonClientFille[]) getFille("AS_BONDELIVRAISON_CLIENT_FILLE", c, "");
        if (details == null || details.length == 0) {
            throw new IllegalStateException("La livraison client doit contenir au moins une ligne.");
        }
        List<BonDeLivraisonClientFille> detailsTries =
                new ArrayList<BonDeLivraisonClientFille>();
        Collections.addAll(detailsTries, details);
        Collections.sort(detailsTries, new Comparator<BonDeLivraisonClientFille>() {
            @Override
            public int compare(BonDeLivraisonClientFille gauche, BonDeLivraisonClientFille droite) {
                String idGauche = normaliser(gauche.getIdventedetail());
                String idDroite = normaliser(droite.getIdventedetail());
                if (idGauche == null) {
                    return idDroite == null ? 0 : -1;
                }
                return idDroite == null ? 1 : idGauche.compareTo(idDroite);
            }
        });

        List<MvtStockFille> lignesSortie = new ArrayList<MvtStockFille>();
        Map<String, BigDecimal> quantitesRestantesVente =
                new HashMap<String, BigDecimal>();
        String sqlDetailVente = "SELECT IDPRODUIT, NVL(QTE, 0) AS QTE FROM VENTE_DETAILS "
                + "WHERE ID = ? AND IDVENTE = ? FOR UPDATE";
        String sqlQuantiteLivree = "SELECT NVL(SUM(NVL(blf.QUANTITE, 0)), 0) "
                + "FROM AS_BONDELIVRAISON_CLIENT_FILLE blf "
                + "JOIN AS_BONDELIVRAISON_CLIENT bl ON bl.ID = blf.NUMBL "
                + "WHERE bl.ETAT = 11 AND blf.IDVENTEDETAIL = ?";
        for (BonDeLivraisonClientFille detail : detailsTries) {
            String idProduit = normaliser(detail.getProduit());
            String idDetailVente = normaliser(detail.getIdventedetail());
            if (normaliser(detail.getId()) == null || idProduit == null || idDetailVente == null
                    || Double.isNaN(detail.getQuantite())
                    || Double.isInfinite(detail.getQuantite()) || detail.getQuantite() <= 0) {
                throw new IllegalStateException(
                        "Chaque ligne de livraison doit référencer un produit, un détail de vente et une quantité positive.");
            }

            BigDecimal quantiteVente;
            try (PreparedStatement statement = c.prepareStatement(sqlDetailVente)) {
                statement.setString(1, idDetailVente);
                statement.setString(2, idvente);
                try (ResultSet result = statement.executeQuery()) {
                    if (!result.next() || !idProduit.equals(result.getString("IDPRODUIT"))) {
                        throw new IllegalStateException(
                                "Le produit de la livraison ne correspond pas au détail de vente " + idDetailVente);
                    }
                    quantiteVente = result.getBigDecimal("QTE");
                }
            }
            BigDecimal quantiteRestante = quantitesRestantesVente.get(idDetailVente);
            if (quantiteRestante == null) {
                BigDecimal quantiteLivree = BigDecimal.ZERO;
                try (PreparedStatement statement = c.prepareStatement(sqlQuantiteLivree)) {
                    statement.setString(1, idDetailVente);
                    try (ResultSet result = statement.executeQuery()) {
                        if (result.next()) {
                            quantiteLivree = result.getBigDecimal(1);
                        }
                    }
                }
                quantiteRestante = (quantiteVente == null ? BigDecimal.ZERO : quantiteVente)
                        .subtract(quantiteLivree == null ? BigDecimal.ZERO : quantiteLivree);
            }
            BigDecimal quantiteDemandee = BigDecimal.valueOf(detail.getQuantite());
            if (quantiteDemandee.compareTo(quantiteRestante) > 0) {
                throw new IllegalStateException(
                        "La quantité à livrer dépasse le reste de la ligne de vente "
                                + idDetailVente + " (reste : " + quantiteRestante + ").");
            }
            quantitesRestantesVente.put(
                    idDetailVente, quantiteRestante.subtract(quantiteDemandee));

            Produit produit = (Produit) new Produit().getById(idProduit, null, c);
            if (produit == null) {
                throw new IllegalStateException("Produit introuvable : " + idProduit);
            }
            if (!StockEngage.estProduitStockable(produit)) {
                continue;
            }

            MvtStockFille ligne = new MvtStockFille();
            ligne.setIdproduit(idProduit);
            ligne.setIdventedetail(idDetailVente);
            ligne.setMvtsrc(normaliser(detail.getMvtsrc()));
            ligne.setEntree(Double.valueOf(0));
            ligne.setSortie(detail.getQuantite());
            ligne.setReste(Double.valueOf(0));
            lignesSortie.add(ligne);
        }

        if (lignesSortie.isEmpty()) {
            return;
        }

        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ID FROM MVTSTOCK WHERE IDOBJET = ? AND IDVENTE = ? "
                        + "AND IDMAGASIN = ? AND IDTYPEMVSTOCK = ? AND ETAT = 11")) {
            statement.setString(1, id);
            statement.setString(2, idvente);
            statement.setString(3, magasin);
            statement.setString(4, TYPE_MOUVEMENT_SORTIE);
            try (ResultSet result = statement.executeQuery()) {
                if (result.next()) {
                    throw new IllegalStateException(
                            "Un mouvement de sortie existe déjà pour la livraison client " + id);
                }
            }
        }

        MvtStock mouvement = new MvtStock();
        mouvement.setIdobjet(id);
        mouvement.setDaty(daty);
        mouvement.setDesignation("Mouvement de stock relatif à la livraison " + id);
        mouvement.setIdpoint(magasin);
        mouvement.setIdtypemvstock(TYPE_MOUVEMENT_SORTIE);
        mouvement.setIdvente(idvente);
        mouvement.setIdmagasin(magasin);
        mouvement.setFille(lignesSortie.toArray(new MvtStockFille[lignesSortie.size()]));
        mouvement.createObject(utilisateur, c);
        mouvement.validerObject(utilisateur, c);
    }

    private static String normaliser(String valeur) {
        return valeur == null || valeur.trim().isEmpty() ? null : valeur.trim();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getRemarque() {
        return remarque;
    }

    public void setRemarque(String remarque) {
        this.remarque = remarque;
    }

    public String getIdvente() {
        return idvente;
    }

    public void setIdvente(String idvente) {
        this.idvente = idvente;
    }

    public String getIdbc() {
        return idbc;
    }

    public void setIdbc(String idbc) {
        this.idbc = idbc;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getMagasin() {
        return magasin;
    }

    public void setMagasin(String magasin) {
        this.magasin = magasin;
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

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getVehicule() {
        return vehicule;
    }

    public void setVehicule(String vehicule) {
        this.vehicule = vehicule;
    }

    public String getChauffeur() {
        return chauffeur;
    }

    public void setChauffeur(String chauffeur) {
        this.chauffeur = chauffeur;
    }
}
