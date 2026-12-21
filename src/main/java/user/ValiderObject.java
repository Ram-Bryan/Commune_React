package user;

import bean.CGenUtil;
import bean.ClassEtat;
import bean.ClassMAPTable;
import bean.ClassMere;
import historique.MapUtilisateur;
import java.sql.Connection;
import constante.ConstanteEtat;

/** Outils communspour la validation (visa) des objets APJ. */
public class ValiderObject {
    public static Object validerObject(Connection c, ClassMAPTable o, UserEJBBean user, MapUtilisateur u) throws Exception {
        String ref = (u == null ? "0" : u.getTuppleID());
        o.setUserEJBBean(user);
        o.setMode("modif");

        if (o instanceof ClassEtat) {
            ClassEtat filtre = (ClassEtat) o.getClass().newInstance();
            filtre.setNomTable(o.getNomTable());
            filtre.setTuppleId(o.getTuppleID());
            filtre.setValChamp(filtre.getAttributIDName(), o.getTuppleID());

            ClassEtat[] liste;
            if (o instanceof ClassMere) {
                try {
                    ClassMere mere = CGenUtil.getMereAvecFille((ClassMere) filtre, c, null);
                    liste = (mere == null ? new ClassEtat[0] : new ClassEtat[]{mere});
                } catch (Exception ex) {
                    liste = (ClassEtat[]) CGenUtil.rechercher(filtre, null, null, c, "");
                }
            } else {
                liste = (ClassEtat[]) CGenUtil.rechercher(filtre, null, null, c, "");
            }
            if (liste == null || liste.length == 0) {
                throw new Exception("objet non existant dans " + o.getNomTable());
            }
            ClassEtat cible = liste[0];
            if (cible.getEtat() >= ConstanteEtat.getEtatValider()) {
                throw new Exception("objet deja vise");
            }
            cible.setUserEJBBean(user);
            cible.setMode("modif");
            cible.validerObject(ref, c);
            return cible;
        }

        o.controler(c);
        user.updateEtat(o, ConstanteEtat.getEtatValider(), o.getTuppleID(), c);
        return o;
    }
}
