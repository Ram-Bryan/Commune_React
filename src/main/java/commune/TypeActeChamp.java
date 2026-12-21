package commune;

import bean.ClassMAPTable;
import java.sql.Connection;

public class TypeActeChamp extends ClassMAPTable {
    private String id;
    private String idtypeacte;
    private String nomchamp;
    private int obligatoire;

    public TypeActeChamp() throws Exception {
        this.setNomTable("type_acte_champ");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("TCH", "getseq_type_acte_champ");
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


    public static final String[] NOMS_CHAMPS = {
        "dateevenement", "idlogement", "idacteprecedent", "idactecible", "designation"
    };

}
