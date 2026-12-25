package user;

import bean.CGenUtil;
import bean.ClassEtat;
import bean.ClassFille;
import bean.ClassMAPTable;
import bean.ClassMere;
import bean.ResultatEtSomme;
import bean.ValidationException;
import constante.ConstanteEtat;
import historique.MapUtilisateur;
import historique.MapUtilisateurServiceDirection;
import historique.UtilisateurUtil;
import java.sql.Connection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import utilitaire.UtilDB;
import utilisateur.ActionRole;

/**
 * Bean utilisateur APJ pour le projet Commune.
 * Gère la session, la recherche paginée et le CRUD brut des entités.
 */
public class UserEJBBean implements UserEJB {

    private MapUtilisateurServiceDirection u;
    private MapUtilisateur uVue;
    private String type;
    private String home_page = "commune/dashboard.jsp";
    private String homePageUrl = "commune/dashboard.jsp";
    private String langue = "fr";
    private Map<String, String> mapTraduction = new HashMap<String, String>();
    private ActionRole[] actionRole = new ActionRole[0];
    private String addrIp;
    private String idDirection;
    private ValidationException validation;
    private HashMap<String, String> mapAutoComplete = new HashMap<String, String>();

    public UserEJBBean() {
    }

    @Override public String getLangue() { return langue; }
    @Override public void setLangue(String langue) { this.langue = langue; }
    @Override public Map<String, String> getMapTraduction() { return mapTraduction; }
    @Override public void setMapTraduction(Map<String, String> mapTraduction) { this.mapTraduction = (mapTraduction == null ? new HashMap<String, String>() : mapTraduction); }

    @Override
    public String getTraduction(String mot) throws Exception {
        if (mot == null) return null;
        if (langue != null && !langue.equalsIgnoreCase("fr") && mapTraduction != null) {
            String valeur = mapTraduction.get(mot);
            if (valeur != null) return valeur;
        }
        return mot;
    }

    @Override public ActionRole[] getActionRole() { return actionRole; }
    @Override public void setActionRole(ActionRole[] actionRoles) { this.actionRole = (actionRoles == null ? new ActionRole[0] : actionRoles); }
    @Override public MapUtilisateur getUser() { return u != null ? u : uVue; }
    @Override public MapUtilisateurServiceDirection getU() { return u; }
    @Override public void setU(MapUtilisateurServiceDirection u) { this.u = u; }
    @Override public MapUtilisateur getuVue() { return uVue; }
    @Override public void setuVue(MapUtilisateur uVue) { this.uVue = uVue; }
    @Override public String getHome_page() { return home_page; }
    @Override public void setHome_page(String homePage) { this.home_page = homePage; }
    @Override public String getHomePageUrl() { return homePageUrl; }
    @Override public void setHomePageUrl(String url) { this.homePageUrl = url; }
    @Override public String getType() { return type; }
    @Override public void setType(String type) { this.type = type; }
    @Override public String getAddrIp() { return addrIp; }
    @Override public void setAddrIp(String addrIp) { this.addrIp = addrIp; }
    @Override public ValidationException getValidation() { return validation; }
    @Override public void setValidation(ValidationException validation) { this.validation = validation; }
    @Override public HashMap<String, String> getMapAutoComplete() { return mapAutoComplete; }
    @Override public void setMapAutoComplete(HashMap<String, String> map) { this.mapAutoComplete = (map == null ? new HashMap<String, String>() : map); }

    @Override public void setIdDirection(String idDirection) { this.idDirection = idDirection; }
    @Override public String getIdDirection() { return idDirection; }
    @Override public boolean isSuperUser() { return u != null && u.isSuperUser(); }
    @Override public void ejbRemove() {
        u = null;
        uVue = null;
        type = null;
        actionRole = new ActionRole[0];
        validation = null;
        addrIp = null;
        idDirection = null;
        mapAutoComplete = new HashMap<String, String>();
    }

