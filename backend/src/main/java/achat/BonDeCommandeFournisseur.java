package achat;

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
import java.util.ArrayList;
import java.util.List;

@ApjRessource(
        nom = "bons-commande-fournisseur",
        lecture = BonDeCommandeFournisseurCpl.class,
        champsLectureSupplementaires = {"etat"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class BonDeCommandeFournisseur extends ClassMere {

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
    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 50, lookup = "fournisseurs", filtre = TypeFiltre.SELECT)
    private String fournisseur;
    @ApjChamp(ecriture = true, longueurMax = 500, filtre = TypeFiltre.TEXTE)
    private String reference;
    private String iddevise;
    @ApjChamp(ecriture = true, longueurMax = 50, lookup = "magasins", filtre = TypeFiltre.SELECT)
    private String idmagasin;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datelimite;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String service;
    @ApjChamp(ecriture = true, longueurMax = 50)
    private String iddmdachat;
    @ApjChamp(ecriture = true, longueurMax = 200)
    private String refproforma;
    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private double remise;

    public BonDeCommandeFournisseur() throws Exception {
        setNomTable("AS_BONDECOMMANDE");
        setLiaisonFille("idbc");
        setNomClasseFille("achat.BonDeCommandeFournisseurFille");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        preparePk("BC", "GETSEQ_AS_BONDECOMMANDE");
        setId(makePK(c));
    }

    /** Une commande fournisseur validée doit être cohérente avec sa demande et ses lignes. */
    @Override
    public Object validerObject(String utilisateur, Connection c) throws Exception {
        if (c == null) throw new IllegalArgumentException("La connexion est obligatoire pour valider un bon de commande fournisseur.");
        if (daty == null || normaliser(fournisseur) == null || normaliser(idmagasin) == null) {
            throw new IllegalStateException("La date, le fournisseur et le magasin sont obligatoires.");
        }
        String idFournisseur = normaliser(fournisseur);
        if (new Fournisseur().getById(idFournisseur, null, c) == null) {
            throw new IllegalStateException("Fournisseur introuvable : " + idFournisseur);
        }
        String idMagasin = normaliser(idmagasin);
        if (new Magasin().getById(idMagasin, null, c) == null) {
            throw new IllegalStateException("Magasin introuvable : " + idMagasin);
        }
        if (normaliser(iddmdachat) != null) {
            DemandeAchat demande = (DemandeAchat) new DemandeAchat().getById(normaliser(iddmdachat), null, c);
            if (demande == null || demande.getEtat() != 11) {
                throw new IllegalStateException("La demande d'achat liée doit exister et être validée.");
            }
            if (normaliser(demande.getFournisseur()) != null
                    && !idFournisseur.equals(normaliser(demande.getFournisseur()))) {
                throw new IllegalStateException("Le fournisseur ne correspond pas à la demande d'achat.");
            }
            if (normaliser(demande.getIdmagasin()) != null
                    && !idMagasin.equals(normaliser(demande.getIdmagasin()))) {
                throw new IllegalStateException("Le magasin ne correspond pas à la demande d'achat.");
            }
        }
        List<BonDeCommandeFournisseurFille> details = lignes(c);
        if (details.isEmpty()) throw new IllegalStateException("Le bon de commande doit contenir au moins une ligne.");
        for (BonDeCommandeFournisseurFille detail : details) {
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
        return super.validerObject(utilisateur, c);
    }

    private List<BonDeCommandeFournisseurFille> lignes(Connection c) throws Exception {
        BonDeCommandeFournisseurFille[] details = (BonDeCommandeFournisseurFille[])
                getFille("AS_BONDECOMMANDE_FILLE", c, "");
        List<BonDeCommandeFournisseurFille> resultat = new ArrayList<BonDeCommandeFournisseurFille>();
        if (details != null) for (BonDeCommandeFournisseurFille detail : details) resultat.add(detail);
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
        return new String[]{"id", "fournisseur", "reference"};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{id, fournisseur, reference};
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

    public String getFournisseur() {
        return fournisseur;
    }

    public void setFournisseur(String fournisseur) {
        this.fournisseur = fournisseur;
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

    public Date getDatelimite() {
        return datelimite;
    }

    public void setDatelimite(Date datelimite) {
        this.datelimite = datelimite;
    }

    public String getService() {
        return service;
    }

    public void setService(String service) {
        this.service = service;
    }

    public String getIddmdachat() {
        return iddmdachat;
    }

    public void setIddmdachat(String iddmdachat) {
        this.iddmdachat = iddmdachat;
    }

    public String getRefproforma() {
        return refproforma;
    }

    public void setRefproforma(String refproforma) {
        this.refproforma = refproforma;
    }

    public double getRemise() {
        return remise;
    }

    public void setRemise(double remise) {
        this.remise = remise;
    }
}
