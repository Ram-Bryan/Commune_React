<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="affichage.PageRecherche" %>
<%@ page import="commune.Acte" %>

<% try {
    Acte o = new Acte();
    String[] colonnes = { "id", "idtypeacte", "idcommune", "iddemandeur", "dateacte", "dateevenement", "montant", "designation" };
    String[] libelles = { "Id", "Type acte", "Commune", "Demandeur", "Date acte", "Événement", "Montant", "Désignation" };

    PageRecherche pr = new PageRecherche(o, request, colonnes, new String[] {}, 4, colonnes, colonnes.length);
    pr.setTitre("Liste actes");
    pr.setUtilisateur((user.UserEJB) session.getAttribute("u"));
    pr.setLien((String) session.getAttribute("lien"));
    pr.setApres("commune/actes/liste.jsp");
    pr.creerObjetPage(colonnes, null);

    pr.getFormu().setAnotherButton(
        "<a class=\"btn btn-primary\" href=\"" + pr.getLien() + "?but=commune/actes/saisie.jsp\">Nouveau</a>"
    );
    pr.getTableau().setLien(new String[] { pr.getLien() + "?but=commune/actes/fiche.jsp" });
    pr.getTableau().setColonneLien(new String[] { "id" });
    pr.getTableau().setAttLien(new String[] { "id" });
    pr.getTableau().setLibelleAffiche(libelles);
%>
<div class="content-wrapper">
    <section class="content-header">
        <h1><%= pr.getTitre() %></h1>
    </section>
    <section class="content">
        <form action="<%= pr.getLien() %>?but=<%= pr.getApres() %>" method="post">
            <% out.println(pr.getFormu().getHtmlEnsemble()); %>
        </form>
        <% out.println(pr.getTableau().getHtml()); %>
        <% out.println(pr.getBasPageOnglet()); %>
    </section>
</div>
<% } catch (Exception e) { e.printStackTrace(); %>
<script language="JavaScript"> alert('<%= e.getMessage() %>'); history.back(); </script>
<% } %>
