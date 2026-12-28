package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjRessource;
import commune.api.registre.TypeFiltre;

import java.sql.Connection;
import java.sql.Date;

@ApjRessource(nom = "residences", lecture = ResidenceLib.class)
public class Residence extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 50,
            filtre = TypeFiltre.SELECT,
            lookup = "personnes")
    private String idpersonne;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 50,
            filtre = TypeFiltre.SELECT,
            lookup = "logements")
    private String idlogement;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            tri = true,
            filtre = TypeFiltre.DATE)
    private Date datedebut;

    @ApjChamp(ecriture = true, filtre = TypeFiltre.DATE)
    private Date datefin;

    @ApjChamp(ecriture = true, longueurMax = 50, filtre = TypeFiltre.SELECT,
            lookup = "actes")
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
        if (idactedebut == null) {
            this.idactedebut = null;
            return;
        }
        String valeur = idactedebut.trim();
        this.idactedebut = valeur.isEmpty() ? null : valeur;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idpersonne == null || idpersonne.trim().isEmpty()) {
            throw new ValidationException("La personne est obligatoire.", "idpersonne");
        }
        if (idlogement == null || idlogement.trim().isEmpty()) {
            throw new ValidationException("Le logement est obligatoire.", "idlogement");
        }
        if (datedebut == null) {
            throw new ValidationException("La date de début est obligatoire.", "datedebut");
        }
        if (datefin != null && datefin.before(datedebut)) {
            throw new ValidationException(
                    "La date de fin ne peut pas précéder la date de début.", "datefin");
        }

        Personne personne = new Personne();
        personne.addAttributRecherchePrecis("id");
        personne.setId(idpersonne);
        Personne[] personnes = (Personne[]) CGenUtil.rechercher(personne, null, null, c, "");
        if (personnes == null || personnes.length == 0) {
            throw new ValidationException(
                    "La personne de la résidence n'existe pas.", "idpersonne");
        }
        if (personnes[0].getDatenaissance() != null
                && datedebut.before(personnes[0].getDatenaissance())) {
            throw new ValidationException(
                    "La résidence ne peut pas commencer avant la naissance de la personne.",
                    "datedebut");
        }

        Logement logement = new Logement();
        logement.addAttributRecherchePrecis("id");
        logement.setId(idlogement);
        Logement[] logements = (Logement[]) CGenUtil.rechercher(logement, null, null, c, "");
        if (logements == null || logements.length == 0) {
            throw new ValidationException(
                    "Le logement de la résidence n'existe pas.", "idlogement");
        }

        if (idactedebut != null) {
            Acte acte = new Acte();
            acte.addAttributRecherchePrecis("id");
            acte.setId(idactedebut);
            Acte[] actes = (Acte[]) CGenUtil.rechercher(acte, null, null, c, "");
            if (actes == null || actes.length == 0) {
                throw new ValidationException(
                        "L'acte de début de la résidence n'existe pas.", "idactedebut");
            }
        }

        String exclusionId = id == null || id.trim().isEmpty() ? ""
                : " AND id <> '" + id.replace("'", "''") + "'";

        Residence doublon = new Residence();
        doublon.addAttributRecherchePrecis("idpersonne");
        doublon.setIdpersonne(idpersonne);
        String filtreDoublon = " AND TRUNC(datedebut) = TO_DATE('" + datedebut
                + "','YYYY-MM-DD')" + exclusionId;
        Residence[] doublons = (Residence[]) CGenUtil.rechercher(
                doublon, null, null, c, filtreDoublon);
        if (doublons != null && doublons.length > 0) {
            throw new ValidationException(
                    "Une résidence existe déjà pour cette personne à cette date.", "datedebut");
        }

        if (datefin == null) {
            Residence ouverte = new Residence();
            ouverte.addAttributRecherchePrecis("idpersonne");
            ouverte.setIdpersonne(idpersonne);
            Residence[] ouvertes = (Residence[]) CGenUtil.rechercher(
                    ouverte, null, null, c, " AND datefin IS NULL" + exclusionId);
            if (ouvertes != null && ouvertes.length > 0) {
                throw new ValidationException(
                        "La personne possède déjà une résidence actuelle.", "datefin");
            }
        }
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }

}
