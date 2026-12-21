<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB,bean.ClassMAPTable,affichage.PageInsertMultiple,affichage.PageUpdateMultiple,affichage.Page,java.net.URLEncoder" %>
<%
try {
    UserEJB u=(UserEJB)session.getAttribute("u"); if(u==null) throw new Exception("Session utilisateur absente");
    String action=request.getParameter("acte"), className=request.getParameter("classe"), childName=request.getParameter("classefille");
    String table=request.getParameter("nomtable"), link=request.getParameter("bute"), motherCol=request.getParameter("colonneMere");
    if(action==null||className==null||childName==null) throw new Exception("Paramètres de saisie multiple manquants");
    String[] ids=request.getParameterValues("ids"); int rows=0; try { rows=Integer.parseInt(request.getParameter("nombreLigne")); } catch(Exception ignored) {}
    ClassMAPTable mother=(ClassMAPTable)Class.forName(className).newInstance(), child=(ClassMAPTable)Class.forName(childName).newInstance();
    if(table!=null&&!table.trim().isEmpty()) { mother.setNomTable(table); child.setNomTable(table); }
    String id=request.getParameter("id"), idMother=request.getParameter("idMere");
    if("insert".equalsIgnoreCase(action) && id!=null && !id.trim().isEmpty()) action="updateInsert";
    if("insert".equalsIgnoreCase(action)) {
        PageInsertMultiple p=new PageInsertMultiple(mother,child,request,rows,ids);
        ClassMAPTable m=p.getObjectAvecValeur(); ClassMAPTable[] c=p.getObjectFilleAvecValeur();
        ClassMAPTable saved=(ClassMAPTable)u.createObjectMultiple(m,motherCol,c); if(saved!=null) id=saved.getTuppleID();
    } else if("updateInsert".equalsIgnoreCase(action)||"updateSansControle".equalsIgnoreCase(action)) {
        PageUpdateMultiple p=new PageUpdateMultiple(mother,child,request,rows,ids);
        ClassMAPTable m=p.getObjectAvecValeur(); ClassMAPTable[] c=(ids==null||ids.length==0)?new ClassMAPTable[0]:p.getObjectFilleAvecValeurSansControle();
        ClassMAPTable saved=(ClassMAPTable)u.updateObjectMultiple(m,motherCol,c); if(saved!=null) id=saved.getTuppleID();
    } else if("delete".equalsIgnoreCase(action)) { mother.setValChamp(mother.getAttributIDName(),id); u.deleteObject(mother);
    } else if("deleteFille".equalsIgnoreCase(action)) {
        if(ids!=null&&ids.length>0) { ClassMAPTable[] c=new ClassMAPTable[ids.length]; for(int i=0;i<ids.length;i++){ c[i]=(ClassMAPTable)Class.forName(childName).newInstance(); c[i].setValChamp(c[i].getAttributIDName(),ids[i]); } u.deleteObjectMultiple(c); }
    } else if("valider".equalsIgnoreCase(action)) { mother.setValChamp(mother.getAttributIDName(),id); ClassMAPTable saved=(ClassMAPTable)u.validerObject(mother); if(saved!=null)id=saved.getTuppleID();
    } else if("annuler".equalsIgnoreCase(action)) { mother.setValChamp(mother.getAttributIDName(),id);u.annulerObject(mother);
    } else if("annulerVisa".equalsIgnoreCase(action)) { mother.setValChamp(mother.getAttributIDName(),id);u.annulerVisa(mother);
    } else if("finaliser".equalsIgnoreCase(action)) { mother.setValChamp(mother.getAttributIDName(),id);u.finaliser(mother);
    } else throw new Exception("Action multiple non prise en charge: "+action);
    if(link==null||link.trim().isEmpty()) link="commune/actes/liste.jsp";
    String url=(String)session.getAttribute("lien"); if(url==null)url="module.jsp";
%><script>window.location.replace('<%=url%>?but=<%=link%><%=id==null?"":"&id="+URLEncoder.encode(id,"UTF-8")%>');</script><%
} catch(Exception e) { String m=e.getMessage()==null?e.toString():e.getMessage(); m=m.replace("\\","\\\\").replace("'","\\'").replace("\r"," ").replace("\n"," "); %><script>alert('<%=m%>');history.back();</script><% }
%>
