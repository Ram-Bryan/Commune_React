<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%
    String ctx = request.getContextPath();
    String base = ctx + "/pages/module.jsp?but=";
%>
<div class="sidebar-backdrop" id="sidebarBackdrop" aria-hidden="true"></div>
<aside class="sidebar" aria-label="Navigation principale">
    <nav>
        <section class="nav-section" aria-label="Vue d’ensemble">
            <h2 class="side-title">Vue d’ensemble</h2>
            <a href="<%=base%>commune/dashboard.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7"/></svg></span>Tableau de bord</a>
        </section>
        <section class="nav-section" aria-label="Territoire">
            <h2 class="side-title">Territoire</h2>
            <a href="<%=base%>commune/communes/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6"/></svg></span>Communes</a>
            <a href="<%=base%>commune/fokontany/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"/><circle cx="12" cy="9" r="2.3"/></svg></span>Fokontany</a>
            <a href="<%=base%>commune/logements/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/></svg></span>Logements</a>
        </section>
        <section class="nav-section" aria-label="Citoyens">
            <h2 class="side-title">Citoyens</h2>
            <a href="<%=base%>commune/personnes/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0M16 5.2a3.5 3.5 0 0 1 0 6.7M17 14a5.7 5.7 0 0 1 4.2 5.5"/></svg></span>Personnes</a>
            <a href="<%=base%>commune/sexes/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="9" cy="15" r="5"/><path d="M12.5 11.5 20 4m-5 0h5v5"/></svg></span>Sexes</a>
            <a href="<%=base%>commune/residences/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9l8-6 8 6v11M8 20v-6h8v6M8 10h.01M16 10h.01"/></svg></span>Résidences</a>
            <a href="<%=base%>commune/mariages/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 8.7c0 4.7-8.8 10-8.8 10S3.2 13.4 3.2 8.7A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 8.8 1.4Z"/></svg></span>Mariages</a>
        </section>
        <section class="nav-section" aria-label="Actes administratifs">
            <h2 class="side-title">Actes administratifs</h2>
            <a href="<%=base%>commune/actes/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h7"/></svg></span>Actes</a>
            <a href="<%=base%>commune/actepersonnes/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a6 6 0 0 1 12 0M16 8h6M19 5v6M17 15h4M17 19h4"/></svg></span>Personnes liées aux actes</a>
            <a href="<%=base%>commune/typeactes/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16M4 12h16M4 19h10"/><circle cx="19" cy="19" r="2"/></svg></span>Types d’actes</a>
            <a href="<%=base%>commune/typeactechamps/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg></span>Champs des types d’actes</a>
            <a href="<%=base%>commune/typeactecessaires/liste.jsp"><span class="nav-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10v5H7zM4 16h6v5H4zM14 16h6v5h-6zM12 8v4m-5 4v-2h10v2"/></svg></span>Types requis</a>
        </section>
    </nav>
    <div class="sidebar-bottom"><strong>Gestion communale</strong><span>Registres et actes administratifs</span></div>
</aside>
