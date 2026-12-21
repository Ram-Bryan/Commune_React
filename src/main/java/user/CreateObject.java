package user;

import bean.ClassEtat;
import bean.ClassMAPTable;
import bean.ClassUser;
import historique.MapUtilisateur;
import java.sql.Connection;

/** Outils communs de création d'objets APJ. */
public class CreateObject {
    public static Object createObject(ClassMAPTable o, Connection c, MapUtilisateur u, UserEJBBean user) throws Exception {
        o.setUserEJBBean(user);
        String ref = (u == null ? "0" : u.getTuppleID());
        if (o instanceof ClassEtat) {
            o.setValChamp("etat", Integer.valueOf(1));
            o.setValChamp("iduser", ref);
        }
        if (o instanceof ClassUser && !(o instanceof ClassEtat)) {
            o.setValChamp("iduser", ref);
        }
        o.setMode("modif");
        return o.createObject(ref, c);
    }

    public static Object createObject(ClassMAPTable o, Connection c, MapUtilisateur u, UserEJBBean user, String action) throws Exception {
        return createObject(o, c, u, user);
    }
}