    /** Vrai si une identité APJ complète est présente dans ce bean de session. */
    public boolean estConnecte() {
        MapUtilisateur utilisateur = getUser();
        if (utilisateur == null || utilisateur.getTuppleID() == null) {
            return false;
        }
        String login = utilisateur.getLoginuser();
        return login != null && !login.trim().isEmpty();
    }

    @Override
    public void testLogin(String user, String pass, String interim, String service) throws Exception {
        Connection c = null;
        try {
            c = new UtilDB().GetConn();
            c.setAutoCommit(false);
            UtilisateurUtil util = new UtilisateurUtil(c);
            u = util.testeValide(user, pass, c);
            uVue = u;
            this.type = u.getIdrole();
            this.actionRole = uVue.getActionRoles(c);
            this.home_page = "commune/dashboard.jsp";
            this.homePageUrl = this.home_page;
            if (this.langue == null || this.langue.isEmpty()) this.langue = "fr";
            this.mapTraduction = new HashMap<String, String>();
            c.commit();
        } catch (Exception ex) {
            if (c != null) {
                try { c.rollback(); } catch (Exception ignored) { }
            }
            throw new Exception(ex.getMessage());
        } finally {
            if (c != null) {
                try { c.close(); } catch (Exception ignored) { }
            }
        }
    }

    private String refUser() {
        MapUtilisateur mu = getUser();
        if (mu == null) return "0";
        String ref = mu.getTuppleID();
        if (ref != null && ref.contains("/")) ref = ref.split("/")[0];
        return ref == null || ref.isEmpty() ? "0" : ref;
    }

    public void verifierAutorisation(String action, ClassMAPTable o) throws Exception {
        checkAuth(action, o);
    }

    private void checkAuth(String action, ClassMAPTable o) throws Exception {
        if (uVue == null) return;
        ActionRole[] roles = getActionRole();
        if (roles == null || roles.length == 0) return;
        if (!ActionRole.estAutorise(roles, uVue, action, o)) {
            throw AuthException.interdit(
                    "Action " + action + " non autorisée pour "
                            + uVue.getLoginuser() + " sur " + o.getNomTable() + ".");
        }
    }

    private Connection openConn(Connection c) throws Exception {
        if (c != null) return c;
        Connection nc = new UtilDB().GetConn();
        nc.setAutoCommit(false);
        return nc;
    }

    private void closeIfOwned(Connection c, boolean owned) {
        if (owned && c != null) {
            try { c.close(); } catch (Exception ignored) { }
        }
    }

    private ClassMAPTable loadFull(ClassMAPTable o, Connection c) throws Exception {
        ClassMAPTable filtre = (ClassMAPTable) o.getClass().newInstance();
        filtre.setNomTable(o.getNomTable());
        filtre.setValChamp(filtre.getAttributIDName(), o.getTuppleID());
        Object[] liste = CGenUtil.rechercher(filtre, null, null, c, "");
        if (liste == null || liste.length == 0) {
            throw new Exception("Objet introuvable : " + o.getTuppleID());
        }
        return (ClassMAPTable) liste[0];
    }

    /* ==================== RECHERCHE ==================== */

    @Override
    public Object[] getData(ClassMAPTable e, String req, Connection c) throws Exception {
        e.setMode("select");
        e.setUserEJBBean(this);
        boolean owned = (c == null);
        c = openConn(c);
        try {
            return CGenUtil.rechercher(e, req, c);
        } finally {
            closeIfOwned(c, owned);
        }
    }

    @Override
    public Object[] getData(ClassMAPTable e, String[] colInt, String[] valInt, Connection c, String apresWhere) throws Exception {
        e.setMode("select");
        e.setUserEJBBean(this);
        boolean owned = (c == null);
        Connection conn = openConn(c);
        try {
            if (apresWhere == null) apresWhere = "";
            return CGenUtil.rechercher(e, colInt, valInt, conn, apresWhere);
        } finally {
            closeIfOwned(conn, owned);
        }
    }

