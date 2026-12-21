<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB" %>
<%@ page import="user.UserEJBBean" %>
<%@ page import="historique.MapUtilisateur" %>
<%
    try {
        String username = request.getParameter("identifiant");
        String pwd = request.getParameter("passe");
        if (username == null || username.trim().isEmpty() || pwd == null || pwd.isEmpty()) {
            throw new Exception("Identifiant et mot de passe obligatoires");
        }
        UserEJBBean u = new UserEJBBean();
        u.testLogin(username, pwd, request.getParameter("interim"), request.getParameter("service"));
        String langue = request.getParameter("langue");
        if (langue == null || langue.trim().isEmpty()) {
            langue = "fr";
        }
        u.setLangue(langue);
        session.setAttribute("langue", langue);
        session.setAttribute("lang", langue);
        session.setMaxInactiveInterval(216000);
        session.setAttribute("u", u);
        MapUtilisateur ut = u.getUser();
        session.setAttribute("lien", "module.jsp");
        session.setAttribute("menu", "commune");

        String destination = "module.jsp?but=commune/actes/liste.jsp";
        Object pageName = session.getAttribute("pageName");
        if (pageName != null) {
            String p = String.valueOf(pageName).trim();
            if (!p.isEmpty() && !p.equalsIgnoreCase("index.jsp") && !p.equalsIgnoreCase("testLogin.jsp")
                    && !p.equalsIgnoreCase("module.jsp")) {
                String qs = request.getQueryString();
                destination = "module.jsp?but=" + p + (qs == null || qs.isEmpty() ? "" : "&" + qs);
            }
        }
        session.removeAttribute("pageName");
%>
<script language="JavaScript">
    document.location.replace("<%=destination%>");
</script>
<%
    } catch (Exception e) {
        String msg = e.getMessage() == null ? "Erreur de connexion" : e.getMessage();
        msg = msg.replace("\\", "\\\\").replace("'", "\\'").replace("\r", " ").replace("\n", " ");
%>
<script language="JavaScript">
    alert('<%=msg%>');
    history.back();
</script>
<%
    }
%>
