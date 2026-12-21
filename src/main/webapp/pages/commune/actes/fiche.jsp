<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="affichage.PageConsulte" %><%@ page import="commune.Acte" %><%@ page import="user.UserEJB" %>
<% try { UserEJB u=(UserEJB)session.getAttribute("u"); String lien=(String)session.getAttribute("lien"); PageConsulte pc=new PageConsulte(new Acte(),request,u); pc.setTitre("Fiche actes"); String id=pc.getBase().getTuppleID(); %>
<div class="content-wrapper"><h1><a href="<%=lien%>?but=commune/actes/liste.jsp">Retour</a> <%=pc.getTitre()%></h1><%=pc.getHtml()%><p><a href="<%=lien%>?but=commune/actes/saisie.jsp&acte=update&id=<%=id%>">Modifier</a> <a href="<%=lien%>?but=apresTarif.jsp&acte=delete&classe=commune.Acte&nomtable=acte&id=<%=id%>&bute=commune/actes/liste.jsp">Supprimer</a></p></div>
<% } catch(Exception e) { e.printStackTrace(); %><script>alert('<%=e.getMessage()%>'); history.back();</script><% } %>
