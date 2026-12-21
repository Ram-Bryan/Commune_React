<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB" %>
<%@ page import="historique.MapUtilisateur" %>
<%
    UserEJB ue = null;
    Object sessionU = session.getAttribute("u");
    if (sessionU instanceof UserEJB) {
        ue = (UserEJB) sessionU;
    }
    MapUtilisateur mu = null;
    if (ue != null) {
        try {
            mu = ue.getUser();
        } catch (Exception ignored) {
        }
    }
    String loginUser = mu == null ? "" : mu.getLoginuser();
    String ctx = request.getContextPath();
%>
<header class="main-header">
    <a class="brand" href="<%=ctx%>/pages/module.jsp?but=commune/actes/liste.jsp">Commune</a>
    <div class="user-zone">
        <span><%=loginUser%></span>
        <a href="<%=ctx%>/pages/deconnexion.jsp">D&eacute;connexion</a>
    </div>
</header>
