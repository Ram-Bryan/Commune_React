<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="affichage.PageInsert" %>
<%@ page import="user.UserEJB" %>
<%@ page import="commune.Mariage" %>

<% try {
    UserEJB u = (UserEJB) session.getAttribute("u");
    String nomTable = "mariage";
    String apres = "commune/mariages/fiche.jsp";

    Mariage o = new Mariage();
    PageInsert pi = new PageInsert(o, request, u);
    pi.setLien((String) session.getAttribute("lien"));
    pi.setTitre("Saisie mariages");

    String acte = request.getParameter("acte");
    if (acte != null && acte.equalsIgnoreCase("update")) {
        pi.setTitre("Modification mariages");
    }

    pi.preparerDataFormu();
    pi.getFormu().makeHtmlInsertTabIndex();
%>
<div class="content-wrapper">
    <h1><%= pi.getTitre() %></h1>
    <form action="<%= pi.getLien() %>?but=apresTarif.jsp" method="post" name="mariage" id="mariage">
        <% out.println(pi.getFormu().getHtmlInsert()); %>
        <input name="acte" type="hidden" value="insert">
        <input name="bute" type="hidden" value="<%= apres %>">
        <input name="classe" type="hidden" value="commune.Mariage">
        <input name="nomtable" type="hidden" value="<%= nomTable %>">
    </form>
</div>
<% } catch (Exception e) { e.printStackTrace(); %>
<script language="JavaScript"> alert('<%= e.getMessage() %>'); history.back(); </script>
<% } %>
