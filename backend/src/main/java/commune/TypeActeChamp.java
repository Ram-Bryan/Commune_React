package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjRessource;
import commune.api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "types-actes-champs")
public class TypeActeChamp extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 30,
            filtre = TypeFiltre.SELECT,
            lookup = "types-actes")
    private String idtypeacte;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 50,
            filtre = TypeFiltre.SELECT,
            choix = "NOMS_CHAMPS")
    private String nomchamp;

    @ApjChamp(ecriture = true, filtre = TypeFiltre.NOMBRE)
    private int obligatoire;

    public TypeActeChamp() throws Exception {
        this.setNomTable("type_acte_champ");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("TAC", "getseq_type_acte_champ");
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

    public String getIdtypeacte() {
        return idtypeacte;
    }

    public void setIdtypeacte(String idtypeacte) {
        this.idtypeacte = idtypeacte;
    }

    public String getNomchamp() {
        return nomchamp;
    }

    public void setNomchamp(String nomchamp) {
        this.nomchamp = nomchamp;
    }

    public int getObligatoire() {
        return obligatoire;
    }

    public void setObligatoire(int obligatoire) {
        this.obligatoire = obligatoire;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idtypeacte == null || idtypeacte.trim().isEmpty()) {
            throw new ValidationException("Le type d'acte est obligatoire.", "idtypeacte");
        }
        if (nomchamp == null || nomchamp.trim().isEmpty()) {
            throw new ValidationException("Le champ configuré est obligatoire.", "nomchamp");
        }
        boolean connu = false;
        for (String nom : NOMS_CHAMPS) {
            if (nom.equals(nomchamp)) connu = true;
        }
        if (!connu) {
            throw new ValidationException(
                    "Le champ configuré n'est pas pris en charge.", "nomchamp");
        }
        if (obligatoire != 0 && obligatoire != 1) {
            throw new ValidationException(
                    "Le caractère obligatoire doit valoir 0 ou 1.", "obligatoire");
        }

        TypeActe type = new TypeActe();
        type.addAttributRecherchePrecis("id");
        type.setId(idtypeacte);
        TypeActe[] types = (TypeActe[]) CGenUtil.rechercher(type, null, null, c, "");
        if (types == null || types.length == 0) {
            throw new ValidationException(
                    "Le type d'acte configuré n'existe pas.", "idtypeacte");
        }

        TypeActeChamp filtre = new TypeActeChamp();
        filtre.addAttributRecherchePrecis("idtypeacte");
        filtre.addAttributRecherchePrecis("nomchamp");
        filtre.setIdtypeacte(idtypeacte);
        filtre.setNomchamp(nomchamp);
        String exclusion = id == null || id.trim().isEmpty() ? ""
                : " AND id <> '" + id.replace("'", "''") + "'";
        TypeActeChamp[] doublons = (TypeActeChamp[]) CGenUtil.rechercher(
                filtre, null, null, c, exclusion);
        if (doublons != null && doublons.length > 0) {
            throw new ValidationException(
                    "Ce champ est déjà configuré pour ce type d'acte.", "nomchamp");
        }
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }

    public static final String[] NOMS_CHAMPS = {
        "dateevenement", "idlogement", "idacteprecedent", "idactecible", "designation"
    };

}
