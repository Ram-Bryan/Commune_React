package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjRessource;
import commune.api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "personnes", lecture = PersonneLib.class)
public class Personne extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 255,
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String nom;

    @ApjChamp(
            ecriture = true,
            longueurMax = 255,
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String prenom;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 50,
            filtre = TypeFiltre.SELECT,
            lookup = "sexes")
    private String idsexe;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            tri = true,
            filtre = TypeFiltre.DATE)
    private Date datenaissance;

    @ApjChamp(ecriture = true, longueurMax = 255, filtre = TypeFiltre.TEXTE)
    private String lieunaissance;

    @ApjChamp(ecriture = true, longueurMax = 50, filtre = TypeFiltre.SELECT,
            lookup = "personnes")
    private String idpere;

    @ApjChamp(ecriture = true, longueurMax = 50, filtre = TypeFiltre.SELECT,
            lookup = "personnes")
    private String idmere;

    @ApjChamp(filtre = TypeFiltre.DATE)
    private Date datedeces;

    public Personne() throws Exception {
        this.setNomTable("personne");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("PER", "getseq_personne");
        this.setId(makePK(c));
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
        return new String[]{};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getPrenom() {
        return prenom;
    }

    public void setPrenom(String prenom) {
        this.prenom = blankToNull(prenom);
    }

    public String getIdsexe() {
        return idsexe;
    }

    public void setIdsexe(String idsexe) {
        this.idsexe = idsexe;
    }

    public Date getDatenaissance() {
        return datenaissance;
    }

    public void setDatenaissance(Date datenaissance) {
        this.datenaissance = datenaissance;
    }

    public String getLieunaissance() {
        return lieunaissance;
    }

    public void setLieunaissance(String lieunaissance) {
        this.lieunaissance = blankToNull(lieunaissance);
    }

    public String getIdpere() {
        return idpere;
    }

    public void setIdpere(String idpere) {
        this.idpere = blankToNull(idpere);
    }

    public String getIdmere() {
        return idmere;
    }

    public void setIdmere(String idmere) {
        this.idmere = blankToNull(idmere);
    }

    public Date getDatedeces() {
        return datedeces;
    }

    public void setDatedeces(Date datedeces) {
        this.datedeces = datedeces;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (nom == null || nom.trim().isEmpty()) {
            throw new ValidationException("Le nom est obligatoire.", "nom");
        }
        if (idsexe == null || idsexe.trim().isEmpty()) {
            throw new ValidationException("Le sexe est obligatoire.", "idsexe");
        }
        if (datenaissance == null) {
            throw new ValidationException(
                    "La date de naissance est obligatoire.", "datenaissance");
        }
        if (datedeces != null && datedeces.before(datenaissance)) {
            throw new ValidationException(
                    "La date de décès ne peut pas précéder la date de naissance.", "datedeces");
        }
        Sexe sexe = new Sexe();
        sexe.addAttributRecherchePrecis("id");
        sexe.setId(idsexe);
        Sexe[] sexes = (Sexe[]) CGenUtil.rechercher(sexe, null, null, c, "");
        if (sexes == null || sexes.length == 0) {
            throw new ValidationException(
                    "Le sexe sélectionné n'existe pas.", "idsexe");
        }
        if (idpere != null && idpere.equals(idmere)) {
            throw new ValidationException(
                    "Le père et la mère doivent être différents.", "idmere");
        }
        verifierParent(idpere, false, "idpere", c);
        verifierParent(idmere, true, "idmere", c);
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        Personne avant = rechercher(id, c);
        if (avant != null && !memeDate(avant.getDatedeces(), datedeces)) {
            throw new ValidationException(
                    "La date de décès ne peut être modifiée que par un acte de décès.",
                    "datedeces");
        }
        controler(c);
        return super.updateObject(refUser, c);
    }

    /** Utilisée par Acte pendant le visa, sur la même connexion APJ. */
    public int enregistrerDecesParActe(String refUser, Connection c) throws Exception {
        return super.updateObject(refUser, c);
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        ActePersonne acte = new ActePersonne();
        acte.addAttributRecherchePrecis("idpersonne");
        acte.setIdpersonne(id);
        if (existe(acte, c)) {
            throw new ValidationException(
                    "Cette personne est référencée par un acte et ne peut pas être supprimée.", "id");
        }

        Acte demandeur = new Acte();
        demandeur.addAttributRecherchePrecis("iddemandeur");
        demandeur.setIddemandeur(id);
        if (existe(demandeur, c)) {
            throw new ValidationException(
                    "Cette personne est demandeur d'un acte et ne peut pas être supprimée.", "id");
        }

        Residence residence = new Residence();
        residence.addAttributRecherchePrecis("idpersonne");
        residence.setIdpersonne(id);
        if (existe(residence, c)) {
            throw new ValidationException(
                    "Cette personne a un historique de résidence et ne peut pas être supprimée.", "id");
        }

        Mariage mariage = new Mariage();
        String filtreMariage = " AND (idconjoint1='" + echapper(id)
                + "' OR idconjoint2='" + echapper(id) + "')";
        if (existe(mariage, c, filtreMariage)) {
            throw new ValidationException(
                    "Cette personne est référencée dans un mariage et ne peut pas être supprimée.", "id");
        }

        Personne enfant = new Personne();
        String filtreEnfant = " AND (idpere='" + echapper(id)
                + "' OR idmere='" + echapper(id) + "')";
        if (existe(enfant, c, filtreEnfant)) {
            throw new ValidationException(
                    "Cette personne est parent d'une autre personne et ne peut pas être supprimée.", "id");
        }
    }

    private void verifierParent(String idParent, boolean mere, String champ, Connection c)
            throws Exception {
        if (idParent == null || idParent.trim().isEmpty()) return;
        if (idParent.equals(id)) {
            throw new ValidationException(
                    "Une personne ne peut pas être son propre parent.", champ);
        }
        Personne parent = rechercher(idParent, c);
        if (parent == null) {
            throw new ValidationException(
                    "Le parent sélectionné n'existe pas.", champ);
        }
        if (datenaissance == null || parent.getDatenaissance() == null
                || !parent.getDatenaissance().before(datenaissance)) {
            throw new ValidationException(
                    "Le parent doit être né avant l'enfant.", champ);
        }
        if (mere && parent.getDatedeces() != null
                && !parent.getDatedeces().after(datenaissance)) {
            throw new ValidationException(
                    "La mère doit être vivante à la date de naissance.", champ);
        }
    }

    private static Personne rechercher(String id, Connection c) throws Exception {
        if (id == null) return null;
        Personne filtre = new Personne();
        filtre.addAttributRecherchePrecis("id");
        filtre.setId(id);
        Personne[] resultat = (Personne[]) CGenUtil.rechercher(filtre, null, null, c, "");
        return resultat == null || resultat.length == 0 ? null : resultat[0];
    }

    private static boolean existe(ClassMAPTable filtre, Connection c) throws Exception {
        return existe(filtre, c, "");
    }

    private static boolean existe(ClassMAPTable filtre, Connection c, String apresWhere)
            throws Exception {
        ClassMAPTable[] resultat = (ClassMAPTable[]) CGenUtil.rechercher(
                filtre, null, null, c, apresWhere);
        return resultat != null && resultat.length > 0;
    }

    private static boolean memeDate(Date a, Date b) {
        return a == null ? b == null : a.equals(b);
    }

    private static String blankToNull(String valeur) {
        if (valeur == null) return null;
        String resultat = valeur.trim();
        return resultat.isEmpty() ? null : resultat;
    }

    private static String echapper(String valeur) {
        return valeur == null ? "" : valeur.replace("'", "''");
    }

}
