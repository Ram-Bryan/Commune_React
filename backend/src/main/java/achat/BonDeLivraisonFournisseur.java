package achat;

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

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Savepoint;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@ApjRessource(
        nom = "bons-livraison-fournisseur",
        lecture = BonDeLivraisonFournisseurLib.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class BonDeLivraisonFournisseur extends ClassMere {

    private static final String TYPE_MOUVEMENT_ENTREE = "TPMVST000001";

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, longueurMax = 200)
    private String remarque;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "bons-commande-fournisseur")
    private String idbc;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "fournisseurs", filtre = TypeFiltre.SELECT)
    private String idfournisseur;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String magasin;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "factures-fournisseur")
    private String idfacturefournisseur;
    private String iddepensedivers;

    public BonDeLivraisonFournisseur() throws Exception {
        setNomTable("AS_BONDELIVRAISON");
        setLiaisonFille("numbl");
        setNomClasseFille("achat.BonDeLivraisonFournisseurFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BL", "GETSEQ_AS_BONDELIVRAISON");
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
        return new String[]{"id", "idbc", "idfournisseur"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idbc, idfournisseur};
    }

    @Override
    public String getLiaisonFille() {
        return "numbl";
    }

    @Override
    public String getNomClasseFille() {
        return "achat.BonDeLivraisonFournisseurFille";
    }

    @Override
    public Object validerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour valider une livraison fournisseur.");
        }

        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }

        try {
            creerMouvementEntree(utilisateur, c);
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

    /** Annule le bon et le mouvement d'entrée correspondant via le modèle APJ. */
    @Override
    public Object annulerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException(
                    "La connexion est obligatoire pour annuler une livraison fournisseur.");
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
            filtre.setIdtypemvstock(TYPE_MOUVEMENT_ENTREE);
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

    private void creerMouvementEntree(String utilisateur, Connection c) throws Exception {
        if (normaliser(id) == null) {
            throw new IllegalStateException("La livraison fournisseur doit être enregistrée avant sa validation.");
        }

        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ETAT, MAGASIN, DATY, IDFOURNISSEUR FROM AS_BONDELIVRAISON "
                        + "WHERE ID = ? FOR UPDATE")) {
            statement.setString(1, id);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    throw new IllegalStateException("Livraison fournisseur introuvable : " + id);
                }
                int etatActuel = result.getInt("ETAT");
                if (etatActuel == 11) {
                    throw new IllegalStateException("La livraison fournisseur est déjà validée : " + id);
                }
                if (etatActuel <= 0) {
                    throw new IllegalStateException(
                            "Une livraison fournisseur annulée ne peut pas être validée : " + id);
                }
                magasin = result.getString("MAGASIN");
                daty = result.getDate("DATY");
                idfournisseur = result.getString("IDFOURNISSEUR");
            }
        }
        if (normaliser(magasin) == null) {
            throw new IllegalStateException("Le magasin est obligatoire sur la livraison fournisseur.");
        }
        String idMagasin = normaliser(magasin);
        if (new Magasin().getById(idMagasin, null, c) == null) {
            throw new IllegalStateException("Magasin introuvable : " + idMagasin);
        }
        String fournisseurBl = normaliser(idfournisseur);
        if (fournisseurBl != null
                && new Fournisseur().getById(fournisseurBl, null, c) == null) {
            throw new IllegalStateException("Fournisseur introuvable : " + fournisseurBl);
        }

        String idBc = normaliser(idbc);
        if (idBc != null) {
            String fournisseurBc;
            String magasinBc;
            int etatBc;
            try (PreparedStatement statement = c.prepareStatement(
                    "SELECT ETAT, FOURNISSEUR, IDMAGASIN FROM AS_BONDECOMMANDE "
                            + "WHERE ID = ? FOR UPDATE")) {
                statement.setString(1, idBc);
                try (ResultSet result = statement.executeQuery()) {
                    if (!result.next()) {
                        throw new IllegalStateException("Bon de commande fournisseur introuvable : " + idBc);
                    }
                    etatBc = result.getInt("ETAT");
                    fournisseurBc = result.getString("FOURNISSEUR");
                    magasinBc = result.getString("IDMAGASIN");
                }
            }
            if (etatBc != 11) {
                throw new IllegalStateException(
                        "Le bon de commande fournisseur doit être validé avant la livraison.");
            }
            if (normaliser(fournisseurBc) != null
                    && !normaliser(fournisseurBc).equals(fournisseurBl)) {
                throw new IllegalStateException(
                        "Le fournisseur de la livraison ne correspond pas au bon de commande.");
            }
            if (normaliser(magasinBc) != null
                    && !normaliser(magasinBc).equals(idMagasin)) {
                throw new IllegalStateException(
                        "Le magasin de la livraison ne correspond pas au bon de commande.");
            }
            try (PreparedStatement statement = c.prepareStatement(
                    "SELECT ID FROM AS_BONDECOMMANDE_FILLE WHERE IDBC = ? ORDER BY ID FOR UPDATE")) {
                statement.setString(1, idBc);
                try (ResultSet result = statement.executeQuery()) {
                    while (result.next()) {
                        // Verrouillage ordonné des lignes de commande avant contrôle du reste.
                    }
                }
            }
        }

        BonDeLivraisonFournisseurFille[] details =
                (BonDeLivraisonFournisseurFille[]) getFille("AS_BONDELIVRAISON_FILLE", c, "");
        if (details == null || details.length == 0) {
            throw new IllegalStateException("La livraison fournisseur doit contenir au moins une ligne.");
        }

        List<MvtStockFille> lignesEntree = new ArrayList<MvtStockFille>();
        Map<String, Double> quantitesLivraison = new HashMap<String, Double>();
        for (BonDeLivraisonFournisseurFille detail : details) {
            String idProduit = normaliser(detail.getProduit());
            if (normaliser(detail.getId()) == null || idProduit == null
                    || Double.isNaN(detail.getQuantite())
                    || Double.isInfinite(detail.getQuantite()) || detail.getQuantite() <= 0) {
                throw new IllegalStateException(
                        "Chaque ligne de livraison doit avoir un produit et une quantité positive.");
            }
            if (idBc != null) {
                String idLigneCommande = normaliser(detail.getIdbc_fille());
                if (idLigneCommande == null) {
                    throw new IllegalStateException("La ligne de livraison doit référencer sa ligne de commande fournisseur.");
                }
                BonDeCommandeFournisseurReceptionCpl commande = (BonDeCommandeFournisseurReceptionCpl)
                        new BonDeCommandeFournisseurReceptionCpl().getById(idLigneCommande, null, c);
                if (commande == null || !idBc.equals(normaliser(commande.getIdbc()))
                        || !idProduit.equals(normaliser(commande.getProduit()))) {
                    throw new IllegalStateException("La ligne de commande fournisseur ne correspond pas à la livraison.");
                }
                double dejaLivre = commande.getQtelivrer();
                double dejaDansDoc = quantitesLivraison.containsKey(idLigneCommande)
                        ? quantitesLivraison.get(idLigneCommande).doubleValue() : 0;
                if (dejaLivre + dejaDansDoc + detail.getQuantite() > commande.getQuantite() + 1e-9) {
                    throw new IllegalStateException("La quantité livrée dépasse le reste de la ligne de commande "
                            + idLigneCommande + ".");
                }
                quantitesLivraison.put(idLigneCommande,
                        Double.valueOf(dejaDansDoc + detail.getQuantite()));
            }

            Produit produit = (Produit) new Produit().getById(idProduit, null, c);
            if (produit == null) {
                throw new IllegalStateException("Produit introuvable : " + idProduit);
            }
            if (!StockEngage.estProduitStockable(produit)) {
                continue;
            }

            double taux = detail.getTauxdechange() <= 0 ? 1 : detail.getTauxdechange();
            if (Double.isNaN(taux) || Double.isInfinite(taux) || taux < 0) {
                throw new IllegalStateException("Le taux de change est invalide pour le produit " + idProduit);
            }
            double pu = detail.getPu();
            if (Double.isNaN(pu) || Double.isInfinite(pu) || pu < 0) {
                throw new IllegalStateException("Le prix unitaire est invalide pour le produit " + idProduit);
            }

            MvtStockFille ligne = new MvtStockFille();
            ligne.setIdproduit(idProduit);
            ligne.setDesignation(detail.getDesignation());
            ligne.setEntree(detail.getQuantite());
            ligne.setSortie(0);
            ligne.setPu(pu * taux);
            ligne.setReste(0);
            lignesEntree.add(ligne);
        }

        if (lignesEntree.isEmpty()) {
            return;
        }

        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ID FROM MVTSTOCK WHERE IDOBJET = ? AND IDMAGASIN = ? "
                        + "AND IDTYPEMVSTOCK = ? AND ETAT = 11")) {
            statement.setString(1, id);
            statement.setString(2, magasin);
            statement.setString(3, TYPE_MOUVEMENT_ENTREE);
            try (ResultSet result = statement.executeQuery()) {
                if (result.next()) {
                    throw new IllegalStateException(
                            "Un mouvement d'entrée existe déjà pour la livraison fournisseur " + id);
                }
            }
        }

        MvtStock mouvement = new MvtStock();
        mouvement.setIdobjet(id);
        mouvement.setDaty(daty);
        mouvement.setDesignation("Mouvement de stock relatif à la livraison " + id);
        mouvement.setIdpoint(magasin);
        mouvement.setIdtypemvstock(TYPE_MOUVEMENT_ENTREE);
        mouvement.setIdmagasin(magasin);
        mouvement.setFille(lignesEntree.toArray(new MvtStockFille[lignesEntree.size()]));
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

    public String getIdfournisseur() {
        return idfournisseur;
    }

    public void setIdfournisseur(String idfournisseur) {
        this.idfournisseur = idfournisseur;
    }

    public String getMagasin() {
        return magasin;
    }

    public void setMagasin(String magasin) {
        this.magasin = magasin;
    }

    public String getIdfacturefournisseur() {
        return idfacturefournisseur;
    }

    public void setIdfacturefournisseur(String idfacturefournisseur) {
        this.idfacturefournisseur = idfacturefournisseur;
    }

    public String getIddepensedivers() {
        return iddepensedivers;
    }

    public void setIddepensedivers(String iddepensedivers) {
        this.iddepensedivers = iddepensedivers;
    }
}
