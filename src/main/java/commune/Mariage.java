package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import java.sql.Connection;
import java.sql.Date;

public class Mariage extends ClassMAPTable {
    private String id;
    private String idconjoint1;
    private String idconjoint2;
    private Date datedebut;
    private String idactedebut;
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
        this.idactedebut = idactedebut;
    }

    public String getIdactefin() {
        return idactefin;
    }

    public void setIdactefin(String idactefin) {
        this.idactefin = idactefin;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idconjoint1 == null || idconjoint2 == null || idconjoint1.equals(idconjoint2)) {
            throw new Exception("Un mariage exige deux conjoints distincts.");
        }
        if (datedebut == null) throw new Exception("La date de début du mariage est obligatoire.");
        verifierConjointLibre(idconjoint1, c);
        verifierConjointLibre(idconjoint2, c);
    }

    private void verifierConjointLibre(String idPersonne, Connection c) throws Exception {
        Mariage filtre = new Mariage();
        Mariage[] ouverts = (Mariage[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idactefin IS NULL AND (idconjoint1='" + idPersonne
                        + "' OR idconjoint2='" + idPersonne + "')");
        if (ouverts != null && ouverts.length > 0) {
            throw new Exception("Un conjoint possède déjà un mariage ouvert.");
        }
    }

}
