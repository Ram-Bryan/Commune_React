package user;

import bean.ClassEtat;
import bean.ClassMAPTable;
import bean.ResultatEtSomme;
import bean.ValidationException;
import commune.Personne;
import commune.Residence;
import historique.MapUtilisateur;
import historique.MapUtilisateurServiceDirection;
import java.sql.Connection;
import java.sql.Date;
import java.util.HashMap;
import java.util.Map;
import javax.servlet.http.HttpServletRequest;
import utilisateur.ActionRole;

/**
 * Interface du bean de session utilisateur APJ.
 */
public interface UserEJB {
    String getLangue() throws Exception;
    void setLangue(String langue) throws Exception;
    Map<String, String> getMapTraduction() throws Exception;
    void setMapTraduction(Map<String, String> mapTraduction) throws Exception;
    String getTraduction(String mot) throws Exception;

    ActionRole[] getActionRole();
    void setActionRole(ActionRole[] actionRoles);

    MapUtilisateur getUser();
    MapUtilisateurServiceDirection getU();
    void setU(MapUtilisateurServiceDirection u);
    MapUtilisateur getuVue();
    void setuVue(MapUtilisateur uVue);

    String getHome_page();
    void setHome_page(String homePage);
    String getHomePageUrl() throws Exception;
    void setHomePageUrl(String url) throws Exception;
    String getType();
    void setType(String type);

    String getAddrIp();
    void setAddrIp(String addrIp);
    ValidationException getValidation();
    void setValidation(ValidationException validation);
    HashMap<String, String> getMapAutoComplete();
    void setMapAutoComplete(HashMap<String, String> map);

    void testLogin(String user, String pass, String interim, String service) throws Exception;
    boolean isSuperUser();
    void ejbRemove();

    Object[] getData(ClassMAPTable e, String req, Connection c) throws Exception;
    Object[] getData(ClassMAPTable e, String[] colInt, String[] valInt, Connection c, String apresWhere) throws Exception;
    ClassMAPTable[] getDataPage(ClassMAPTable e, String requete, Connection c) throws Exception;
    ResultatEtSomme getDataPage(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c) throws Exception;
    ResultatEtSomme getDataPage(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c, int npp) throws Exception;
    ResultatEtSomme getDataPageMax(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c) throws Exception;
    ResultatEtSomme getDataPageMax(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c, int npp) throws Exception;
    ResultatEtSomme getDataPageMaxSansRecap(ClassMAPTable e, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, Connection c, int npp) throws Exception;
    ResultatEtSomme getDataPageGroupe(ClassMAPTable e, String[] groupe, String[] sommeGroupe, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, String ordre, Connection c, int npp) throws Exception;
    ResultatEtSomme getDataPageGroupeMultiple(ClassMAPTable e, String[] groupe, String[] sommeGroupe, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, String ordre, Connection c, int npp) throws Exception;
    ResultatEtSomme getDataPageGroupeMultiple(ClassMAPTable e, String[] groupe, String[] sommeGroupe, String[] colInt, String[] valInt, int numPage, String apresWhere, String[] nomColSomme, String ordre, Connection c, int npp, String count) throws Exception;

    Object createObject(ClassMAPTable o) throws Exception;
    Object createObject(ClassMAPTable o, String action) throws Exception;
    Object createObject(ClassMAPTable o, Connection c) throws Exception;
    Object createObject(ClassMAPTable[] o) throws Exception;
    Personne createPersonneComplete(Personne personne, Residence reprise, boolean acteNaissance,
            String idCommune, String idDemandeur, Date dateActe) throws Exception;
    String exporterGeoJson(String niveau, String idParent) throws Exception;
    void enregistrerGeoJson(String niveau, String id, String geoJson) throws Exception;
    Object createObjectMultiple(ClassMAPTable mere, String colonneMere, ClassMAPTable[] fille) throws Exception;
    Object createObjectMultiple(ClassMAPTable mere, String colonneMere, ClassMAPTable[] fille, Connection c) throws Exception;
    void createObjectFilleMultiple(String idMere, String colonneMere, ClassMAPTable[] fille) throws Exception;

    Object updateObject(ClassMAPTable o) throws Exception;
    Object updateObject(ClassMAPTable o, Connection c) throws Exception;
    Object updateObjectSimple(ClassMAPTable o) throws Exception;
    Object updateObjectSimple(ClassMAPTable o, Connection c) throws Exception;
    Object updateObjectMultiple(ClassMAPTable[] o) throws Exception;
    Object updateObjectMultiple(ClassMAPTable mere, String colonneMere, ClassMAPTable[] fille) throws Exception;
    Object updateObjectMultiple(ClassMAPTable mere, String colonneMere, ClassMAPTable[] fille, Connection c) throws Exception;

    Object validerObject(ClassMAPTable o) throws Exception;
    Object validerObject(ClassMAPTable o, Connection c) throws Exception;
    int validerObjectMultiple(ClassEtat[] o) throws Exception;
    Object annulerObject(ClassMAPTable o) throws Exception;
    Object annulerObject(ClassMAPTable o, Connection c) throws Exception;
    void annulerVisa(ClassMAPTable o) throws Exception;
    void annulerVisa(ClassMAPTable o, Connection c) throws Exception;
    Object rejeterObject(ClassMAPTable o, ClassMAPTable mere) throws Exception;
    Object cloturerObject(ClassMAPTable o) throws Exception;
    Object payerObject(ClassMAPTable o) throws Exception;
    Object finaliser(ClassMAPTable o) throws Exception;
    Object finaliser(ClassMAPTable o, Connection c) throws Exception;
    Object dupliquerObject(ClassMAPTable o, String mapFille, String nomColonneMere) throws Exception;
    Object dupliquerObject(ClassMAPTable o, String mapFille, String nomColonneMere, Connection c) throws Exception;
    void changeState(ClassMAPTable o, String acte) throws Exception;

    void deleteObject(ClassMAPTable o) throws Exception;
    void deleteObject(ClassMAPTable o, Connection c) throws Exception;
    void deleteObjectMultiple(ClassMAPTable[] o) throws Exception;
    void deleteObjetFille(ClassMAPTable o) throws Exception;
    void deleteObjetFille(ClassMAPTable o, Connection conn) throws Exception;
    Object deleteObjectMultiple(ClassMAPTable mere, ClassMAPTable[] fille) throws Exception;
    Object deleteObjectMultiple(ClassMAPTable mere, ClassMAPTable[] fille, Connection c) throws Exception;
    void deleteUploadedPj(String nomtable, String id) throws Exception;

    void updateEtat(ClassMAPTable e, int valeurEtat, String id) throws Exception;
    void updateEtat(ClassMAPTable e, int valeurEtat, String id, Connection c) throws Exception;
    void setIdDirection(String idDirection);
    String getIdDirection();
}
