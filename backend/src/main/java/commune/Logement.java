package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjLookup;
import commune.api.annotation.ApjRelation;
import commune.api.annotation.ApjRessource;
import commune.api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "logements", lecture = LogementLib.class)
@ApjLookup(nom = "logements", recherche = "nom", libelles = {"nom"}, valeur = "id")
@ApjRelation(
        nom = "occupants",
        modele = ResidenceActuelleLib.class,
        champsLecture = {"idpersonne", "nom", "prenom", "personne"},
        liaison = "idlogement",
        apresWhere = " ORDER BY LOWER(nom), LOWER(prenom), idpersonne")
public class Logement extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 255,
            filtre = TypeFiltre.SELECT,
            lookup = "fokontany")
    private String idfokontany;

    @ApjChamp(
            ecriture = true,
            longueurMax = 255,
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String nom;

    @ApjChamp(ecriture = true)
    private double longitude;

    @ApjChamp(ecriture = true)
    private double latitude;

    public Logement() throws Exception {
        this.setNomTable("logement");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("LOG", "getseq_logement");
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

    public String getIdfokontany() {
        return idfokontany;
    }

    public void setIdfokontany(String idfokontany) {
        this.idfokontany = idfokontany;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        if (nom == null) {
            this.nom = null;
            return;
        }
        String valeur = nom.trim();
        this.nom = valeur.isEmpty() ? null : valeur;
    }

    public double getLongitude() {
        return longitude;
    }

    public void setLongitude(double longitude) {
        this.longitude = longitude;
    }

    public double getLatitude() {
        return latitude;
    }

    public void setLatitude(double latitude) {
        this.latitude = latitude;
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idfokontany == null || idfokontany.trim().isEmpty()) {
            throw new ValidationException(
                    "Le fokontany est obligatoire.", "idfokontany");
        }
        if (longitude < -180 || longitude > 180) {
            throw new ValidationException(
                    "La longitude doit être comprise entre -180 et 180.", "longitude");
        }
        if (latitude < -90 || latitude > 90) {
            throw new ValidationException(
                    "La latitude doit être comprise entre -90 et 90.", "latitude");
        }
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Residence filtre = new Residence();
        filtre.setIdlogement(id);
        Residence[] residences = (Residence[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idlogement='" + id + "'");
        if (residences != null && residences.length > 0) {
            throw new Exception("Ce logement est utilisé dans un historique de résidence et ne peut pas être supprimé.");
        }

        Acte filtreActe = new Acte();
        filtreActe.setIdlogement(id);
        Acte[] actes = (Acte[]) CGenUtil.rechercher(filtreActe, null, null, c,
                " AND idlogement='" + id + "'");
        if (actes != null && actes.length > 0) {
            throw new Exception("Ce logement est référencé par des actes et ne peut pas être supprimé.");
        }
    }

}
