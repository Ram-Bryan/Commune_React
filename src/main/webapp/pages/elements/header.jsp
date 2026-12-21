<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB" %>
<%@ page import="historique.MapUtilisateur" %>
<%
    UserEJB ue = null;
    Object sessionU = session.getAttribute("u");
    if (sessionU instanceof UserEJB) ue = (UserEJB) sessionU;
    MapUtilisateur mu = null;
    if (ue != null) {
        try { mu = ue.getUser(); } catch (Exception ignored) { }
    }
    String loginUser = mu == null || mu.getLoginuser() == null ? "Utilisateur" : mu.getLoginuser();
    String initial = loginUser.trim().isEmpty() ? "U" : loginUser.substring(0, 1).toUpperCase();
    String ctx = request.getContextPath();
%>
<header class="main-header">
    <div class="header-leading">
        <button class="header-toggle" type="button" aria-label="Ouvrir le menu" aria-expanded="false" data-sidebar-toggle>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
        <a class="brand" href="<%=ctx%>/pages/module.jsp?but=commune/actes/liste.jsp">
            <span class="brand-mark" aria-hidden="true">
                <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6M8 10h.01M12 10h.01M16 10h.01"/></svg>
            </span>
            <span class="brand-copy"><span class="brand-name">Commune</span><span class="brand-caption">Administration locale</span></span>
        </a>
    </div>
    <div class="header-context"><strong>Espace de gestion</strong><span>Actes, personnes et territoire</span></div>
    <div class="user-zone">
        <span class="user-avatar" aria-hidden="true"><%=initial%></span>
        <span class="user-meta"><strong><%=loginUser%></strong><span>Compte connecté</span></span>
        <a class="logout-link" href="<%=ctx%>/pages/deconnexion.jsp" aria-label="Déconnexion">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg>
            <span>Déconnexion</span>
        </a>
    </div>
</header>
