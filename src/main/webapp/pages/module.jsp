<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB" %>
<%@ page import="utilitaire.*" %>
<%
    String but = (String) request.getParameter("but");
    if (but == null || but.trim().isEmpty()) {
        but = "commune/actes/liste.jsp";
    }
    String langue = request.getParameter("langue");
    if (langue != null && !langue.trim().isEmpty()) {
        session.setAttribute("langue", langue);
        session.setAttribute("lang", langue);
    }
%>
<%@ include file="security-login.jsp" %>
<%
    if (session.getAttribute("u") == null) {
        return;
    }
    session.setAttribute("lien", "module.jsp");
    UserEJB user = (UserEJB) session.getAttribute("u");
%>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Commune - Gestion</title>
    <jsp:include page="elements/css.jsp"/>
</head>
<body>
<div class="wrapper">
    <jsp:include page="elements/header.jsp"/>
    <jsp:include page="elements/menu/module.jsp"/>
    <main id="butjsp">
        <%
            try {
        %>
        <jsp:include page="<%=but%>"/>
        <%
            } catch (Exception e) {
                String msg = e.getMessage() == null ? "Erreur d'affichage" : e.getMessage();
                msg = msg.replace("\\", "\\\\").replace("'", "\\'").replace("\r", " ").replace("\n", " ");
        %>
        <div class="content-wrapper">
            <div class="alert"><%=msg%></div>
        </div>
        <script language="JavaScript">
            alert('<%=msg%>');
        </script>
        <%
            }
        %>
    </main>
    <jsp:include page="elements/footer.jsp"/>
</div>
<jsp:include page="elements/js.jsp"/>
</body>
</html>
