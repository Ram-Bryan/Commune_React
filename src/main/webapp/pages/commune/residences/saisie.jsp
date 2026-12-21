<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="affichage.PageInsert" %>
<%@ page import="user.UserEJB" %>
<%@ page import="commune.Residence" %>

<% try {
    UserEJB u = (UserEJB) session.getAttribute("u");
    String nomTable = "residence";
    String apres = "commune/residences/fiche.jsp";

    Residence o = new Residence();
    PageInsert pi = new PageInsert(o, request, u);
    pi.setLien((String) session.getAttribute("lien"));
    pi.setTitre("Saisie residences");

    String acte = request.getParameter("acte");
    if (acte != null && acte.equalsIgnoreCase("update")) {
        pi.setTitre("Modification residences");
    }

    pi.preparerDataFormu();
    pi.getFormu().makeHtmlInsertTabIndex();
%>
<div class="content-wrapper">
    <h1><%= pi.getTitre() %></h1>
    <form action="<%= pi.getLien() %>?but=apresTarif.jsp" method="post" name="residence" id="residence">
        <% out.println(pi.getFormu().getHtmlInsert()); %>
        <input name="acte" type="hidden" value="insert">
        <input name="bute" type="hidden" value="<%= apres %>">
        <input name="classe" type="hidden" value="commune.Residence">
        <input name="nomtable" type="hidden" value="<%= nomTable %>">
    </form>
</div>
<% } catch (Exception e) { e.printStackTrace(); %>
<script language="JavaScript"> alert('<%= e.getMessage() %>'); history.back(); </script>
<% } %>
