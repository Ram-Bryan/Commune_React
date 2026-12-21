<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%
    String ctx = request.getContextPath();
    String base = ctx + "/pages/module.jsp?but=";
%>
<aside class="sidebar">
    <div class="side-title">G&eacute;ographie</div>
    <a href="<%=base%>commune/communes/liste.jsp">Communes</a>
    <a href="<%=base%>commune/fokontany/liste.jsp">Fokontany</a>
    <a href="<%=base%>commune/logements/liste.jsp">Logements</a>

    <div class="side-title">Personnes</div>
    <a href="<%=base%>commune/personnes/liste.jsp">Personnes</a>
    <a href="<%=base%>commune/sexes/liste.jsp">Sexes</a>
    <a href="<%=base%>commune/residences/liste.jsp">R&eacute;sidences</a>
    <a href="<%=base%>commune/mariages/liste.jsp">Mariages</a>

    <div class="side-title">Actes</div>
    <a href="<%=base%>commune/actes/liste.jsp">Actes</a>
    <a href="<%=base%>commune/actepersonnes/liste.jsp">Actes - Personnes</a>
    <a href="<%=base%>commune/typeactes/liste.jsp">Types d'actes</a>
    <a href="<%=base%>commune/typeactechamps/liste.jsp">Champs type d'acte</a>
    <a href="<%=base%>commune/typeactenecessaires/liste.jsp">Types n&eacute;cessaires</a>
</aside>
