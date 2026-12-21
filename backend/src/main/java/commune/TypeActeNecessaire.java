package commune;

import bean.ClassMAPTable;
import java.sql.Connection;

public class TypeActeNecessaire extends ClassMAPTable {
    private String id;
    private String idtypemere;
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

}
