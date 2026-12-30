package stock;

import bean.ClassMere;
import api.annotation.ApjAction;
import api.annotation.ApjActions;
import api.annotation.ApjChamp;
import api.annotation.ApjLookup;
import api.annotation.ApjRessource;
import api.registre.TypeAction;
import api.registre.TypeFiltre;
import referentiel.Produit;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Savepoint;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeSet;

@ApjRessource(
        nom = "mvt-stock",
        lecture = MvtStockLib.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
@ApjLookup(nom = "lots-disponibles", recherche = "id",
        libelles = {"id"}, valeur = "id")
public class MvtStock extends ClassMere {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, longueurMax = 255, filtre = TypeFiltre.TEXTE)
    private String designation;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "ventes")
    private String idvente;
    @ApjChamp
    private String idtransfert;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "types-mvt-stock", filtre = TypeFiltre.SELECT)
    private String idtypemvstock;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    private String idpoint;
    @ApjChamp
    private String idobjet;
    private String fabprecedent;
    private String idcategoriestock;
    @ApjChamp(ecriture = true, longueurMax = 10)
    private String heure;

    private static final BigDecimal ZERO = BigDecimal.ZERO;

    static final class LotStock {
        final String id;
        final BigDecimal pu;
        private BigDecimal reste;

        LotStock(String id, BigDecimal pu, BigDecimal reste) {
            this.id = id;
            this.pu = pu;
            this.reste = reste;
        }

    }

    public static final class LotDisponible {
        public final String id;
        public final BigDecimal reste;

        private LotDisponible(String id, BigDecimal reste) {
            this.id = id;
            this.reste = reste;
        }
    }

    static final class AllocationStock {
        final String idSource;
        final BigDecimal quantite;
        final BigDecimal pu;

        private AllocationStock(String idSource, BigDecimal quantite, BigDecimal pu) {
            this.idSource = idSource;
            this.quantite = quantite;
            this.pu = pu;
        }
    }

    public MvtStock() throws Exception {
        setNomTable("MVTSTOCK");
        setLiaisonFille("idmvtstock");
        setNomClasseFille("stock.MvtStockFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("MVT", "GETSEQ_MVTSTOCK");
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
        return "stock.MvtStockFille";
    }

    @Override
    public Object validerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour valider un mouvement de stock.");
        }

        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }

        try {
            validerMouvement(utilisateur, c);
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

    private void validerMouvement(String utilisateur, Connection c) throws Exception {
        if (id == null || id.trim().isEmpty()) {
            throw new IllegalStateException("Le mouvement de stock doit être enregistré avant sa validation.");
        }

        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ETAT, IDMAGASIN, IDVENTE FROM MVTSTOCK WHERE ID = ? FOR UPDATE")) {
            statement.setString(1, id);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    throw new IllegalStateException("Mouvement de stock introuvable : " + id);
                }
                int etatActuel = result.getInt("ETAT");
                if (etatActuel == 11) {
                    throw new IllegalStateException("Le mouvement de stock est déjà validé : " + id);
                }
                if (etatActuel <= 0) {
                    throw new IllegalStateException("Un mouvement annulé ne peut pas être validé : " + id);
                }
                idmagasin = result.getString("IDMAGASIN");
                idvente = result.getString("IDVENTE");
            }
        }
        if (idmagasin == null || idmagasin.trim().isEmpty()) {
            throw new IllegalStateException("Le magasin du mouvement de stock est obligatoire.");
        }

        MvtStockFille[] lignes = (MvtStockFille[]) getFille("MVTSTOCKFILLE", c, "");
        if (lignes == null || lignes.length == 0) {
            throw new IllegalStateException("Le mouvement de stock doit contenir au moins une ligne.");
        }

        TreeSet<String> idsProduits = new TreeSet<String>();
        for (MvtStockFille ligne : lignes) {
            validerLigne(ligne);
            idsProduits.add(ligne.getIdproduit());
        }

        Map<String, Produit> produits = new LinkedHashMap<String, Produit>();
        Map<String, BigDecimal> stocksGlobaux = new HashMap<String, BigDecimal>();
        for (String idProduit : idsProduits) {
            verrouillerProduit(idProduit, c);
            Produit produit = (Produit) new Produit().getById(idProduit, null, c);
            if (produit == null) {
                throw new IllegalStateException("Produit introuvable : " + idProduit);
            }
            String typeStock = produit.getTypestock();
            if (typeStock == null || typeStock.trim().isEmpty()) {
                throw new IllegalStateException("Le type de stock est obligatoire pour le produit " + idProduit);
            }
            String typeNormalise = typeStock.trim().toUpperCase(Locale.ROOT);
            if (!"FIFO".equals(typeNormalise) && !"LIFO".equals(typeNormalise)
                    && !"LOT".equals(typeNormalise) && !"CUMP".equals(typeNormalise)) {
                throw new IllegalStateException("Type de stock non pris en charge pour le produit "
                        + idProduit + " : " + typeNormalise);
            }
            produits.put(idProduit, produit);
            stocksGlobaux.put(idProduit, lireStockGlobal(idProduit, c));
        }

        Map<String, BigDecimal> stocksMagasin = new HashMap<String, BigDecimal>();
        Map<String, List<LotStock>> lotsParProduit = new HashMap<String, List<LotStock>>();
        List<MvtStockFille> lignesValidees = new ArrayList<MvtStockFille>();
        Map<String, Boolean> prixModifies = new HashMap<String, Boolean>();

        for (MvtStockFille ligne : lignes) {
            String idProduit = ligne.getIdproduit();
            Produit produit = produits.get(idProduit);
            BigDecimal entree = valeur(ligne.getEntree());
            BigDecimal sortie = valeur(ligne.getSortie());
            BigDecimal stockGlobal = stocksGlobaux.get(idProduit);

            if (entree.signum() > 0) {
                BigDecimal puEntree = valeur(ligne.getPu());
                if (puEntree.signum() < 0) {
                    throw new IllegalStateException("Le prix unitaire d'une entrée ne peut pas être négatif.");
                }
                if ("CUMP".equalsIgnoreCase(produit.getTypestock().trim())) {
                    BigDecimal nouveauPu = calculerCump(
                            stockGlobal, valeur(produit.getPu()), entree, puEntree);
                    produit.setPu(Double.valueOf(nouveauPu.doubleValue()));
                    prixModifies.put(idProduit, Boolean.TRUE);
                }
                ligne.setReste(entree.doubleValue());
                ligne.updateToTable(c);
                stocksGlobaux.put(idProduit, stockGlobal.add(entree));
                lignesValidees.add(ligne);
                continue;
            }

            String typeStock = produit.getTypestock().trim().toUpperCase(Locale.ROOT);
            if (!"FIFO".equals(typeStock) && !"LIFO".equals(typeStock)
                    && !"LOT".equals(typeStock) && !"CUMP".equals(typeStock)) {
                throw new IllegalStateException("Type de stock non pris en charge pour le produit "
                        + idProduit + " : " + typeStock);
            }

            BigDecimal stockMagasin = stocksMagasin.get(idProduit);
            if (stockMagasin == null) {
                stockMagasin = lireStockMagasin(idProduit, idmagasin, c);
            }
            if (sortie.compareTo(stockMagasin) > 0) {
                throw new IllegalStateException("Stock insuffisant pour le produit " + idProduit
                        + " dans le magasin " + idmagasin + " (disponible : " + stockMagasin + ").");
            }
            stocksMagasin.put(idProduit, stockMagasin.subtract(sortie));

            if ("CUMP".equals(typeStock)) {
                if (aValeur(ligne.getMvtsrc())) {
                    throw new IllegalStateException("Un mouvement CUMP ne doit pas référencer un lot source.");
                }
                ligne.setPu(Double.valueOf(produit.getPu()));
                ligne.setReste(Double.valueOf(0));
                ligne.updateToTable(c);
                lignesValidees.add(ligne);
            } else {
                List<LotStock> lots = lotsParProduit.get(idProduit);
                if (lots == null) {
                    lots = lireLots(idProduit, idmagasin, typeStock, c);
                    lotsParProduit.put(idProduit, lots);
                }
                allouerSortie(utilisateur, c, ligne, sortie, typeStock, lots, lignesValidees);
            }
            stocksGlobaux.put(idProduit, stockGlobal.subtract(sortie));
        }

        for (String idProduit : idsProduits) {
            Produit produit = produits.get(idProduit);
            BigDecimal nouveauReste = stocksGlobaux.get(idProduit);
            produit.setReste(Double.valueOf(nouveauReste.doubleValue()));
            if (Boolean.TRUE.equals(prixModifies.get(idProduit))) {
                try (PreparedStatement statement = c.prepareStatement(
                        "UPDATE AS_INGREDIENTS SET RESTE = ?, PU = ? WHERE ID = ?")) {
                    statement.setBigDecimal(1, nouveauReste);
                    statement.setBigDecimal(2, valeur(produit.getPu()).setScale(2, RoundingMode.HALF_UP));
                    statement.setString(3, idProduit);
                    statement.executeUpdate();
                }
            } else {
                try (PreparedStatement statement = c.prepareStatement(
                        "UPDATE AS_INGREDIENTS SET RESTE = ? WHERE ID = ?")) {
                    statement.setBigDecimal(1, nouveauReste);
                    statement.setString(2, idProduit);
                    statement.executeUpdate();
                }
            }
        }

        setFille(lignesValidees.toArray(new MvtStockFille[lignesValidees.size()]));
        libererEngagements(lignesValidees, c);
    }

    @Override
    public Object annulerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour annuler un mouvement de stock.");
        }
        if (id == null || id.trim().isEmpty()) {
            throw new IllegalStateException("Le mouvement de stock doit être enregistré avant son annulation.");
        }

        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }

        try {
            int etatActuel;
            String idMagasinActuel;
            String idVenteActuelle;
            String idTransfertActuel;
            String idTypeActuel;
            Date datyActuelle;
            String designationActuelle;
            try (PreparedStatement statement = c.prepareStatement(
                    "SELECT ETAT, IDMAGASIN, IDVENTE, IDTRANSFERT, IDTYPEMVSTOCK, DATY, DESIGNATION "
                            + "FROM MVTSTOCK WHERE ID = ? FOR UPDATE")) {
                statement.setString(1, id);
                try (ResultSet result = statement.executeQuery()) {
                    if (!result.next()) {
                        throw new IllegalStateException("Mouvement de stock introuvable : " + id);
                    }
                    etatActuel = result.getInt("ETAT");
                    idMagasinActuel = result.getString("IDMAGASIN");
                    idVenteActuelle = result.getString("IDVENTE");
                    idTransfertActuel = result.getString("IDTRANSFERT");
                    idTypeActuel = result.getString("IDTYPEMVSTOCK");
                    datyActuelle = result.getDate("DATY");
                    designationActuelle = result.getString("DESIGNATION");
                }
            }

            if (etatActuel <= 0) {
                throw new IllegalStateException("Le mouvement de stock est déjà annulé : " + id);
            }

            if (etatActuel == 11) {
                try (PreparedStatement statement = c.prepareStatement(
                        "SELECT ID FROM MVTSTOCK WHERE IDOBJET = ? AND ETAT = 11 "
                                + "AND DESIGNATION LIKE ?")) {
                    statement.setString(1, id);
                    statement.setString(2, "Annulation du mouvement %");
                    try (ResultSet result = statement.executeQuery()) {
                        if (result.next()) {
                            throw new IllegalStateException(
                                    "Un mouvement inverse existe déjà pour : " + id);
                        }
                    }
                }

                MvtStockFille[] lignes = (MvtStockFille[]) getFille("MVTSTOCKFILLE", c, "");
                if (lignes != null && lignes.length > 0) {
                    List<MvtStockFille> lignesInverses = new ArrayList<MvtStockFille>();
                    for (MvtStockFille ligne : lignes) {
                        Produit produit = (Produit) new Produit().getById(ligne.getIdproduit(), null, c);
                        if (produit == null) {
                            throw new IllegalStateException("Produit introuvable : " + ligne.getIdproduit());
                        }
                        boolean estCump = "CUMP".equalsIgnoreCase(normaliser(produit.getTypestock()));
                        lignesInverses.add(construireLigneInverse(ligne, estCump));
                    }

                    MvtStock inverse = new MvtStock();
                    inverse.setIdobjet(id);
                    inverse.setIdmagasin(idMagasinActuel);
                    inverse.setIdvente(idVenteActuelle);
                    inverse.setIdtransfert(idTransfertActuel);
                    inverse.setIdtypemvstock(idTypeActuel);
                    inverse.setDaty(datyActuelle);
                    inverse.setDesignation("Annulation du mouvement " + id
                            + (designationActuelle == null ? "" : " (" + designationActuelle + ")"));
                    inverse.setFille(lignesInverses.toArray(new MvtStockFille[lignesInverses.size()]));
                    inverse.createObject(utilisateur, c);
                    inverse.validerObject(utilisateur, c);
                    restaurerEngagements(lignes, idVenteActuelle, idMagasinActuel, c);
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

    static BigDecimal calculerCump(BigDecimal stockGlobal, BigDecimal ancienPu,
            BigDecimal entree, BigDecimal puEntree) {
        if (entree == null || entree.signum() <= 0) {
            throw new IllegalArgumentException("La quantité entrée doit être positive.");
        }
        if (puEntree == null || puEntree.signum() < 0) {
            throw new IllegalArgumentException("Le prix unitaire d'entrée ne peut pas être négatif.");
        }
        BigDecimal stock = valeur(stockGlobal);
        BigDecimal puPrecedent = valeur(ancienPu);
        if (stock.signum() <= 0) {
            return puEntree.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal nouveauStock = stock.add(entree);
        return stock.multiply(puPrecedent)
                .add(entree.multiply(puEntree))
                .divide(nouveauStock, 2, RoundingMode.HALF_UP);
    }

    static MvtStockFille construireLigneInverse(MvtStockFille source, boolean estCump) throws Exception {
        if (source == null) {
            throw new IllegalArgumentException("La ligne source est obligatoire.");
        }
        MvtStockFille inverse = new MvtStockFille();
        inverse.setIdproduit(source.getIdproduit());
        inverse.setIdventedetail(source.getIdventedetail());
        inverse.setIdtransfertdetail(source.getIdtransfertdetail());
        inverse.setDesignation("Inverse de " + source.getId());
        inverse.setPu(source.getPu());
        if (source.getEntree() > 0) {
            // Annulation d'une entrée -> sortie du même lot (sauf CUMP qui ne porte pas de mvtsrc)
            inverse.setEntree(0);
            inverse.setSortie(source.getEntree());
            inverse.setMvtsrc(estCump ? null : source.getId());
        } else {
            // Annulation d'une sortie -> ré-entrée (avec mvtsrc pour restaurer le lot consommé)
            inverse.setEntree(source.getSortie());
            inverse.setSortie(0);
            inverse.setMvtsrc(estCump ? null : normaliser(source.getMvtsrc()));
        }
        inverse.setReste(0);
        return inverse;
    }

    static void validerLigne(MvtStockFille ligne) {
        if (ligne == null || ligne.getId() == null || ligne.getId().trim().isEmpty()) {
            throw new IllegalStateException("Chaque ligne de mouvement doit être enregistrée.");
        }
        if (ligne.getIdproduit() == null || ligne.getIdproduit().trim().isEmpty()) {
            throw new IllegalStateException("Le produit est obligatoire sur chaque ligne de mouvement.");
        }
        BigDecimal entree = valeur(ligne.getEntree());
        BigDecimal sortie = valeur(ligne.getSortie());
        if (entree.signum() < 0 || sortie.signum() < 0
                || (entree.signum() == 0) == (sortie.signum() == 0)) {
            throw new IllegalStateException("Une ligne doit avoir une quantité positive en entrée ou en sortie, pas les deux.");
        }
    }

    private void verrouillerProduit(String idProduit, Connection c) throws SQLException {
        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ID FROM AS_INGREDIENTS WHERE ID = ? FOR UPDATE")) {
            statement.setString(1, idProduit);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    throw new IllegalStateException("Produit introuvable : " + idProduit);
                }
            }
        }
    }

    private BigDecimal lireStockGlobal(String idProduit, Connection c) throws SQLException {
        String sql = "SELECT NVL(SUM(NVL(f.ENTREE, 0) - NVL(f.SORTIE, 0)), 0) "
                + "FROM MVTSTOCKFILLE f JOIN MVTSTOCK m ON m.ID = f.IDMVTSTOCK "
                + "WHERE m.ETAT = 11 AND f.IDPRODUIT = ?";
        try (PreparedStatement statement = c.prepareStatement(sql)) {
            statement.setString(1, idProduit);
            try (ResultSet result = statement.executeQuery()) {
                result.next();
                return valeur(result.getBigDecimal(1));
            }
        }
    }

    private BigDecimal lireStockMagasin(String idProduit, String idMagasin, Connection c)
            throws SQLException {
        String sql = "SELECT "
                + "(SELECT NVL(SUM(NVL(f.ENTREE, 0) - NVL(f.SORTIE, 0)), 0) "
                + "FROM MVTSTOCKFILLE f JOIN MVTSTOCK m ON m.ID = f.IDMVTSTOCK "
                + "WHERE m.ETAT = 11 AND f.IDPRODUIT = ? AND m.IDMAGASIN = ?) AS PHYSIQUE, "
                + "(SELECT NVL(SUM(NVL(sf.SORTIE, 0) - NVL(sf.ENTREE, 0)), 0) "
                + "FROM STOCK_ENGAGE_FILLE sf JOIN STOCK_ENGAGE se ON se.ID = sf.IDMVTSTOCK "
                + "WHERE se.ETAT = 11 AND sf.IDPRODUIT = ? AND se.IDMAGASIN = ?) AS ENGAGE, "
                + "(SELECT NVL(SUM(NVL(sf.SORTIE, 0) - NVL(sf.ENTREE, 0)), 0) "
                + "FROM STOCK_ENGAGE_FILLE sf JOIN STOCK_ENGAGE se ON se.ID = sf.IDMVTSTOCK "
                + "WHERE se.ETAT = 11 AND sf.IDPRODUIT = ? AND se.IDMAGASIN = ? "
                + "AND se.IDVENTE = ?) AS ENGAGE_VENTE FROM DUAL";
        try (PreparedStatement statement = c.prepareStatement(sql)) {
            statement.setString(1, idProduit);
            statement.setString(2, idMagasin);
            statement.setString(3, idProduit);
            statement.setString(4, idMagasin);
            statement.setString(5, idProduit);
            statement.setString(6, idMagasin);
            statement.setString(7, idvente);
            try (ResultSet result = statement.executeQuery()) {
                result.next();
                return valeur(result.getBigDecimal("PHYSIQUE"))
                        .subtract(valeur(result.getBigDecimal("ENGAGE")))
                        .add(valeur(result.getBigDecimal("ENGAGE_VENTE")));
            }
        }
    }

    private List<LotStock> lireLots(String idProduit, String idMagasin, String typeStock,
            Connection c) throws SQLException {
        return lireLots(idProduit, idMagasin, typeStock, null, Integer.MAX_VALUE, c);
    }

    private List<LotStock> lireLots(String idProduit, String idMagasin, String typeStock,
            String recherche, int limite, Connection c) throws SQLException {
        String sens = "LIFO".equals(typeStock) ? "DESC" : "ASC";
        StringBuilder sql = new StringBuilder("SELECT ID, PU, RESTE FROM ("
                + "SELECT f.ID, NVL(f.PU, 0) AS PU, "
                + "NVL(f.RESTE, f.ENTREE) + NVL(s.ENTREE, 0) - NVL(s.SORTIE, 0) AS RESTE "
                + "FROM MVTSTOCKFILLE f "
                + "JOIN MVTSTOCK m ON m.ID = f.IDMVTSTOCK "
                + "LEFT JOIN (SELECT f2.MVTSRC, SUM(NVL(f2.ENTREE, 0)) AS ENTREE, "
                + "SUM(NVL(f2.SORTIE, 0)) AS SORTIE FROM MVTSTOCKFILLE f2 "
                + "JOIN MVTSTOCK m2 ON m2.ID = f2.IDMVTSTOCK "
                + "WHERE m2.ETAT = 11 AND m2.IDMAGASIN = ? AND f2.MVTSRC IS NOT NULL "
                + "GROUP BY f2.MVTSRC) s "
                + "ON s.MVTSRC = f.ID "
                + "WHERE m.ETAT = 11 AND m.IDMAGASIN = ? AND f.IDPRODUIT = ? "
                + "AND f.ENTREE > 0 AND (f.MVTSRC IS NULL OR f.IDTRANSFERTDETAIL IS NOT NULL) "
                + "AND NVL(f.RESTE, f.ENTREE) + NVL(s.ENTREE, 0) - NVL(s.SORTIE, 0) > 0 ");
        if (recherche != null && !recherche.trim().isEmpty()) {
            sql.append("AND (UPPER(f.ID) LIKE ? ESCAPE '\\' "
                    + "OR UPPER(m.DESIGNATION) LIKE ? ESCAPE '\\' "
                    + "OR UPPER(f.DESIGNATION) LIKE ? ESCAPE '\\') ");
        }
        sql.append("ORDER BY m.DATY ").append(sens)
                .append(", m.ID ").append(sens)
                .append(", f.ID ").append(sens).append(") WHERE ROWNUM <= ?");
        List<LotStock> lots = new ArrayList<LotStock>();
        try (PreparedStatement statement = c.prepareStatement(sql.toString())) {
            statement.setString(1, idMagasin);
            statement.setString(2, idMagasin);
            statement.setString(3, idProduit);
            int index = 4;
            if (recherche != null && !recherche.trim().isEmpty()) {
                String terme = "%" + echapperLike(recherche.trim().toUpperCase(Locale.ROOT)) + "%";
                statement.setString(index++, terme);
                statement.setString(index++, terme);
                statement.setString(index++, terme);
            }
            statement.setInt(index, limite);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    BigDecimal reste = valeur(result.getBigDecimal("RESTE"));
                    if (reste.signum() > 0) {
                        lots.add(new LotStock(result.getString("ID"),
                                valeur(result.getBigDecimal("PU")), reste));
                    }
                }
            }
        }
        return lots;
    }

    public static List<LotDisponible> rechercherLotsDisponibles(String idProduit,
            String idMagasin, String recherche, int limite, Connection c) throws Exception {
        if (idProduit == null || idProduit.trim().isEmpty()
                || idMagasin == null || idMagasin.trim().isEmpty()
                || limite < 1 || limite > 100) {
            throw new IllegalArgumentException("Produit, magasin et limite valides obligatoires.");
        }
        MvtStock moteur = new MvtStock();
        List<LotStock> lots = moteur.lireLots(
                idProduit.trim(), idMagasin.trim(), "FIFO", recherche, limite, c);
        List<LotDisponible> resultat = new ArrayList<LotDisponible>();
        for (int i = 0; i < lots.size(); i++) {
            LotStock lot = lots.get(i);
            resultat.add(new LotDisponible(lot.id, lot.reste));
        }
        return resultat;
    }

    private static String echapperLike(String valeur) {
        return valeur.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private void allouerSortie(String utilisateur, Connection c, MvtStockFille ligne,
            BigDecimal quantite, String typeStock, List<LotStock> lots,
            List<MvtStockFille> lignesValidees) throws Exception {
        String sourceDemandee = normaliser(ligne.getMvtsrc());
        List<AllocationStock> allocations = repartirQuantite(lots, quantite, typeStock, sourceDemandee);
        for (int i = 0; i < allocations.size(); i++) {
            AllocationStock allocation = allocations.get(i);
            MvtStockFille ligneAllouee = i == 0 ? ligne : copierLigne(ligne);
            ligneAllouee.setEntree(Double.valueOf(0));
            ligneAllouee.setSortie(Double.valueOf(allocation.quantite.doubleValue()));
            ligneAllouee.setMvtsrc(allocation.idSource);
            ligneAllouee.setPu(Double.valueOf(allocation.pu.doubleValue()));
            ligneAllouee.setReste(Double.valueOf(0));
            if (i == 0) {
                ligneAllouee.updateToTable(c);
            } else {
                ligneAllouee.setId(null);
                ligneAllouee.setIdmvtstock(id);
                ligneAllouee.createObject(utilisateur, c);
            }
            lignesValidees.add(ligneAllouee);
        }
    }

    static List<AllocationStock> repartirQuantite(List<LotStock> lots, BigDecimal quantite,
            String typeStock, String sourceDemandee) {
        if ("LOT".equals(typeStock) && sourceDemandee == null) {
            throw new IllegalStateException("Le lot source est obligatoire.");
        }

        List<LotStock> candidats = new ArrayList<LotStock>();
        if (sourceDemandee != null) {
            for (LotStock lot : lots) {
                if (sourceDemandee.equals(lot.id)) {
                    candidats.add(lot);
                    break;
                }
            }
            if (candidats.isEmpty()) {
                throw new IllegalStateException("Lot source indisponible ou hors magasin : " + sourceDemandee);
            }
        } else {
            candidats.addAll(lots);
        }

        List<AllocationStock> allocations = new ArrayList<AllocationStock>();
        BigDecimal resteADistribuer = quantite;
        for (LotStock lot : candidats) {
            if (resteADistribuer.signum() <= 0) {
                break;
            }
            if (lot.reste.signum() <= 0) {
                continue;
            }
            BigDecimal sortie = lot.reste.min(resteADistribuer);
            allocations.add(new AllocationStock(lot.id, sortie, lot.pu));
            lot.reste = lot.reste.subtract(sortie);
            resteADistribuer = resteADistribuer.subtract(sortie);
        }

        if (resteADistribuer.signum() > 0) {
            throw new IllegalStateException("Stock par lot insuffisant (quantité manquante : "
                    + resteADistribuer + ").");
        }
        return allocations;
    }

    private MvtStockFille copierLigne(MvtStockFille source) throws Exception {
        MvtStockFille copie = new MvtStockFille();
        copie.setIdmvtstock(id);
        copie.setIdproduit(source.getIdproduit());
        copie.setIdventedetail(source.getIdventedetail());
        copie.setIdtransfertdetail(source.getIdtransfertdetail());
        copie.setDesignation(source.getDesignation());
        return copie;
    }

    private boolean existeEngagementActif(Connection c) throws SQLException {
        String sql = "SELECT 1 FROM STOCK_ENGAGE WHERE ETAT = 11 "
                + "AND IDVENTE = ? AND IDMAGASIN = ? AND ROWNUM = 1";
        try (PreparedStatement statement = c.prepareStatement(sql)) {
            statement.setString(1, idvente);
            statement.setString(2, idmagasin);
            try (ResultSet result = statement.executeQuery()) {
                return result.next();
            }
        }
    }

    private void libererEngagements(List<MvtStockFille> lignes, Connection c) throws SQLException {
        if (!aValeur(idvente)) {
            return;
        }
        // Vente migrée sans engagement actif : il n'y a rien à libérer.
        if (!existeEngagementActif(c)) {
            return;
        }

        String select = "SELECT sf.ID, NVL(sf.SORTIE, 0) AS SORTIE "
                + "FROM STOCK_ENGAGE_FILLE sf "
                + "JOIN STOCK_ENGAGE se ON se.ID = sf.IDMVTSTOCK "
                + "WHERE se.ETAT = 11 AND se.IDVENTE = ? AND se.IDMAGASIN = ? "
                + "AND sf.IDVENTEDETAIL = ? AND sf.IDPRODUIT = ? AND NVL(sf.SORTIE, 0) > 0 "
                + "ORDER BY sf.ID FOR UPDATE OF sf.SORTIE";
        String update = "UPDATE STOCK_ENGAGE_FILLE SET SORTIE = ? WHERE ID = ?";

        for (MvtStockFille ligne : lignes) {
            if (valeur(ligne.getSortie()).signum() <= 0) {
                continue;
            }
            if (!aValeur(ligne.getIdventedetail())) {
                throw new IllegalStateException(
                        "La ligne de sortie doit référencer le détail de vente pour libérer l'engagement.");
            }

            BigDecimal aLiberer = valeur(ligne.getSortie());
            List<String> idsEngagements = new ArrayList<String>();
            List<BigDecimal> quantitesEngagees = new ArrayList<BigDecimal>();
            try (PreparedStatement statement = c.prepareStatement(select)) {
                statement.setString(1, idvente);
                statement.setString(2, idmagasin);
                statement.setString(3, ligne.getIdventedetail());
                statement.setString(4, ligne.getIdproduit());
                try (ResultSet result = statement.executeQuery()) {
                    while (result.next() && aLiberer.signum() > 0) {
                        BigDecimal engage = valeur(result.getBigDecimal("SORTIE"));
                        BigDecimal libere = engage.min(aLiberer);
                        idsEngagements.add(result.getString("ID"));
                        quantitesEngagees.add(engage.subtract(libere));
                        aLiberer = aLiberer.subtract(libere);
                    }
                }
            }
            if (aLiberer.signum() > 0) {
                throw new IllegalStateException("La livraison dépasse la quantité engagée pour le détail "
                        + ligne.getIdventedetail() + ".");
            }
            for (int i = 0; i < idsEngagements.size(); i++) {
                try (PreparedStatement updateStatement = c.prepareStatement(update)) {
                    updateStatement.setBigDecimal(1, quantitesEngagees.get(i));
                    updateStatement.setString(2, idsEngagements.get(i));
                    updateStatement.executeUpdate();
                }
            }
        }
    }

    /**
     * Restaure l'engagement libéré par une sortie validée lors de l'annulation
     * de celle-ci, sans dépasser la quantité du détail de vente.
     */
    private void restaurerEngagements(MvtStockFille[] lignes, String idVente,
            String idMagasin, Connection c) throws SQLException {
        if (!aValeur(idVente) || !aValeur(idMagasin) || lignes == null) {
            return;
        }
        boolean engagementActif;
        try (PreparedStatement statement = c.prepareStatement(
                "SELECT 1 FROM STOCK_ENGAGE WHERE ETAT = 11 "
                        + "AND IDVENTE = ? AND IDMAGASIN = ? AND ROWNUM = 1")) {
            statement.setString(1, idVente);
            statement.setString(2, idMagasin);
            try (ResultSet result = statement.executeQuery()) {
                engagementActif = result.next();
            }
        }
        if (!engagementActif) {
            return;
        }

        String selectDetail = "SELECT NVL(QTE, 0) AS QTE FROM VENTE_DETAILS "
                + "WHERE ID = ? AND IDVENTE = ?";
        String selectEngageTotal = "SELECT NVL(SUM(NVL(sf.SORTIE, 0)), 0) AS SORTIE "
                + "FROM STOCK_ENGAGE_FILLE sf "
                + "JOIN STOCK_ENGAGE se ON se.ID = sf.IDMVTSTOCK "
                + "WHERE se.ETAT = 11 AND se.IDVENTE = ? AND se.IDMAGASIN = ? "
                + "AND sf.IDVENTEDETAIL = ? AND sf.IDPRODUIT = ?";
        String selectLignes = "SELECT sf.ID, NVL(sf.SORTIE, 0) AS SORTIE "
                + "FROM STOCK_ENGAGE_FILLE sf "
                + "JOIN STOCK_ENGAGE se ON se.ID = sf.IDMVTSTOCK "
                + "WHERE se.ETAT = 11 AND se.IDVENTE = ? AND se.IDMAGASIN = ? "
                + "AND sf.IDVENTEDETAIL = ? AND sf.IDPRODUIT = ? "
                + "ORDER BY sf.ID FOR UPDATE OF sf.SORTIE";
        String update = "UPDATE STOCK_ENGAGE_FILLE SET SORTIE = ? WHERE ID = ?";

        for (MvtStockFille ligne : lignes) {
            BigDecimal quantiteSortie = valeur(ligne.getSortie());
            if (quantiteSortie.signum() <= 0 || !aValeur(ligne.getIdventedetail())) {
                continue;
            }

            BigDecimal quantiteDetail;
            try (PreparedStatement statement = c.prepareStatement(selectDetail)) {
                statement.setString(1, ligne.getIdventedetail());
                statement.setString(2, idVente);
                try (ResultSet result = statement.executeQuery()) {
                    if (!result.next()) {
                        continue;
                    }
                    quantiteDetail = valeur(result.getBigDecimal("QTE"));
                }
            }

            BigDecimal dejaEngage;
            try (PreparedStatement statement = c.prepareStatement(selectEngageTotal)) {
                statement.setString(1, idVente);
                statement.setString(2, idMagasin);
                statement.setString(3, ligne.getIdventedetail());
                statement.setString(4, ligne.getIdproduit());
                try (ResultSet result = statement.executeQuery()) {
                    result.next();
                    dejaEngage = valeur(result.getBigDecimal("SORTIE"));
                }
            }

            BigDecimal aRestaurer = quantiteDetail.subtract(dejaEngage);
            if (aRestaurer.signum() <= 0) {
                continue;
            }
            if (aRestaurer.compareTo(quantiteSortie) > 0) {
                aRestaurer = quantiteSortie;
            }

            List<String> idsLignes = new ArrayList<String>();
            List<BigDecimal> nouvellesSorties = new ArrayList<BigDecimal>();
            try (PreparedStatement statement = c.prepareStatement(selectLignes)) {
                statement.setString(1, idVente);
                statement.setString(2, idMagasin);
                statement.setString(3, ligne.getIdventedetail());
                statement.setString(4, ligne.getIdproduit());
                try (ResultSet result = statement.executeQuery()) {
                    while (result.next() && aRestaurer.signum() > 0) {
                        BigDecimal sortieLigne = valeur(result.getBigDecimal("SORTIE"));
                        BigDecimal capacite = quantiteDetail.subtract(sortieLigne);
                        if (capacite.signum() <= 0) {
                            continue;
                        }
                        BigDecimal ajout = capacite.min(aRestaurer);
                        idsLignes.add(result.getString("ID"));
                        nouvellesSorties.add(sortieLigne.add(ajout));
                        aRestaurer = aRestaurer.subtract(ajout);
                    }
                }
            }
            for (int i = 0; i < idsLignes.size(); i++) {
                try (PreparedStatement updateStatement = c.prepareStatement(update)) {
                    updateStatement.setBigDecimal(1, nouvellesSorties.get(i));
                    updateStatement.setString(2, idsLignes.get(i));
                    updateStatement.executeUpdate();
                }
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

    private static boolean aValeur(String valeur) {
        return normaliser(valeur) != null;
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

    public String getIdcategoriestock() {
        return idcategoriestock;
    }

    public void setIdcategoriestock(String idcategoriestock) {
        this.idcategoriestock = idcategoriestock;
    }

    public String getHeure() {
        return heure;
    }

    public void setHeure(String heure) {
        this.heure = heure;
    }
}
