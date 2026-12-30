package achat;

import bean.ClassMere;
import bean.CGenUtil;
import referentiel.HistoriquePrixIng;
import referentiel.Produit;
import api.annotation.ApjAction;
import api.annotation.ApjActions;
import api.annotation.ApjChamp;
import api.annotation.ApjRessource;
import api.registre.TypeAction;
import api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;
import java.sql.SQLException;
import java.sql.Savepoint;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@ApjRessource(
        nom = "factures-fournisseur",
        lecture = FactureFournisseurCpl.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class FactureFournisseur extends ClassMere {

    @ApjChamp(tri = true)
    private String id;
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "fournisseurs", filtre = TypeFiltre.SELECT)
    private String idfournisseur;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "modes-paiement", filtre = TypeFiltre.SELECT)
    private String idmodepaiement;
    @ApjChamp(ecriture = true, obligatoire = true, tri = true, filtre = TypeFiltre.DATE)
    private Date daty;
    @ApjChamp(ecriture = true, longueurMax = 400, filtre = TypeFiltre.TEXTE)
    private String designation;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date dateecheancepaiement;
    @ApjChamp(ecriture = true, longueurMax = 255, filtre = TypeFiltre.TEXTE)
    private String reference;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "bons-commande-fournisseur")
    private String idbc;
    private String devise;
    private double taux;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    private String iddevise;
    private int estprevu;
    private Date datyprevu;
    @ApjChamp(ecriture = true, longueurMax = 255, filtre = TypeFiltre.TEXTE)
    private String numero;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "types-achat", filtre = TypeFiltre.SELECT)
    private String typeachat;
    private String idtypefacture;
    private String idobjet;
    private String idref;
    private String iddmdachat;
    private String idfactureprincipale;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String service;
    private String typefacturefournisseur;
    private double echeancefacture;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;

    public FactureFournisseur() throws Exception {
        setNomTable("FACTUREFOURNISSEUR");
        setLiaisonFille("idfacturefournisseur");
        setNomClasseFille("achat.FactureFournisseurFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("FF", "GETSEQ_FACTUREFOURNISSEUR");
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
        return new String[]{"id", "idfournisseur", "reference", "numero"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, idfournisseur, reference, numero};
    }

    @Override
    public String getLiaisonFille() {
        return "idfacturefournisseur";
    }

    @Override
    public String getNomClasseFille() {
        return "achat.FactureFournisseurFille";
    }

    /** Validation facture: contrôle le rattachement, met à jour le prix d'achat et son historique.
     * L'entrée de stock reste portée exclusivement par la validation du bon de livraison fournisseur.
     */
    @Override
    public Object validerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) throw new IllegalArgumentException("La connexion est obligatoire pour valider une facture fournisseur.");
        boolean gererTransaction = c.getAutoCommit();
        Savepoint savepoint = null;
        if (gererTransaction) c.setAutoCommit(false); else savepoint = c.setSavepoint();
        try {
            verifierAvantValidation(c);
            if (numero == null || numero.trim().isEmpty()) numero = prochainNumero(c);
            Object resultat = super.validerObject(utilisateur, c);
            for (FactureFournisseurFille ligne : lignes(c)) {
                Produit produit = (Produit) new Produit().getById(ligne.getIdproduit(), null, c);
                produit.setMode("modif");
                produit.setPu(Double.valueOf(ligne.getPu()));
                produit.updateToTableWithHisto(utilisateur, c);

                HistoriquePrixIng historique = new HistoriquePrixIng();
                historique.setIdingredients(ligne.getIdproduit());
                historique.setDaty(daty);
                historique.setPu(Double.valueOf(ligne.getPu()));
                historique.setRemarque("Facture fournisseur " + numero);
                historique.createObject(utilisateur, c);
            }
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

    private void verifierAvantValidation(Connection c) throws Exception {
        if (daty == null || normaliser(idfournisseur) == null) {
            throw new IllegalStateException("La date et le fournisseur sont obligatoires.");
        }
        if (normaliser(idbc) != null) {
            BonDeCommandeFournisseur commande = (BonDeCommandeFournisseur)
                    new BonDeCommandeFournisseur().getById(idbc, null, c);
            if (commande == null || !idfournisseur.equals(commande.getFournisseur())) {
                throw new IllegalStateException("Le bon de commande fournisseur ne correspond pas à la facture.");
            }
            if (commande.getEtat() != 11) {
                throw new IllegalStateException("Le bon de commande doit être validé avant la facture.");
            }
        }
        List<FactureFournisseurFille> lignes = lignes(c);
        if (lignes.isEmpty()) throw new IllegalStateException("La facture doit contenir au moins une ligne.");
        Map<String, Double> quantitesFacture = new HashMap<String, Double>();
        for (FactureFournisseurFille ligne : lignes) {
            if (normaliser(ligne.getIdproduit()) == null || ligne.getQte() <= 0
                    || Double.isNaN(ligne.getPu()) || Double.isInfinite(ligne.getPu()) || ligne.getPu() < 0) {
                throw new IllegalStateException("Chaque ligne de facture doit avoir un produit, une quantité positive et un prix valide.");
            }
            if (new Produit().getById(ligne.getIdproduit(), null, c) == null) {
                throw new IllegalStateException("Produit introuvable : " + ligne.getIdproduit());
            }
            if (normaliser(idbc) != null) {
                if (normaliser(ligne.getIdbcdetail()) == null) {
                    throw new IllegalStateException("Chaque ligne de facture liée à une commande doit référencer sa ligne.");
                }
                BonDeCommandeFournisseurReceptionCpl commande = (BonDeCommandeFournisseurReceptionCpl)
                        new BonDeCommandeFournisseurReceptionCpl().getById(ligne.getIdbcdetail(), null, c);
                if (commande == null || !idbc.equals(commande.getIdbc())
                        || !ligne.getIdproduit().equals(commande.getProduit())) {
                    throw new IllegalStateException("La ligne de commande ne correspond pas à la ligne de facture.");
                }
                double dejaFacture = commande.getQtefacturer();
                double dejaDansFacture = quantitesFacture.containsKey(ligne.getIdbcdetail())
                        ? quantitesFacture.get(ligne.getIdbcdetail()).doubleValue() : 0;
                double dejaLivre = commande.getQtelivrer();
                if (dejaFacture + dejaDansFacture + ligne.getQte() > dejaLivre) {
                    throw new IllegalStateException("La quantité facturée dépasse la quantité livrée pour la ligne "
                            + ligne.getIdbcdetail() + ".");
                }
                quantitesFacture.put(ligne.getIdbcdetail(), Double.valueOf(dejaDansFacture + ligne.getQte()));
            }
        }
    }

    private String prochainNumero(Connection c) throws Exception {
        if (normaliser(typeachat) == null) {
            throw new IllegalStateException("Le type d'achat est obligatoire pour générer le numéro de facture.");
        }
        Fournisseur fournisseur = (Fournisseur) new Fournisseur().getById(idfournisseur, null, c);
        if (fournisseur == null || normaliser(fournisseur.getNom()) == null) {
            throw new IllegalStateException("Le fournisseur est introuvable ou sans nom.");
        }
        String prefixe = typeachat + "-" + fournisseur.getNom().trim().substring(0, 1).toUpperCase();
        String prefixeSql = prefixe.replace("'", "''");
        NumeroFactureFournisseur critere = new NumeroFactureFournisseur();
        NumeroFactureFournisseur[] numeros = (NumeroFactureFournisseur[]) CGenUtil.rechercher(
                critere, null, null, c, " AND PREFIXE='" + prefixeSql
                        + "' AND DATE_FACTURE=DATE '" + daty.toString() + "'");
        String prochain = "01";
        if (numeros != null) {
            for (NumeroFactureFournisseur candidate : numeros) {
                if (candidate.getDateFacture() != null
                        && daty.equals(candidate.getDateFacture())) {
                    prochain = candidate.getNextnum();
                    break;
                }
            }
        }
        return prefixe + "-" + new java.text.SimpleDateFormat("yyyyMMdd").format(daty)
                + "-" + prochain;
    }

    @SuppressWarnings("unchecked")
    private List<FactureFournisseurFille> lignes(Connection c) throws Exception {
        FactureFournisseurFille[] details = (FactureFournisseurFille[])
                getFille("FACTUREFOURNISSEURFILLE", c, "");
        List<FactureFournisseurFille> resultat = new ArrayList<FactureFournisseurFille>();
        if (details != null) {
            for (FactureFournisseurFille detail : details) resultat.add(detail);
        }
        return resultat;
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

    public String getIdfournisseur() {
        return idfournisseur;
    }

    public void setIdfournisseur(String idfournisseur) {
        this.idfournisseur = idfournisseur;
    }

    public String getIdmodepaiement() {
        return idmodepaiement;
    }

    public void setIdmodepaiement(String idmodepaiement) {
        this.idmodepaiement = idmodepaiement;
    }

    public Date getDaty() {
        return daty;
    }

    public void setDaty(Date daty) {
        this.daty = daty;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public Date getDateecheancepaiement() {
        return dateecheancepaiement;
    }

    public void setDateecheancepaiement(Date dateecheancepaiement) {
        this.dateecheancepaiement = dateecheancepaiement;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public String getIdbc() {
        return idbc;
    }

    public void setIdbc(String idbc) {
        this.idbc = idbc;
    }

    public String getDevise() {
        return devise;
    }

    public void setDevise(String devise) {
        this.devise = devise;
    }

    public double getTaux() {
        return taux;
    }

    public void setTaux(double taux) {
        this.taux = taux;
    }

    public String getIdmagasin() {
        return idmagasin;
    }

    public void setIdmagasin(String idmagasin) {
        this.idmagasin = idmagasin;
    }

    public String getIddevise() {
        return iddevise;
    }

    public void setIddevise(String iddevise) {
        this.iddevise = iddevise;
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

    public String getNumero() {
        return numero;
    }

    public void setNumero(String numero) {
        this.numero = numero;
    }

    public String getTypeachat() {
        return typeachat;
    }

    public void setTypeachat(String typeachat) {
        this.typeachat = typeachat;
    }

    public String getIdtypefacture() {
        return idtypefacture;
    }

    public void setIdtypefacture(String idtypefacture) {
        this.idtypefacture = idtypefacture;
    }

    public String getIdobjet() {
        return idobjet;
    }

    public void setIdobjet(String idobjet) {
        this.idobjet = idobjet;
    }

    public String getIdref() {
        return idref;
    }

    public void setIdref(String idref) {
        this.idref = idref;
    }

    public String getIddmdachat() {
        return iddmdachat;
    }

    public void setIddmdachat(String iddmdachat) {
        this.iddmdachat = iddmdachat;
    }

    public String getIdfactureprincipale() {
        return idfactureprincipale;
    }

    public void setIdfactureprincipale(String idfactureprincipale) {
        this.idfactureprincipale = idfactureprincipale;
    }

    public String getService() {
        return service;
    }

    public void setService(String service) {
        this.service = service;
    }

    public String getTypefacturefournisseur() {
        return typefacturefournisseur;
    }

    public void setTypefacturefournisseur(String typefacturefournisseur) {
        this.typefacturefournisseur = typefacturefournisseur;
    }

    public double getEcheancefacture() {
        return echeancefacture;
    }

    public void setEcheancefacture(double echeancefacture) {
        this.echeancefacture = echeancefacture;
    }

    public double getRemise() {
        return remise;
    }

    public void setRemise(double remise) {
        this.remise = remise;
    }
}
