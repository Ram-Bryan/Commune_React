<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="commune.DashboardLib" %>
<%@ page import="java.time.LocalDate" %>
<%@ page import="java.time.format.DateTimeFormatter" %>
<%@ page import="java.sql.Date" %>
<%@ page import="java.math.BigDecimal" %>
<%@ page import="java.text.DecimalFormat" %>
<%@ page import="java.text.DecimalFormatSymbols" %>
<%@ page import="java.util.Locale" %>
<%@ page import="org.apache.commons.lang3.StringEscapeUtils" %>
<%!
    private String montantDashboard(BigDecimal montant) {
        DecimalFormat format = new DecimalFormat("#,##0.##", DecimalFormatSymbols.getInstance(Locale.FRANCE));
        return format.format(montant == null ? BigDecimal.ZERO : montant) + " Ar";
    }
    private String montantDashboard(double montant) {
        return montantDashboard(BigDecimal.valueOf(montant));
    }
    private int largeurDashboard(BigDecimal montant, BigDecimal max) {
        if (montant == null || max == null || max.signum() <= 0) return 0;
        return Math.max(2, Math.min(100, montant.multiply(new BigDecimal("100")).divide(max, 0, java.math.RoundingMode.HALF_UP).intValue()));
    }
%>
<%
    LocalDate aujourdHui = LocalDate.now();
    LocalDate debutLocal = aujourdHui.withDayOfMonth(1);
    LocalDate finLocal = aujourdHui;
    String debutValeur = request.getParameter("dateDebut");
    String finValeur = request.getParameter("dateFin");
    String erreur = null;
    try {
        if (debutValeur != null && !debutValeur.trim().isEmpty()) debutLocal = LocalDate.parse(debutValeur);
        if (finValeur != null && !finValeur.trim().isEmpty()) finLocal = LocalDate.parse(finValeur);
        if (debutLocal.isAfter(finLocal)) erreur = "La date de début doit précéder ou égaler la date de fin.";
    } catch (Exception e) {
        erreur = "Les dates saisies ne sont pas valides.";
    }

    DashboardLib donnees = null;
    if (erreur == null) {
        donnees = new DashboardLib().charger(null, Date.valueOf(debutLocal), Date.valueOf(finLocal), "DESC");
    }
    DateTimeFormatter dateAffichee = DateTimeFormatter.ofPattern("dd/MM/yyyy", Locale.FRENCH);
    BigDecimal maxJour = BigDecimal.ZERO;
    BigDecimal maxCommune = BigDecimal.ZERO;
    long communesContributrices = 0;
    if (donnees != null) {
        for (DashboardLib ligne : donnees.getParJour()) {
            BigDecimal montant = BigDecimal.valueOf(ligne.getMontant());
            if (montant.compareTo(maxJour) > 0) maxJour = montant;
        }
        if (!donnees.getParCommune().isEmpty()) maxCommune = BigDecimal.valueOf(donnees.getParCommune().get(0).getMontant());
        for (DashboardLib commune : donnees.getParCommune()) {
            if (commune.getMontant() > 0) communesContributrices++;
        }
    }
