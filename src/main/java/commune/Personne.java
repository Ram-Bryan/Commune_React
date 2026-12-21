package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import java.sql.Connection;
import java.sql.Date;

public class Personne extends ClassMAPTable {
    private String id;
    private String nom;
    private String prenom;
    private String idsexe;
    private Date datenaissance;
    private String lieunaissance;
    private String idpere;
    private String idmere;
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
        this.prenom = prenom;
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
        this.lieunaissance = lieunaissance;
    }

    public String getIdpere() {
        return idpere;
    }

    public void setIdpere(String idpere) {
        this.idpere = idpere;
    }

    public String getIdmere() {
        return idmere;
    }

    public void setIdmere(String idmere) {
        this.idmere = idmere;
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
            throw new Exception("Le nom est obligatoire.");
        }
        if (datenaissance == null) throw new Exception("La date de naissance est obligatoire.");
        if (idpere != null && idpere.equals(idmere)) {
            throw new Exception("Le père et la mère doivent être différents.");
        }
        verifierParent(idpere, false, c);
        verifierParent(idmere, true, c);
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        Personne avant = rechercher(id, c);
        if (avant != null && !memeDate(avant.getDatedeces(), datedeces)) {
            throw new Exception("La date de décès ne peut être modifiée que par un acte de décès.");
        }
        return super.updateObject(refUser, c);
    }

    /** Utilisée par Acte pendant le visa, sur la même connexion APJ. */
    public int enregistrerDecesParActe(String refUser, Connection c) throws Exception {
        return super.updateObject(refUser, c);
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        ActePersonne acte = new ActePersonne();
        acte.setIdpersonne(id);
        if (existe(acte, c, " AND idpersonne='" + id + "'")) throw new Exception("Cette personne est référencée par un acte et ne peut pas être supprimée.");

        Acte demandeur = new Acte();
        demandeur.setIddemandeur(id);
        if (existe(demandeur, c, " AND iddemandeur='" + id + "'")) throw new Exception("Cette personne est demandeur d'un acte et ne peut pas être supprimée.");

        Residence residence = new Residence();
        residence.setIdpersonne(id);
        if (existe(residence, c, " AND idpersonne='" + id + "'")) throw new Exception("Cette personne a un historique de résidence et ne peut pas être supprimée.");

        Mariage mariage = new Mariage();
        if (existe(mariage, c, " AND (idconjoint1='" + id + "' OR idconjoint2='" + id + "')")) {
            throw new Exception("Cette personne est référencée dans un mariage et ne peut pas être supprimée.");
        }

        Personne enfant = new Personne();
        if (existe(enfant, c, " AND (idpere='" + id + "' OR idmere='" + id + "')")) {
            throw new Exception("Cette personne est parent d'une autre personne et ne peut pas être supprimée.");
        }
    }

    private void verifierParent(String idParent, boolean mere, Connection c) throws Exception {
        if (idParent == null || idParent.trim().isEmpty()) return;
        if (idParent.equals(id)) throw new Exception("Une personne ne peut pas être son propre parent.");
        Personne parent = rechercher(idParent, c);
        if (parent == null || datenaissance == null || parent.getDatenaissance() == null
                || !parent.getDatenaissance().before(datenaissance)) {
            throw new Exception("Le parent doit être né avant l'enfant.");
        }
        if (mere && parent.getDatedeces() != null && !parent.getDatedeces().after(datenaissance)) {
            throw new Exception("La mère doit être vivante à la date de naissance.");
        }
    }

    private static Personne rechercher(String id, Connection c) throws Exception {
        if (id == null) return null;
        Personne filtre = new Personne();
        filtre.setId(id);
        Personne[] resultat = (Personne[]) CGenUtil.rechercher(filtre, null, null, c, "");
        return resultat == null || resultat.length == 0 ? null : resultat[0];
    }

    private static boolean existe(ClassMAPTable filtre, Connection c, String apresWhere) throws Exception {
        ClassMAPTable[] resultat = (ClassMAPTable[]) CGenUtil.rechercher(filtre, null, null, c, apresWhere);
        return resultat != null && resultat.length > 0;
    }

    private static boolean memeDate(Date a, Date b) {
        return a == null ? b == null : a.equals(b);
    }

}
