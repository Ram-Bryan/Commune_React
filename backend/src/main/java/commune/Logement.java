package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjLookup;
import commune.api.registre.TypeFiltre;
import commune.api.annotation.ApjRelation;
import commune.api.annotation.ApjRessource;
import historique.MapHistorique;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.Types;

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
            filtre = TypeFiltre.SELECT)
    private String idfokontany;

    @ApjChamp(
            ecriture = true,
            longueurMax = 255,
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String nom;

    @ApjChamp(ecriture = true)
    private Double longitude;

    @ApjChamp(ecriture = true)
    private Double latitude;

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
        this.nom = nom;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    @Override
    public ClassMAPTable createObject(String refUser, Connection c) throws Exception {
        controler(c);
        if (id == null || id.trim().isEmpty() || "0".equals(id)) {
            construirePK(c);
        }
        try (PreparedStatement statement = c.prepareStatement(
                "INSERT INTO logement (id, idfokontany, nom, longitude, latitude) "
                        + "VALUES (?, ?, ?, ?, ?)")) {
            statement.setString(1, id);
            statement.setString(2, idfokontany);
            if (nom == null || nom.trim().isEmpty()) {
                statement.setNull(3, Types.VARCHAR);
            } else {
                statement.setString(3, nom.trim());
            }
            if (longitude == null) {
                statement.setNull(4, Types.NUMERIC);
            } else {
                statement.setDouble(4, longitude.doubleValue());
            }
            if (latitude == null) {
                statement.setNull(5, Types.NUMERIC);
            } else {
                statement.setDouble(5, latitude.doubleValue());
            }
            if (statement.executeUpdate() != 1) {
                throw new Exception("Erreur insertion dans la table logement.");
            }
        }
        enregistrerHistorique("Insertion", refUser, c);
        return this;
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        try (PreparedStatement statement = c.prepareStatement(
                "UPDATE logement SET idfokontany = ?, nom = ?, longitude = ?, latitude = ? "
                        + "WHERE id = ?")) {
            statement.setString(1, idfokontany);
            if (nom == null || nom.trim().isEmpty()) {
                statement.setNull(2, Types.VARCHAR);
            } else {
                statement.setString(2, nom.trim());
            }
            if (longitude == null) {
                statement.setNull(3, Types.NUMERIC);
            } else {
                statement.setDouble(3, longitude.doubleValue());
            }
            if (latitude == null) {
                statement.setNull(4, Types.NUMERIC);
            } else {
                statement.setDouble(4, latitude.doubleValue());
            }
            statement.setString(5, id);
            int resultat = statement.executeUpdate();
            if (resultat == 1) {
                enregistrerHistorique("Modification", refUser, c);
            }
            return resultat;
        }
    }

    private void enregistrerHistorique(String action, String refUser, Connection c)
            throws Exception {
        String utilisateur = refUser == null ? "0" : refUser;
        int separateur = utilisateur.indexOf('/');
        if (separateur >= 0) {
            utilisateur = utilisateur.substring(0, separateur);
        }
        MapHistorique historique = new MapHistorique(
                getNomTable(), action + " par " + utilisateur, utilisateur, id, c);
        historique.setObjet(getClassName());
        historique.insertToTable(c);
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idfokontany == null || idfokontany.trim().isEmpty()) {
            throw new ValidationException(
                    "Le fokontany est obligatoire.", "idfokontany");
        }
        if (longitude != null && (longitude.doubleValue() < -180
                || longitude.doubleValue() > 180)) {
            throw new ValidationException(
                    "La longitude doit être comprise entre -180 et 180.", "longitude");
        }
        if (latitude != null && (latitude.doubleValue() < -90
                || latitude.doubleValue() > 90)) {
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
