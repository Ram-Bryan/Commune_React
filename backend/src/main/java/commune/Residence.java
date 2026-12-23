package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import java.sql.Connection;
import java.sql.Date;

public class Residence extends ClassMAPTable {
    private String id;
    private String idpersonne;
    private String idlogement;
    private Date datedebut;
    private Date datefin;
    private String idactedebut;

    public Residence() throws Exception {
        this.setNomTable("residence");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("RES", "getseq_residence");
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

    public String getIdpersonne() {
        return idpersonne;
    }

    public void setIdpersonne(String idpersonne) {
        this.idpersonne = idpersonne;
    }

    public String getIdlogement() {
        return idlogement;
    }

    public void setIdlogement(String idlogement) {
        this.idlogement = idlogement;
    }

    public Date getDatedebut() {
        return datedebut;
    }

    public void setDatedebut(Date datedebut) {
        this.datedebut = datedebut;
    }

    public Date getDatefin() {
        return datefin;
    }

    public void setDatefin(Date datefin) {
        this.datefin = datefin;
    }

    public String getIdactedebut() {
        return idactedebut;
    }

    public void setIdactedebut(String idactedebut) {
        this.idactedebut = idactedebut;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idpersonne == null || idlogement == null || datedebut == null) {
            throw new Exception("Une résidence exige une personne, un logement et une date de début.");
        }
        Personne personne = new Personne();
        personne.setId(idpersonne);
        Personne[] personnes = (Personne[]) CGenUtil.rechercher(personne, null, null, c, "");
        if (personnes == null || personnes.length == 0) throw new Exception("La personne de la résidence n'existe pas.");
        if (personnes[0].getDatenaissance() != null && datedebut.before(personnes[0].getDatenaissance())) {
            throw new Exception("La résidence ne peut pas commencer avant la naissance de la personne.");
        }
        Residence filtre = new Residence();
        filtre.setIdpersonne(idpersonne);
        Residence[] ouvertes = (Residence[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idpersonne='" + idpersonne + "' AND datefin IS NULL");
        if (ouvertes != null && ouvertes.length > 0) {
            throw new Exception("La personne possède déjà une résidence actuelle.");
        }
    }

}
