package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjRessource;
import commune.api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "mariages")
public class Mariage extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 50,
            filtre = TypeFiltre.SELECT,
            lookup = "personnes")
    private String idconjoint1;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 50,
            filtre = TypeFiltre.SELECT,
            lookup = "personnes")
    private String idconjoint2;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            tri = true,
            filtre = TypeFiltre.DATE)
    private Date datedebut;

    @ApjChamp(ecriture = true, longueurMax = 50, filtre = TypeFiltre.SELECT,
            lookup = "actes")
    private String idactedebut;

    @ApjChamp(ecriture = true, longueurMax = 50, filtre = TypeFiltre.SELECT,
            lookup = "actes")
    private String idactefin;

    public Mariage() throws Exception {
        this.setNomTable("mariage");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("MAR", "getseq_mariage");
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

    public String getIdconjoint1() {
        return idconjoint1;
    }

    public void setIdconjoint1(String idconjoint1) {
        this.idconjoint1 = idconjoint1;
    }

    public String getIdconjoint2() {
        return idconjoint2;
    }

    public void setIdconjoint2(String idconjoint2) {
        this.idconjoint2 = idconjoint2;
    }

    public Date getDatedebut() {
        return datedebut;
    }

    public void setDatedebut(Date datedebut) {
        this.datedebut = datedebut;
    }

    public String getIdactedebut() {
        return idactedebut;
    }

    public void setIdactedebut(String idactedebut) {
        if (idactedebut == null) {
            this.idactedebut = null;
            return;
        }
        String valeur = idactedebut.trim();
        this.idactedebut = valeur.isEmpty() ? null : valeur;
    }

    public String getIdactefin() {
        return idactefin;
    }

    public void setIdactefin(String idactefin) {
        if (idactefin == null) {
            this.idactefin = null;
            return;
        }
        String valeur = idactefin.trim();
        this.idactefin = valeur.isEmpty() ? null : valeur;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idconjoint1 == null || idconjoint1.trim().isEmpty()) {
            throw new ValidationException("Le premier conjoint est obligatoire.", "idconjoint1");
        }
        if (idconjoint2 == null || idconjoint2.trim().isEmpty()) {
            throw new ValidationException("Le second conjoint est obligatoire.", "idconjoint2");
        }
        if (idconjoint1.equals(idconjoint2)) {
            throw new ValidationException(
                    "Un mariage exige deux conjoints distincts.", "idconjoint2");
        }
        if (datedebut == null) {
            throw new ValidationException(
                    "La date de début du mariage est obligatoire.", "datedebut");
        }
        verifierPersonne(idconjoint1, "idconjoint1", "Le premier conjoint n'existe pas.", c);
        verifierPersonne(idconjoint2, "idconjoint2", "Le second conjoint n'existe pas.", c);
        verifierActe(idactedebut, "idactedebut", "L'acte de début du mariage n'existe pas.", c);
        verifierActe(idactefin, "idactefin", "L'acte de fin du mariage n'existe pas.", c);
        if (idactedebut != null && idactedebut.equals(idactefin)) {
            throw new ValidationException(
                    "Les actes de début et de fin doivent être différents.", "idactefin");
        }
        verifierConjointLibre(idconjoint1, "idconjoint1", c);
        verifierConjointLibre(idconjoint2, "idconjoint2", c);
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }

    private static void verifierPersonne(String idPersonne, String champ, String message,
            Connection c) throws Exception {
        Personne personne = new Personne();
        personne.addAttributRecherchePrecis("id");
        personne.setId(idPersonne);
        Personne[] personnes = (Personne[]) CGenUtil.rechercher(personne, null, null, c, "");
        if (personnes == null || personnes.length == 0) {
            throw new ValidationException(message, champ);
        }
    }

    private static void verifierActe(String idActe, String champ, String message, Connection c)
            throws Exception {
        if (idActe == null || idActe.trim().isEmpty()) return;
        Acte acte = new Acte();
        acte.addAttributRecherchePrecis("id");
        acte.setId(idActe);
        Acte[] actes = (Acte[]) CGenUtil.rechercher(acte, null, null, c, "");
        if (actes == null || actes.length == 0) {
            throw new ValidationException(message, champ);
        }
    }

    private void verifierConjointLibre(String idPersonne, String champ, Connection c)
            throws Exception {
        String idMariage = id == null ? "" : id.replace("'", "''");
        String personne = idPersonne == null ? "" : idPersonne.replace("'", "''");
        String exclusion = idMariage.isEmpty() ? "" : " AND id <> '" + idMariage + "'";
        Mariage filtre = new Mariage();
        Mariage[] ouverts = (Mariage[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idactefin IS NULL AND (idconjoint1='" + personne
                        + "' OR idconjoint2='" + personne + "')" + exclusion);
        if (ouverts != null && ouverts.length > 0) {
            throw new ValidationException(
                    "Un conjoint possède déjà un mariage ouvert.", champ);
        }
    }

}
