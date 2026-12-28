package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjRessource;
import commune.api.registre.TypeFiltre;

import java.sql.Connection;
import java.util.HashSet;
import java.util.Set;

@ApjRessource(nom = "types-actes-necessaires")
public class TypeActeNecessaire extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 30,
            filtre = TypeFiltre.SELECT,
            lookup = "types-actes")
    private String idtypemere;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 30,
            filtre = TypeFiltre.SELECT,
            lookup = "types-actes")
    private String idtyperequis;

    public TypeActeNecessaire() throws Exception {
        this.setNomTable("type_acte_necessaire");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("TNE", "getseq_type_acte_necessaire");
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

    public String getIdtypemere() {
        return idtypemere;
    }

    public void setIdtypemere(String idtypemere) {
        this.idtypemere = idtypemere;
    }

    public String getIdtyperequis() {
        return idtyperequis;
    }

    public void setIdtyperequis(String idtyperequis) {
        this.idtyperequis = idtyperequis;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idtypemere == null || idtypemere.trim().isEmpty()) {
            throw new ValidationException("Le type d'acte mère est obligatoire.", "idtypemere");
        }
        if (idtyperequis == null || idtyperequis.trim().isEmpty()) {
            throw new ValidationException("Le type d'acte requis est obligatoire.", "idtyperequis");
        }
        if (idtypemere.equals(idtyperequis)) {
            throw new ValidationException(
                    "Deux types d'acte distincts sont obligatoires.", "idtyperequis");
        }

        TypeActe mere = new TypeActe();
        mere.addAttributRecherchePrecis("id");
        mere.setId(idtypemere);
        TypeActe[] meres = (TypeActe[]) CGenUtil.rechercher(mere, null, null, c, "");
        if (meres == null || meres.length == 0) {
            throw new ValidationException(
                    "Le type d'acte mère n'existe pas.", "idtypemere");
        }

        TypeActe requis = new TypeActe();
        requis.addAttributRecherchePrecis("id");
        requis.setId(idtyperequis);
        TypeActe[] requisS = (TypeActe[]) CGenUtil.rechercher(requis, null, null, c, "");
        if (requisS == null || requisS.length == 0) {
            throw new ValidationException(
                    "Le type d'acte requis n'existe pas.", "idtyperequis");
        }

        String exclusion = id == null || id.trim().isEmpty() ? ""
                : " AND id <> '" + id.replace("'", "''") + "'";
        TypeActeNecessaire filtre = new TypeActeNecessaire();
        filtre.addAttributRecherchePrecis("idtypemere");
        filtre.addAttributRecherchePrecis("idtyperequis");
        filtre.setIdtypemere(idtypemere);
        filtre.setIdtyperequis(idtyperequis);
        TypeActeNecessaire[] doublons = (TypeActeNecessaire[]) CGenUtil.rechercher(
                filtre, null, null, c, exclusion);
        if (doublons != null && doublons.length > 0) {
            throw new ValidationException(
                    "Cette dépendance est déjà configurée.", "idtyperequis");
        }

        if (atteintParent(idtyperequis, new HashSet<String>(), c)) {
            throw new ValidationException(
                    "Cette dépendance créerait un cycle de documents nécessaires.",
                    "idtyperequis");
        }
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }

    private boolean atteintParent(String type, Set<String> visites, Connection c) throws Exception {
        if (idtypemere.equals(type)) return true;
        if (!visites.add(type)) return false;
        TypeActeNecessaire filtre = new TypeActeNecessaire();
        filtre.addAttributRecherchePrecis("idtypemere");
        filtre.setIdtypemere(type);
        String exclusion = id == null || id.trim().isEmpty() ? ""
                : " AND id <> '" + id.replace("'", "''") + "'";
        TypeActeNecessaire[] suivants = (TypeActeNecessaire[]) CGenUtil.rechercher(
                filtre, null, null, c, exclusion);
        if (suivants == null) return false;
        for (TypeActeNecessaire suivant : suivants) {
            if (atteintParent(suivant.getIdtyperequis(), visites, c)) return true;
        }
        return false;
    }

}
