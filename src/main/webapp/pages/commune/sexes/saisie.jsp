<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="affichage.PageInsert" %>
<%@ page import="user.UserEJB" %>
<%@ page import="commune.Sexe" %>

<% try {
    UserEJB u = (UserEJB) session.getAttribute("u");
    String nomTable = "sexe";
    String apres = "commune/sexes/fiche.jsp";

    Sexe o = new Sexe();
    PageInsert pi = new PageInsert(o, request, u);
    pi.setLien((String) session.getAttribute("lien"));
    pi.setTitre("Saisie sexes");

    String acte = request.getParameter("acte");
    if (acte != null && acte.equalsIgnoreCase("update")) {
        pi.setTitre("Modification sexes");
    }

    pi.preparerDataFormu();
    pi.getFormu().makeHtmlInsertTabIndex();
%>
<div class="content-wrapper">
    <h1><%= pi.getTitre() %></h1>
    <form action="<%= pi.getLien() %>?but=apresTarif.jsp" method="post" name="sexe" id="sexe">
        <% out.println(pi.getFormu().getHtmlInsert()); %>
        <input name="acte" type="hidden" value="insert">
        <input name="bute" type="hidden" value="<%= apres %>">
        <input name="classe" type="hidden" value="commune.Sexe">
        <input name="nomtable" type="hidden" value="<%= nomTable %>">
    </form>
</div>
<% } catch (Exception e) { e.printStackTrace(); %>
<script language="JavaScript"> alert('<%= e.getMessage() %>'); history.back(); </script>
<% } %>
