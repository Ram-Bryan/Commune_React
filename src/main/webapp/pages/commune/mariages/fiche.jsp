<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB" %>
<%@ page import="affichage.PageConsulte" %>
<%@ page import="commune.Mariage" %>

<% try {
    UserEJB u = (UserEJB) session.getAttribute("u");
    String lien = (String) session.getAttribute("lien");

    Mariage o = new Mariage();
    PageConsulte pc = new PageConsulte(o, request, u);
    pc.setTitre("Fiche mariages");
    String id = pc.getBase().getTuppleID();
    String pageRetour = "commune/mariages/liste.jsp";
    String pageModif = "commune/mariages/saisie.jsp&acte=update";
%>
<div class="content-wrapper">
    <h1 class="box-title">
        <a href="<%= lien + "?but=" + pageRetour %>"><i class="fa fa-angle-left"></i></a>
        <%= pc.getTitre() %>
    </h1>
    <div class="box-fiche">
        <div class="box"><div class="box-body">
            <% out.println(pc.getHtml()); %>
            <div class="box-footer">
                <a class="btn btn-danger pull-left"
                   href="<%= lien %>?but=apresTarif.jsp&acte=delete&classe=commune.Mariage&nomtable=mariage&id=<%= id %>&bute=<%= pageRetour %>">Supprimer</a>
                <a class="btn btn-secondary pull-right"
                   href="<%= lien + "?but=" + pageModif + "&id=" + id %>">Modifier</a>
            </div>
        </div></div>
    </div>
</div>
<% } catch (Exception e) { e.printStackTrace(); %>
<script language="JavaScript"> alert('<%= e.getMessage() %>'); history.back(); </script>
<% } %>