%>
<div class="content-wrapper dashboard-page">
    <section class="dashboard-heading">
        <div>
            <p class="dashboard-eyebrow">Vue d’ensemble</p>
            <h1>Tableau de bord</h1>
            <p class="dashboard-subtitle">Suivi des recettes issues des actes visés.</p>
        </div>
        <form class="dashboard-period" method="get" action="<%= (String) session.getAttribute("lien") %>">
            <input type="hidden" name="but" value="commune/dashboard.jsp">
            <label>
                <span>Du</span>
                <input type="date" name="dateDebut" value="<%= debutLocal %>" required>
            </label>
            <span class="period-separator" aria-hidden="true">—</span>
            <label>
                <span>Au</span>
                <input type="date" name="dateFin" value="<%= finLocal %>" required>
            </label>
            <button class="btn btn-primary" type="submit">Actualiser</button>
        </form>
    </section>

    <% if (erreur != null) { %>
        <div class="alert dashboard-error"><%= StringEscapeUtils.escapeHtml4(erreur) %></div>
    <% } else { %>
        <div class="dashboard-range-note">
            Période du <strong><%= debutLocal.format(dateAffichee) %></strong> au <strong><%= finLocal.format(dateAffichee) %></strong>
            <span>· actes visés uniquement</span>
        </div>

        <section class="dashboard-kpis" aria-label="Indicateurs de recettes">
            <article class="dashboard-kpi dashboard-kpi-primary">
                <div class="dashboard-kpi-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5m0 14h17M8 15l3-4 3 2 5-7"/></svg>
                </div>
                <div><span class="dashboard-kpi-label">Recettes encaissées</span><strong><%= montantDashboard(donnees.getTotalMontant()) %></strong><small>Sur la période sélectionnée</small></div>
            </article>
            <article class="dashboard-kpi">
                <div class="dashboard-kpi-icon dashboard-kpi-icon-teal" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h8l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M15 3v6h5M9 14h7M9 17h5"/></svg>
                </div>
                <div><span class="dashboard-kpi-label">Actes visés</span><strong><%= donnees.getTotalActes() %></strong><small>Nombre d’actes validés</small></div>
            </article>
            <article class="dashboard-kpi">
                <div class="dashboard-kpi-icon dashboard-kpi-icon-gold" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.4 2.5 3.4 5.5 3.4 9s-1 6.5-3.4 9c-2.4-2.5-3.4-5.5-3.4-9s1-6.5 3.4-9Z"/></svg>
                </div>
                <div><span class="dashboard-kpi-label">Communes contributrices</span><strong><%= communesContributrices %></strong><small>Avec au moins une recette</small></div>
            </article>
        </section>

        <section class="dashboard-grid">
            <article class="dashboard-panel dashboard-panel-daily">
                <div class="dashboard-panel-heading">
                    <div><h2>Recettes par jour</h2><p>Évolution quotidienne sur la période</p></div>
                    <span class="dashboard-panel-mark">Journalier</span>
                </div>
                <% if (donnees.getParJour().isEmpty()) { %>
                    <div class="dashboard-empty">Aucune recette sur cette période.</div>
                <% } else { %>
                    <div class="dashboard-bars">
                        <% for (DashboardLib ligne : donnees.getParJour()) { %>
                            <div class="dashboard-bar-row">
                                <span class="dashboard-bar-date"><%= ligne.getJour().toLocalDate().format(dateAffichee) %></span>
                                <div class="dashboard-bar-track"><span style="width:<%= largeurDashboard(BigDecimal.valueOf(ligne.getMontant()), maxJour) %>%"></span></div>
                                <span class="dashboard-bar-value"><%= montantDashboard(ligne.getMontant()) %></span>
                            </div>
                        <% } %>
                    </div>
                <% } %>
            </article>

            <article class="dashboard-panel">
                <div class="dashboard-panel-heading">
                    <div><h2>Classement des communes</h2><p>Trié par recettes décroissantes</p></div>
                    <span class="dashboard-heading-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6"/></svg>
                    </span>
                </div>
                <% if (donnees.getParCommune().isEmpty()) { %>
                    <div class="dashboard-empty">Aucune commune avec recette sur cette période.</div>
                <% } else { int rang = 1; for (DashboardLib ligne : donnees.getParCommune()) { %>
                    <div class="dashboard-ranking-row">
                        <span class="dashboard-rank"><%= rang++ %></span>
                        <div class="dashboard-ranking-main">
                            <div class="dashboard-ranking-top"><strong><%= StringEscapeUtils.escapeHtml4(ligne.getLibelle()) %></strong><span><%= montantDashboard(ligne.getMontant()) %></span></div>
                            <div class="dashboard-rank-track"><span style="width:<%= largeurDashboard(BigDecimal.valueOf(ligne.getMontant()), maxCommune) %>%"></span></div>
                            <small><%= ligne.getNb() %> acte<%= ligne.getNb() == 1 ? "" : "s" %></small>
                        </div>
                    </div>
                <% } } %>
            </article>
        </section>

        <section class="dashboard-grid dashboard-grid-bottom">
            <article class="dashboard-panel">
                <div class="dashboard-panel-heading"><div><h2>Détail par type d’acte</h2><p>Montants et volumes visés</p></div></div>
                <% if (donnees.getParType().isEmpty()) { %>
                    <div class="dashboard-empty">Aucun acte visé sur cette période.</div>
                <% } else { %>
                    <div class="dashboard-table-wrap"><table class="dashboard-table">
                        <thead><tr><th>Type d’acte</th><th>Nombre</th><th class="dashboard-amount">Recettes</th></tr></thead>
                        <tbody><% for (DashboardLib ligne : donnees.getParType()) { %>
                            <tr><td><strong><%= StringEscapeUtils.escapeHtml4(ligne.getLibelle()) %></strong><small><%= StringEscapeUtils.escapeHtml4(ligne.getIdtypeacte()) %></small></td><td><%= ligne.getNb() %></td><td class="dashboard-amount"><%= montantDashboard(ligne.getMontant()) %></td></tr>
                        <% } %></tbody>
                    </table></div>
                <% } %>
            </article>
            <aside class="dashboard-note-panel">
                <div class="dashboard-note-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>
                </div>
                <h2>À propos des chiffres</h2>
                <p>Les recettes sont calculées à partir du montant enregistré sur chaque acte visé. Les actes créés mais non visés ne sont pas inclus.</p>
                <div class="dashboard-note-foot">Source : vue de synthèse des actes</div>
            </aside>
        </section>
    <% } %>
</div>
