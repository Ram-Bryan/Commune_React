package stock;

import bean.ClassMere;
import bean.CGenUtil;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeFiltre;
import referentiel.Produit;
import vente.Vente;
import vente.VenteDetails;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

@ApjRessource(
        nom = "stock-engage",
        lecture = StockEngageLib.class,
        champsLectureSupplementaires = {"etat"},
        lectureSeule = true)
public class StockEngage extends ClassMere {

    private static final String CATEGORIE_AUTRE = "CATING000041";
    private static final String CATEGORIE_SERVICE = "CATINGSERVICE";
    private static final BigDecimal ZERO = BigDecimal.ZERO;

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(filtre = TypeFiltre.TEXTE)
    private String designation;
    @ApjChamp(lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(lookup = "ventes", filtre = TypeFiltre.SELECT)
    private String idvente;
    @ApjChamp
    private String idtransfert;
    @ApjChamp(lookup = "types-mvt-stock", filtre = TypeFiltre.SELECT)
    private String idtypemvstock;
    @ApjChamp(tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    private String idpoint;
    @ApjChamp
    private String idobjet;
    private String fabprecedent;

    public StockEngage() throws Exception {
        setNomTable("STOCK_ENGAGE");
        setLiaisonFille("idmvtstock");
        setNomClasseFille("stock.StockEngageFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("SE", "GETSEQ_STOCK_ENGAGE");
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
        return new String[]{"id", "designation", "idmagasin", "idvente"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, designation, idmagasin, idvente};
    }

    @Override
    public String getLiaisonFille() {
        return "idmvtstock";
    }

    @Override
    public String getNomClasseFille() {
        return "stock.StockEngageFille";
    }

    public static StockEngage creerPourVente(String utilisateur, Vente vente, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour engager le stock.");
        }
        if (vente == null || normaliser(vente.getId()) == null || normaliser(vente.getIdmagasin()) == null) {
            throw new IllegalStateException("La vente et son magasin doivent être enregistrés avant l'engagement.");
        }

        VenteDetails[] details = (VenteDetails[]) vente.getFille("VENTE_DETAILS", c, "");
        if (details == null || details.length == 0) {
            return null;
        }

        TreeSet<String> idsProduits = new TreeSet<String>();
        for (VenteDetails detail : details) {
            String idProduit = normaliser(detail.getIdproduit());
            if (idProduit != null) {
                idsProduits.add(idProduit);
            }
        }

        Map<String, Produit> produits = new HashMap<String, Produit>();
        for (String idProduit : idsProduits) {
            try (PreparedStatement statement = c.prepareStatement(
                    "SELECT ID FROM AS_INGREDIENTS WHERE ID = ? FOR UPDATE")) {
                statement.setString(1, idProduit);
                try (ResultSet result = statement.executeQuery()) {
                    if (!result.next()) {
                        throw new IllegalStateException("Produit introuvable : " + idProduit);
                    }
                }
            }
            Produit produit = (Produit) new Produit().getById(idProduit, null, c);
            if (produit == null) {
                throw new IllegalStateException("Produit introuvable : " + idProduit);
            }
            produits.put(idProduit, produit);
        }

        Map<String, BigDecimal> quantitesParProduit = new HashMap<String, BigDecimal>();
        List<StockEngageFille> lignesEngagees = new ArrayList<StockEngageFille>();
        for (VenteDetails detail : details) {
            String idProduit = normaliser(detail.getIdproduit());
            if (idProduit == null) {
                continue;
            }
            Produit produit = produits.get(idProduit);
            if (!estProduitStockable(produit)) {
                continue;
            }
            String typeStock = normaliser(produit.getTypestock());
            if (!"FIFO".equalsIgnoreCase(typeStock) && !"LIFO".equalsIgnoreCase(typeStock)
                    && !"CUMP".equalsIgnoreCase(typeStock) && !"LOT".equalsIgnoreCase(typeStock)) {
                throw new IllegalStateException("Type de stock non pris en charge pour le produit " + idProduit
                        + " : " + typeStock);
            }
            if (normaliser(detail.getId()) == null) {
                throw new IllegalStateException("Chaque détail de vente doit être enregistré avant l'engagement.");
            }

            BigDecimal quantite = BigDecimal.valueOf(detail.getQte());
            if (quantite.signum() <= 0) {
                throw new IllegalStateException("La quantité doit être positive pour le produit " + idProduit);
            }
            BigDecimal cumul = quantitesParProduit.get(idProduit);
            quantitesParProduit.put(idProduit, (cumul == null ? ZERO : cumul).add(quantite));

            StockEngageFille ligne = new StockEngageFille();
            ligne.setIdproduit(idProduit);
            ligne.setIdventedetail(detail.getId());
            ligne.setDesignation("Engagement détail : " + detail.getId());
            ligne.setEntree(Double.valueOf(0));
            ligne.setSortie(Double.valueOf(quantite.doubleValue()));
            ligne.setPu(detail.getPu());
            ligne.setReste(Double.valueOf(0));
            lignesEngagees.add(ligne);
        }

        if (lignesEngagees.isEmpty()) {
            return null;
        }

        for (Map.Entry<String, BigDecimal> demande : quantitesParProduit.entrySet()) {
            BigDecimal disponible = lireStockDisponible(
                    demande.getKey(), vente.getIdmagasin(), c);
            if (demande.getValue().compareTo(disponible) > 0) {
                throw new IllegalStateException("Stock insuffisant pour le produit " + demande.getKey()
                        + " dans le magasin " + vente.getIdmagasin() + " (disponible : " + disponible + ").");
            }
        }

        StockEngage engagement = new StockEngage();
        engagement.setDesignation("Engagement de la vente " + vente.getId());
        engagement.setIdmagasin(vente.getIdmagasin());
        engagement.setIdvente(vente.getId());
        engagement.setIdobjet(vente.getId());
        engagement.setIdtypemvstock("TPMVST000022");
        engagement.setDaty(vente.getDaty());
        engagement.setEtat(11);
        engagement.setFille(lignesEngagees.toArray(new StockEngageFille[lignesEngagees.size()]));
        engagement.createObject(utilisateur, c);
        return engagement;
    }

    /** Annule les engagements générés pour une vente, en restant dans les modèles APJ. */
    public static void annulerPourVente(String utilisateur, String idVente, Connection c)
            throws Exception {
        StockEngage filtre = new StockEngage();
        filtre.setIdvente(idVente);
        filtre.setEtat(11);
        filtre.addAttributRecherchePrecis("idvente");
        filtre.addAttributRecherchePrecis("etat");
        StockEngage[] engagements = (StockEngage[]) CGenUtil.rechercher(filtre, null, null, c, "");
        if (engagements != null) {
            for (StockEngage engagement : engagements) {
                engagement.annulerObject(utilisateur, c);
            }
        }
    }

    /** Annulation interne par changement d'état APJ; aucune action HTTP n'est exposée. */
    @Override
    public Object annulerObject(String utilisateur, Connection c) throws Exception {
        if (getEtat() >= 11) {
            setMode("modif");
            setEtat(0);
            updateToTableWithHisto(utilisateur, c);
            return this;
        }
        return super.annulerObject(utilisateur, c);
    }

    public static boolean estProduitStockable(Produit produit) {
        if (produit == null) {
            throw new IllegalArgumentException("Le produit est obligatoire pour déterminer son type de stock.");
        }
        String categorie = normaliser(produit.getCategorieingredient());
        return !CATEGORIE_AUTRE.equalsIgnoreCase(categorie)
                && !CATEGORIE_SERVICE.equalsIgnoreCase(categorie);
    }

    private static BigDecimal lireStockDisponible(String idProduit, String idMagasin, Connection c)
            throws SQLException {
        String sql = "SELECT "
                + "(SELECT NVL(SUM(NVL(f.ENTREE, 0) - NVL(f.SORTIE, 0)), 0) "
                + "FROM MVTSTOCKFILLE f JOIN MVTSTOCK m ON m.ID = f.IDMVTSTOCK "
                + "WHERE m.ETAT = 11 AND f.IDPRODUIT = ? AND m.IDMAGASIN = ?) "
                + "- (SELECT NVL(SUM(NVL(sf.SORTIE, 0) - NVL(sf.ENTREE, 0)), 0) "
                + "FROM STOCK_ENGAGE_FILLE sf JOIN STOCK_ENGAGE se ON se.ID = sf.IDMVTSTOCK "
                + "WHERE se.ETAT = 11 AND sf.IDPRODUIT = ? AND se.IDMAGASIN = ?) AS DISPONIBLE "
                + "FROM DUAL";
        try (PreparedStatement statement = c.prepareStatement(sql)) {
            statement.setString(1, idProduit);
            statement.setString(2, idMagasin);
            statement.setString(3, idProduit);
            statement.setString(4, idMagasin);
            try (ResultSet result = statement.executeQuery()) {
                result.next();
                return valeur(result.getBigDecimal("DISPONIBLE"));
            }
        }
    }

    private static BigDecimal valeur(Double valeur) {
        return valeur == null ? ZERO : BigDecimal.valueOf(valeur.doubleValue());
    }

    private static BigDecimal valeur(BigDecimal valeur) {
        return valeur == null ? ZERO : valeur;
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

    public String getIdvente() {
        return idvente;
    }

    public void setIdvente(String idvente) {
        this.idvente = idvente;
    }

    public String getIdtransfert() {
        return idtransfert;
    }

    public void setIdtransfert(String idtransfert) {
        this.idtransfert = idtransfert;
    }

    public String getIdtypemvstock() {
        return idtypemvstock;
    }

    public void setIdtypemvstock(String idtypemvstock) {
        this.idtypemvstock = idtypemvstock;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getIdpoint() {
        return idpoint;
    }

    public void setIdpoint(String idpoint) {
        this.idpoint = idpoint;
    }

    public String getIdobjet() {
        return idobjet;
    }

    public void setIdobjet(String idobjet) {
        this.idobjet = idobjet;
    }

    public String getFabprecedent() {
        return fabprecedent;
    }

    public void setFabprecedent(String fabprecedent) {
        this.fabprecedent = fabprecedent;
    }
}
