package stock;

import bean.ClassMere;
import bean.CGenUtil;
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
import java.util.ArrayList;
import java.util.List;

@ApjRessource(
        nom = "transferts-stock",
        lecture = TransfertStockCpl.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class TransfertStock extends ClassMere {

    private static final String TYPE_MOUVEMENT_ENTREE = "TPMVST000001";
    private static final String TYPE_MOUVEMENT_SORTIE = "TPMVST000022";

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, longueurMax = 300, filtre = TypeFiltre.TEXTE)
    private String designation;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasindepart;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasinarrive;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String idof;
    @ApjChamp
    private int isvente;
    private String iddemandetransfert;

    public TransfertStock() throws Exception {
        setNomTable("TRANSFERTSTOCK");
        setLiaisonFille("idtransfertstock");
        setNomClasseFille("stock.TransfertStockDetails");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("TS", "GETSEQ_TRANSFERTSTOCK");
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
        return new String[]{"id", "designation", "idmagasindepart", "idmagasinarrive"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, designation, idmagasindepart, idmagasinarrive};
    }

    @Override
    public String getLiaisonFille() {
        return "idtransfertstock";
    }

    @Override
    public String getNomClasseFille() {
        return "stock.TransfertStockDetails";
    }

    @Override
    public Object validerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour valider un transfert.");
        }

        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) {
            c.setAutoCommit(false);
        } else {
            savepoint = c.setSavepoint();
        }

        try {
            creerMouvements(utilisateur, c);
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

    /** Annule les deux mouvements générés par le transfert via les modèles APJ. */
    @Override
    public Object annulerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) {
            throw new IllegalArgumentException("La connexion est obligatoire pour annuler un transfert.");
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
            filtre.setIdtransfert(id);
            filtre.setEtat(11);
            filtre.addAttributRecherchePrecis("idtransfert");
            filtre.addAttributRecherchePrecis("etat");
            MvtStock[] mouvements = (MvtStock[]) CGenUtil.rechercher(filtre, null, null, c, "");
            if (mouvements != null) {
                // L'entrée est annulée avant la sortie pour conserver la disponibilité des lots.
                for (MvtStock mouvement : mouvements) {
                    if (TYPE_MOUVEMENT_ENTREE.equals(mouvement.getIdtypemvstock())) {
                        mouvement.annulerObject(utilisateur, c);
                    }
                }
                for (MvtStock mouvement : mouvements) {
                    if (!TYPE_MOUVEMENT_ENTREE.equals(mouvement.getIdtypemvstock())) {
                        mouvement.annulerObject(utilisateur, c);
                    }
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

    private void creerMouvements(String utilisateur, Connection c) throws Exception {
        if (normaliser(id) == null) {
            throw new IllegalStateException("Le transfert doit être enregistré avant sa validation.");
        }

        try (PreparedStatement statement = c.prepareStatement(
                "SELECT ETAT, IDMAGASINDEPART, IDMAGASINARRIVE FROM TRANSFERTSTOCK "
                        + "WHERE ID = ? FOR UPDATE")) {
            statement.setString(1, id);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    throw new IllegalStateException("Transfert introuvable : " + id);
                }
                int etatActuel = result.getInt("ETAT");
                if (etatActuel == 11) {
                    throw new IllegalStateException("Le transfert est déjà validé : " + id);
                }
                if (etatActuel <= 0) {
                    throw new IllegalStateException("Un transfert annulé ne peut pas être validé : " + id);
                }
                idmagasindepart = result.getString("IDMAGASINDEPART");
                idmagasinarrive = result.getString("IDMAGASINARRIVE");
            }
        }
        controler(c);
        if (isvente == 1) {
            throw new IllegalStateException(
                    "Les transferts avec conversion de vente ne sont pas encore pris en charge.");
        }

        TransfertStockDetails[] details =
                (TransfertStockDetails[]) getFille("TRANSFERTSTOCKDETAILS", c, "");
        if (details == null || details.length == 0) {
            throw new IllegalStateException("Le transfert doit contenir au moins une ligne.");
        }

        List<MvtStockFille> lignesSortie = new ArrayList<MvtStockFille>();
        for (TransfertStockDetails detail : details) {
            String idProduit = normaliser(detail.getIdproduit());
            if (normaliser(detail.getId()) == null || idProduit == null
                    || Double.isNaN(detail.getQuantite())
                    || Double.isInfinite(detail.getQuantite()) || detail.getQuantite() <= 0) {
                throw new IllegalStateException("Chaque ligne du transfert doit avoir un produit et une quantité positive.");
            }
            MvtStockFille ligne = new MvtStockFille();
            ligne.setIdproduit(idProduit);
            ligne.setIdtransfertdetail(detail.getId());
            ligne.setDesignation(detail.getRemarque());
            ligne.setEntree(Double.valueOf(0));
            ligne.setSortie(detail.getQuantite());
            ligne.setPu(detail.getPu());
            ligne.setMvtsrc(normaliser(detail.getIdsource()));
            ligne.setReste(Double.valueOf(0));
            lignesSortie.add(ligne);
        }

        MvtStock mouvementSortie = creerMouvement(utilisateur, c, idmagasindepart,
                TYPE_MOUVEMENT_SORTIE, "sortie", lignesSortie);
        mouvementSortie.validerObject(utilisateur, c);

        MvtStockFille[] sortiesValidees =
                (MvtStockFille[]) mouvementSortie.getFille("MVTSTOCKFILLE", c, "");
        if (sortiesValidees == null || sortiesValidees.length == 0) {
            throw new IllegalStateException("Le mouvement de sortie du transfert ne contient aucune ligne.");
        }

        List<MvtStockFille> lignesEntree = new ArrayList<MvtStockFille>();
        for (MvtStockFille sortie : sortiesValidees) {
            MvtStockFille entree = new MvtStockFille();
            entree.setIdproduit(sortie.getIdproduit());
            entree.setIdtransfertdetail(sortie.getIdtransfertdetail());
            entree.setDesignation(sortie.getDesignation());
            entree.setEntree(sortie.getSortie());
            entree.setSortie(Double.valueOf(0));
            entree.setPu(sortie.getPu());
            entree.setMvtsrc(sortie.getMvtsrc());
            entree.setReste(Double.valueOf(0));
            lignesEntree.add(entree);
        }

        MvtStock mouvementEntree = creerMouvement(utilisateur, c, idmagasinarrive,
                TYPE_MOUVEMENT_ENTREE, "entrée", lignesEntree);
        mouvementEntree.validerObject(utilisateur, c);
    }

    private MvtStock creerMouvement(String utilisateur, Connection c, String idMagasin,
            String idTypeMouvement, String sens, List<MvtStockFille> lignes) throws Exception {
        MvtStock mouvement = new MvtStock();
        mouvement.setDaty(daty);
        mouvement.setIdtransfert(id);
        mouvement.setIdmagasin(idMagasin);
        mouvement.setIdtypemvstock(idTypeMouvement);
        mouvement.setDesignation("Transfert " + designation + " (" + sens + ")");
        mouvement.setFille(lignes.toArray(new MvtStockFille[lignes.size()]));
        mouvement.createObject(utilisateur, c);
        return mouvement;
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

    public String getIdmagasindepart() {
        return idmagasindepart;
    }

    public void setIdmagasindepart(String idmagasindepart) {
        this.idmagasindepart = idmagasindepart;
    }

    public String getIdmagasinarrive() {
        return idmagasinarrive;
    }

    public void setIdmagasinarrive(String idmagasinarrive) {
        this.idmagasinarrive = idmagasinarrive;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getIdof() {
        return idof;
    }

    public void setIdof(String idof) {
        this.idof = idof;
    }

    public int getIsvente() {
        return isvente;
    }

    public void setIsvente(int isvente) {
        this.isvente = isvente;
    }

    public String getIddemandetransfert() {
        return iddemandetransfert;
    }

    public void setIddemandetransfert(String iddemandetransfert) {
        this.iddemandetransfert = iddemandetransfert;
    }
}
