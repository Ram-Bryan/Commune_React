package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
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

    @Override
    public void controler(Connection c) throws Exception {
        boolean connu = false;
        for (String nom : NOMS_CHAMPS) if (nom.equals(nomchamp)) connu = true;
        if (!connu) throw new Exception("Le champ configuré n'est pas pris en charge.");
        if (obligatoire != 0 && obligatoire != 1) throw new Exception("Le caractère obligatoire doit valoir 0 ou 1.");
        TypeActe type = new TypeActe();
        type.setId(idtypeacte);
        TypeActe[] types = (TypeActe[]) CGenUtil.rechercher(type, null, null, c, "");
        if (types == null || types.length == 0) throw new Exception("Le type d'acte configuré n'existe pas.");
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
