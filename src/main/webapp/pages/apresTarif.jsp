<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB,bean.ClassMAPTable,affichage.PageInsert,affichage.Page,java.net.URLEncoder" %>
<%
try {
    UserEJB u=(UserEJB)session.getAttribute("u");
    if(u==null) throw new Exception("Session utilisateur absente");
    String action=request.getParameter("acte"), className=request.getParameter("classe"), table=request.getParameter("nomtable");
    String dest=request.getParameter("bute"); if(dest==null||dest.trim().isEmpty()) dest="commune/communes/liste.jsp";
    String id=request.getParameter("id"), value="";
    if(action==null||className==null||className.trim().isEmpty()) throw new Exception("Action ou classe manquante");
    ClassMAPTable obj=(ClassMAPTable)Class.forName(className).newInstance();
    if(table!=null&&!table.trim().isEmpty()&&!"null".equalsIgnoreCase(table)) obj.setNomTable(table);
    String idName=obj.getAttributIDName();
    if("insert".equalsIgnoreCase(action)) {
        String submitted=request.getParameter(idName);
        PageInsert pi=new PageInsert(obj,request);
        ClassMAPTable data=pi.getObjectAvecValeur();
        if(table!=null&&!table.trim().isEmpty()) data.setNomTable(table);
        if(submitted!=null&&!submitted.trim().isEmpty()) { u.updateObject(data); id=submitted; }
        else { ClassMAPTable saved=(ClassMAPTable)u.createObject(data); if(saved!=null) id=saved.getTuppleID(); }
    } else if("update".equalsIgnoreCase(action)) {
        Page p=new Page(obj,request); ClassMAPTable data=p.getObjectAvecValeur();
        if(table!=null&&!table.trim().isEmpty()) data.setNomTable(table); u.updateObject(data); id=data.getTuppleID();
    } else if("delete".equalsIgnoreCase(action)||"deleteFille".equalsIgnoreCase(action)) {
        obj.setValChamp(idName,id); if("deleteFille".equalsIgnoreCase(action)) u.deleteObjetFille(obj); else u.deleteObject(obj);
    } else if("valider".equalsIgnoreCase(action)) {
        obj.setValChamp(idName,id); ClassMAPTable saved=(ClassMAPTable)u.validerObject(obj); if(saved!=null) id=saved.getTuppleID();
    } else if("annuler".equalsIgnoreCase(action)) { obj.setValChamp(idName,id); u.annulerObject(obj);
    } else if("annulerVisa".equalsIgnoreCase(action)) { obj.setValChamp(idName,id); u.annulerVisa(obj);
    } else if("finaliser".equalsIgnoreCase(action)) { obj.setValChamp(idName,id); u.finaliser(obj);
    } else throw new Exception("Action CRUD non prise en charge: "+action);
    String url=(String)session.getAttribute("lien"); if(url==null||url.trim().isEmpty()) url="module.jsp";
    response.setContentType("text/html;charset=UTF-8");
%><script>window.location.replace('<%=url%>?but=<%=dest%><%=id==null?"":"&id="+URLEncoder.encode(id,"UTF-8")%>');</script><%
} catch(Exception e) { response.setContentType("text/html;charset=UTF-8"); String m=e.getMessage()==null?e.toString():e.getMessage(); m=m.replace("\\","\\\\").replace("'","\\'").replace("\r"," ").replace("\n"," "); %><script>alert('<%=m%>');history.back();</script><% }
%>
