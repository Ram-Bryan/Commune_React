package user;

import bean.ClassMAPTable;
import bean.ClassUser;
import bean.ClassEtat;
import historique.MapUtilisateur;
import historique.ParamCrypt;
import historique.MapUtilisateurServiceDirection;
import bean.CGenUtil;
import utilitaire.Utilitaire;
import java.sql.Connection;

/** Outils communs de mise à jour d'objets APJ. */
public class UpdateObject {
    public static Object updateObject(ClassMAPTable o, Connection c, MapUtilisateur u, UserEJBBean user) throws Exception {
        String ref = (u == null ? "0" : u.getTuppleID());
        o.setUserEJBBean(user);
        if (o instanceof ClassEtat) {
            o.setValChamp("iduser", ref);
        }
        if (o instanceof ClassUser && !(o instanceof ClassEtat)) {
            o.setValChamp("iduser", ref);
        }
        if (o instanceof historique.MapUtilisateur) {
            MapUtilisateur util = (MapUtilisateur) o;
            ParamCrypt crt = new ParamCrypt();
            crt.setIdUtilisateur(String.valueOf(util.getRefuser()));
            ParamCrypt[] pc = (ParamCrypt[]) CGenUtil.rechercher(crt, null, null, c, "");
            if (pc == null || pc.length == 0) {
                throw new Exception("Pas de cryptage associe");
            }
            util.setPwduser(Utilitaire.cryptWord(util.getPwduser(), pc[0].getNiveau(), pc[0].getCroissante()));
            o = util;
        }
        o.setMode("modif");
        o.updateObject(ref, c);
        return o;
    }
}
