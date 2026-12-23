package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import java.sql.Connection;
import java.util.HashSet;
import java.util.Set;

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

    @Override
    public void controler(Connection c) throws Exception {
        if (idtypemere == null || idtyperequis == null || idtypemere.equals(idtyperequis)) {
            throw new Exception("Deux types d'acte distincts sont obligatoires.");
        }
        if (atteintParent(idtyperequis, new HashSet<String>(), c)) {
            throw new Exception("Cette dépendance créerait un cycle de documents nécessaires.");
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
        filtre.setIdtypemere(type);
        TypeActeNecessaire[] suivants = (TypeActeNecessaire[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idtypemere='" + type + "'" + (id == null ? "" : " AND id<>'" + id + "'"));
        if (suivants == null) return false;
        for (TypeActeNecessaire suivant : suivants) {
            if (atteintParent(suivant.getIdtyperequis(), visites, c)) return true;
        }
        return false;
    }

}