    @Override
    public ClassMAPTable[] getDataPage(ClassMAPTable e, String requete, Connection c) throws Exception {
        e.setMode("select");
        e.setUserEJBBean(this);
        boolean owned = (c == null);
        Connection conn = openConn(c);
        try {
            Object[] res = CGenUtil.rechercher(e, requete == null ? "" : requete, conn);
            ClassMAPTable[] out = new ClassMAPTable[res.length];
            for (int i = 0; i < res.length; i++) out[i] = (ClassMAPTable) res[i];
            return out;
        } finally {
            closeIfOwned(conn, owned);
        }
    }

    @Override
    public ResultatEtSomme getDataPage(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c) throws Exception {
        return getDataPage(e, colInt, valInt, numPage, apresWhere, nomColSomme, c, 0);
    }

    @Override
    public ResultatEtSomme getDataPage(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c, int npp) throws Exception {
        e.setMode("select");
        e.setUserEJBBean(this);
        boolean owned = (c == null);
        Connection conn = openConn(c);
        try {
            if (apresWhere == null) apresWhere = "";
            ResultatEtSomme r = e.rechercherPage(colInt, valInt, numPage, apresWhere, nomColSomme, conn, npp);
            if (r == null) {
                r = new ResultatEtSomme(new Object[0], CGenUtil.initialiserColSomme(nomColSomme));
            }
            return r;
        } finally {
            closeIfOwned(conn, owned);
        }
    }

    @Override
    public ResultatEtSomme getDataPageMax(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c) throws Exception {
        return getDataPageMax(e, colInt, valInt, numPage, apresWhere, nomColSomme, c, 0);
    }

    @Override
    public ResultatEtSomme getDataPageMax(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c, int npp) throws Exception {
        e.setMode("select");
        e.setUserEJBBean(this);
        boolean owned = (c == null);
        Connection conn = openConn(c);
        try {
            if (apresWhere == null) apresWhere = "";
            return CGenUtil.rechercherPageMax(e, colInt, valInt, numPage, apresWhere, nomColSomme, conn, npp);
        } finally {
            closeIfOwned(conn, owned);
        }
    }

    @Override
    public ResultatEtSomme getDataPageMaxSansRecap(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c, int npp) throws Exception {
        e.setMode("select");
        e.setUserEJBBean(this);
        boolean owned = (c == null);
        Connection conn = openConn(c);
        try {
            if (apresWhere == null) apresWhere = "";
            return CGenUtil.rechercherPageMaxSansRecap(e, colInt, valInt, numPage, apresWhere, nomColSomme, conn, npp);
        } finally {
            closeIfOwned(conn, owned);
        }
    }

    @Override
    public ResultatEtSomme getDataPageGroupe(ClassMAPTable e, String[] groupe, String[] sommeGroupe, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, String ordre, Connection c, int npp) throws Exception {
        e.setMode("select");
        e.setUserEJBBean(this);
        boolean owned = (c == null);
        Connection conn = openConn(c);
        try {
            if (apresWhere == null) apresWhere = "";
            return CGenUtil.rechercherPageGroupe(e, groupe, sommeGroupe, colInt, valInt, numPage, apresWhere, nomColSomme, ordre, conn, npp);
        } finally {
            closeIfOwned(conn, owned);
        }
    }

    @Override
    public ResultatEtSomme getDataPageGroupeMultiple(ClassMAPTable e, String[] groupe, String[] sommeGroupe, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, String ordre, Connection c, int npp) throws Exception {
        e.setMode("select");
        e.setUserEJBBean(this);
        boolean owned = (c == null);
        Connection conn = openConn(c);
        try {
            if (apresWhere == null) apresWhere = "";
            return CGenUtil.rechercherPageGroupeM(e, groupe, sommeGroupe, colInt, valInt, numPage, apresWhere, nomColSomme, ordre, conn, npp);
        } finally {
            closeIfOwned(conn, owned);
        }
    }

