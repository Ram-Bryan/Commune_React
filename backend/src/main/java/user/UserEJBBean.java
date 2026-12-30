package user;

import bean.CGenUtil;
import bean.ClassEtat;
import bean.ClassFille;
import bean.ClassMAPTable;
import bean.ClassMere;
import bean.ResultatEtSomme;
import bean.ValidationException;
import constante.ConstanteEtat;
import historique.MapHistorique;
import historique.MapUtilisateur;
import historique.MapUtilisateurServiceDirection;
import historique.UtilisateurUtil;
import java.sql.Connection;
import java.util.ArrayList;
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
    private String home_page = "";
    private String homePageUrl = "";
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

    /**
     * Indique si l'utilisateur connecté peut exécuter une action sur un objet.
     * Ne lève pas d'exception d'autorisation : retourne {@code false} en cas de refus.
     */
    public boolean estAutorise(String action, ClassMAPTable o) {
        if (uVue == null) return true;
        ActionRole[] roles = getActionRole();
        if (roles == null || roles.length == 0) return true;
        try {
            return ActionRole.estAutorise(roles, uVue, action, o);
        } catch (Exception e) {
            return false;
        }
    }

    private void checkAuth(String action, ClassMAPTable o) throws Exception {
        if (!estAutorise(action, o)) {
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
            for (int i = 0; i < filles.length; i++) {
                if (filles[i] == null) {
                    continue;
                }
                try {
                    filles[i].controler(c);
                } catch (Exception e) {
                    throw new ErreurLigneDetail(filles[i], e);
                }
            }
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

        String idMere = mere.getTuppleID();
        if (mere instanceof ClassMere) {
            ArrayList<ClassFille> lieu = new ArrayList<ClassFille>();
            if (fille != null) {
                for (int i = 0; i < fille.length; i++) {
                    ClassMAPTable f = fille[i];
                    if (!(f instanceof ClassFille)) {
                        continue;
                    }
                    ClassFille ff = (ClassFille) f;
                    if (colonneMere != null && !colonneMere.isEmpty()) {
                        ff.setValChamp(colonneMere, idMere);
                    }
                    lieu.add(ff);
                }
            }
            ((ClassMere) mere).setFille(lieu.toArray(new ClassFille[lieu.size()]));
        }

        // Les lignes retirées sont supprimées dans la transaction avant de
        // valider les lignes proposées : ainsi une ligne remplacée par une
        // autre portant la même personne n'entre pas en conflit avec la ligne
        // en cours de suppression. Toute erreur ultérieure annule la
        // transaction et restaure les suppressions.
        if (mereComplet != null) {
            Set<String> conserves = new HashSet<String>();
            if (fille != null) {
                for (int i = 0; i < fille.length; i++) {
                    ClassMAPTable ligne = fille[i];
                    if (ligne != null && ligne.getTuppleID() != null) {
                        conserves.add(ligne.getTuppleID());
                    }
                }
            }
            ClassFille[] existantes = mereComplet.getFille();
            if (existantes != null) {
                for (int i = 0; i < existantes.length; i++) {
                    ClassFille ligne = existantes[i];
                    if (conserves.contains(ligne.getTuppleID())) {
                        continue;
                    }
                    try {
                        deleteObject(ligne, c);
                    } catch (AuthException e) {
                        throw e;
                    } catch (Exception e) {
                        throw new ErreurLigneDetail(ligne, e);
                    }
                }
            }
        }

        // Valider chaque ligne avant le parent permet d'associer une erreur
        // de ligne à son index dans lignesAjoutees/lignesModifiees.
        if (mere instanceof ClassMere && fille != null) {
            for (int i = 0; i < fille.length; i++) {
                ClassMAPTable f = fille[i];
                if (!(f instanceof ClassFille)) {
                    continue;
                }
                try {
                    ((ClassFille) f).controler(c);
                } catch (Exception e) {
                    throw new ErreurLigneDetail(f, e);
                }
            }
        }

        // Le contrôle du parent doit voir les lignes proposées (nombre de
        // personnes, unicité, etc.) avant toute écriture, sans appeler
        // controlerUpdate qui est réservé au visa.
        mere.controler(c);

        Object res = updateObject(mere, c);
        if (fille != null) {
            for (int i = 0; i < fille.length; i++) {
                ClassMAPTable f = fille[i];
                if (f == null) continue;
                String fid = f.getTuppleID();
                try {
                    if (fid == null || fid.trim().isEmpty() || fid.equals("0")) {
                        if (colonneMere != null && !colonneMere.isEmpty()) f.setValChamp(colonneMere, idMere);
                        createObject(f, c);
                    } else {
                        updateObject(f, c);
                    }
                } catch (AuthException e) {
                    throw e;
                } catch (Exception e) {
                    throw new ErreurLigneDetail(f, e);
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
            ((ClassEtat) full).annulerObject(refUser(), c);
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
        supprimerObjetAvecHisto(full, refUser(), c);
    }

    /** Supprime un objet et ses filles dans la transaction fournie, sans commit interne. */
    private void supprimerObjetAvecHisto(ClassMAPTable objet, String refUser, Connection c)
            throws Exception {
        if (objet == null) {
            return;
        }
        objet.controlerDelete(c);
        if (objet instanceof ClassMere) {
            ClassMere mere = (ClassMere) objet;
            String nomClasseFille = mere.getNomClasseFille();
            if (nomClasseFille != null && !nomClasseFille.trim().isEmpty()) {
                mere.getFille(null, c, "");
                ClassFille[] filles = mere.getFille();
                if (filles != null) {
                    for (int i = 0; i < filles.length; i++) {
                        supprimerObjetAvecHisto(filles[i], refUser, c);
                    }
                }
            }
        }
        String temps = refUser;
        String utilisateur = refUser;
        if (utilisateur != null && utilisateur.contains("/")) {
            utilisateur = utilisateur.substring(0, utilisateur.indexOf('/'));
        }
        MapHistorique histo = new MapHistorique(
                objet.getNomTable(), "Suppression par " + temps, utilisateur,
                objet.getTuppleID(), c);
        histo.setObjet(objet.getClassName());
        String id = String.valueOf(objet.getTuppleID()).replace("'", "''");
        String where = objet.getAttributIDName() + " = '" + id + "'";
        // deleteToTable(where, c) exécute bien le DELETE sans commit, mais le
        // framework retourne toujours 0 (retour dans le bloc finally). Une
        // exception SQL remonte; sinon l'objet préalablement chargé est supprimé.
        objet.deleteToTable(where, c);
        histo.insertToTable(c);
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
        checkAuth("delete", mere);
        ClassMAPTable full = loadFull(mere, c);
        full.testDelete(c);
        if (full instanceof ClassMere) {
            ClassMere mereComplet = (ClassMere) full;
            if (mereComplet.getEtat() >= ConstanteEtat.getEtatValider()) {
                throw new Exception("Objet deja viser non modifiable");
            }
        }
        if (fille != null) {
            for (int i = 0; i < fille.length; i++) {
                if (fille[i] != null) {
                    deleteObject(fille[i], c);
                }
            }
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