    @Override
    public ResultatEtSomme getDataPageGroupeMultiple(ClassMAPTable e, String[] groupe, String[] sommeGroupe, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, String ordre, Connection c, int npp, String count) throws Exception {
        return getDataPageGroupeMultiple(e, groupe, sommeGroupe, colInt, valInt, numPage, apresWhere, nomColSomme, ordre, c, npp);
    }

    /* ==================== CREATION ==================== */

    @Override
    public Object createObject(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = createObject(o, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object createObject(ClassMAPTable o, String action) throws Exception {
        return createObject(o);
    }

    @Override
    public Object createObject(ClassMAPTable o, Connection c) throws Exception {
        checkAuth("insert", o);
        return CreateObject.createObject(o, c, getUser(), this);
    }

    @Override
    public Object createObject(ClassMAPTable[] o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = createObjectMultiple(o, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    private Object[] createObjectMultiple(ClassMAPTable[] o, Connection c) throws Exception {
        Object[] res = new Object[o.length];
        for (int i = 0; i < o.length; i++) {
            res[i] = createObject(o[i], c);
        }
        return res;
    }

    @Override
    public Object createObjectMultiple(ClassMAPTable mere, String colonneMere, ClassMAPTable[] fille) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = createObjectMultiple(mere, colonneMere, fille, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object createObjectMultiple(ClassMAPTable mere, String colonneMere, ClassMAPTable[] fille, Connection c) throws Exception {
        checkAuth("insert", mere);
        String ref = refUser();
        mere.setUserEJBBean(this);
        if (mere instanceof ClassEtat) {
            mere.setValChamp("etat", Integer.valueOf(1));
            mere.setValChamp("iduser", ref);
        }
        mere.setMode("modif");

        if (mere instanceof ClassMere && fille != null && fille.length > 0 && fille[0] instanceof ClassFille) {
            ClassFille[] filles = new ClassFille[fille.length];
            for (int i = 0; i < fille.length; i++) {
                if (fille[i] instanceof ClassEtat) {
                    fille[i].setValChamp("etat", Integer.valueOf(1));
                    fille[i].setValChamp("iduser", ref);
                }
                fille[i].setUserEJBBean(this);
                fille[i].setMode("modif");
                filles[i] = (ClassFille) fille[i];
            }
            ((ClassMere) mere).setFille(filles);
            return mere.createObject(ref, c);
        }

        Object createdMere = mere.createObject(ref, c);
        String idMere = ((ClassMAPTable) createdMere).getTuppleID();
        if (fille != null) {
            for (int i = 0; i < fille.length; i++) {
                if (colonneMere != null && !colonneMere.isEmpty()) {
                    fille[i].setValChamp(colonneMere, idMere);
                }
                createObject(fille[i], c);
            }
        }
        return createdMere;
    }

    @Override
    public void createObjectFilleMultiple(String idMere, String colonneMere, ClassMAPTable[] fille) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            String ref = refUser();
            for (int i = 0; i < fille.length; i++) {
                if (colonneMere != null && !colonneMere.isEmpty()) {
                    fille[i].setValChamp(colonneMere, idMere);
                }
                if (fille[i] instanceof ClassEtat) {
                    fille[i].setValChamp("etat", Integer.valueOf(1));
                    fille[i].setValChamp("iduser", ref);
                }
                createObject(fille[i], c);
            }
            c.commit();
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    /* ==================== MODIFICATION ==================== */

    @Override
    public Object updateObject(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = updateObject(o, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object updateObject(ClassMAPTable o, Connection c) throws Exception {
        checkAuth("update", o);
        return UpdateObject.updateObject(o, c, getUser(), this);
    }

    @Override
    public Object updateObjectSimple(ClassMAPTable o) throws Exception {
        return updateObject(o);
    }

    @Override
    public Object updateObjectSimple(ClassMAPTable o, Connection c) throws Exception {
        return updateObject(o, c);
    }

    @Override
    public Object updateObjectMultiple(ClassMAPTable[] o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            for (int i = 0; i < o.length; i++) updateObject(o[i], c);
            c.commit();
            return o;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object updateObjectMultiple(ClassMAPTable mere, String colonneMere, ClassMAPTable[] fille) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = updateObjectMultiple(mere, colonneMere, fille, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object updateObjectMultiple(ClassMAPTable mere, String colonneMere, ClassMAPTable[] fille, Connection c) throws Exception {
        checkAuth("update", mere);
        ClassMere mereComplet = null;
        if (mere instanceof ClassMere) {
            ClassMAPTable charge = loadFull(mere, c);
            if (charge instanceof ClassEtat && ((ClassEtat) charge).getEtat() >= ConstanteEtat.getEtatValider()) {
                throw new Exception("Seul un objet à l'état créé peut être modifié.");
            }
            ClassMere mereChargee = (ClassMere) charge;
            if (mereChargee.getNomClasseFille() != null && !mereChargee.getNomClasseFille().trim().isEmpty()) {
                mereComplet = mereChargee;
                mereComplet.getFille(null, c, "");
            }
        }

        Object res = updateObject(mere, c);
        String idMere = ((ClassMAPTable) res).getTuppleID();
        if (mereComplet != null) {
            Set<String> conserves = new HashSet<String>();
            if (fille != null) {
                for (ClassMAPTable ligne : fille) {
                    if (ligne != null && ligne.getTuppleID() != null) conserves.add(ligne.getTuppleID());
                }
            }
            ClassFille[] existantes = mereComplet.getFille();
            if (existantes != null) {
                for (ClassFille ligne : existantes) {
                    if (!conserves.contains(ligne.getTuppleID())) deleteObject(ligne, c);
                }
            }
        }
        if (fille != null) {
            for (int i = 0; i < fille.length; i++) {
                ClassMAPTable f = fille[i];
                if (f == null) continue;
                String fid = f.getTuppleID();
                if (fid == null || fid.trim().isEmpty() || fid.equals("0")) {
                    if (colonneMere != null && !colonneMere.isEmpty()) f.setValChamp(colonneMere, idMere);
                    createObject(f, c);
                } else {
                    updateObject(f, c);
                }
            }
        }
        return res;
    }

    /* ==================== VALIDATION / ETATS ==================== */

    @Override
    public Object validerObject(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = validerObject(o, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object validerObject(ClassMAPTable o, Connection c) throws Exception {
        checkAuth("validate", o);
        return ValiderObject.validerObject(c, o, this, getUser());
    }

    @Override
    public int validerObjectMultiple(ClassEtat[] o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            for (int i = 0; i < o.length; i++) {
                validerObject(o[i], c);
            }
            c.commit();
            return 1;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object annulerObject(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = annulerObject(o, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object annulerObject(ClassMAPTable o, Connection c) throws Exception {
        checkAuth("update", o);
        ClassMAPTable full = loadFull(o, c);
        if (full instanceof ClassEtat) {
            ((ClassEtat) full).annuler(refUser(), c);
        }
        return full;
    }

    @Override
    public void annulerVisa(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            annulerVisa(o, c);
            c.commit();
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public void annulerVisa(ClassMAPTable o, Connection c) throws Exception {
        checkAuth("validate", o);
        ClassMAPTable full = loadFull(o, c);
        if (full instanceof ClassEtat) {
            ((ClassEtat) full).annulerValidation(refUser(), c);
        }
    }

    @Override
    public Object rejeterObject(ClassMAPTable o, ClassMAPTable mere) throws Exception {
        return updateObject(o);
    }

    @Override
    public Object cloturerObject(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            ClassMAPTable full = loadFull(o, c);
            Object res = full instanceof ClassEtat ? ((ClassEtat) full).cloturerObject(refUser(), c) : full;
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object payerObject(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            ClassMAPTable full = loadFull(o, c);
            Object res = full instanceof ClassEtat ? ((ClassEtat) full).payerObject(refUser(), c) : full;
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object finaliser(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = finaliser(o, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object finaliser(ClassMAPTable o, Connection c) throws Exception {
        return updateObject(o, c);
    }

    @Override
    public Object dupliquerObject(ClassMAPTable o, String mapFille, String nomColonneMere) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = dupliquerObject(o, mapFille, nomColonneMere, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object dupliquerObject(ClassMAPTable o, String mapFille, String nomColonneMere, Connection c) throws Exception {
        ClassMAPTable src = loadFull(o, c);
        ClassMAPTable copie = src.dupliquer(refUser(), c);
        copie.setUserEJBBean(this);
        return createObject(copie, c);
    }

    @Override
    public void changeState(ClassMAPTable o, String acte) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            ClassMAPTable full = loadFull(o, c);
            if (full instanceof ClassEtat) {
                ((ClassEtat) full).changeState(refUser(), acte, c);
            }
            c.commit();
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    /* ==================== SUPPRESSION ==================== */

    @Override
    public void deleteObject(ClassMAPTable o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            deleteObject(o, c);
            c.commit();
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public void deleteObject(ClassMAPTable o, Connection c) throws Exception {
        checkAuth("delete", o);
        ClassMAPTable full = loadFull(o, c);
        full.testDelete(c);
        if (full instanceof ClassMere) {
            ClassMere mere = (ClassMere) full;
            if (mere.getNomClasseFille() != null && !mere.getNomClasseFille().trim().isEmpty()) {
                mere.getFille(null, c, "");
                if (mere.getFille() != null) mere.deleteFille(mere.getFille(), refUser(), c);
            }
        }
        full.deleteToTableWithHisto(refUser(), c);
    }

    @Override
    public void deleteObjectMultiple(ClassMAPTable[] o) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            for (int i = 0; i < o.length; i++) deleteObject(o[i], c);
            c.commit();
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public void deleteObjetFille(ClassMAPTable o) throws Exception {
        deleteObject(o);
    }

    @Override
    public void deleteObjetFille(ClassMAPTable o, Connection conn) throws Exception {
        deleteObject(o, conn);
    }

    @Override
    public Object deleteObjectMultiple(ClassMAPTable mere, ClassMAPTable[] fille) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            Object res = deleteObjectMultiple(mere, fille, c);
            c.commit();
            return res;
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public Object deleteObjectMultiple(ClassMAPTable mere, ClassMAPTable[] fille, Connection c) throws Exception {
        if (mere instanceof ClassMere && fille != null) {
            ((ClassMere) mere).deleteFille(fille, refUser(), c);
        } else if (fille != null) {
            for (int i = 0; i < fille.length; i++) deleteObject(fille[i], c);
        }
        return mere;
    }

    @Override
    public void deleteUploadedPj(String nomtable, String id) throws Exception {
        // Le projet Commune ne gère pas de pièces jointes.
    }

    @Override
    public void updateEtat(ClassMAPTable e, int valeurEtat, String id) throws Exception {
        Connection c = null;
        try {
            c = openConn(null);
            updateEtat(e, valeurEtat, id, c);
            c.commit();
        } catch (Exception ex) {
            if (c != null) { try { c.rollback(); } catch (Exception ignored) { } }
            throw ex;
        } finally {
            closeIfOwned(c, true);
        }
    }

    @Override
    public void updateEtat(ClassMAPTable e, int valeurEtat, String id, Connection c) throws Exception {
        e.setValChamp("etat", Integer.valueOf(valeurEtat));
        e.setValChamp(e.getAttributIDName(), id);
        e.setUserEJBBean(this);
        e.updateToTableWithHisto(refUser(), c);
    }
}
