<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB" %>
<%@ page import="affichage.PageConsulte" %>
<%@ page import="commune.Residence" %>

<% try {
    UserEJB u = (UserEJB) session.getAttribute("u");
    String lien = (String) session.getAttribute("lien");

    Residence o = new Residence();
    PageConsulte pc = new PageConsulte(o, request, u);
    pc.setTitre("Fiche residences");
    String id = pc.getBase().getTuppleID();
    String pageRetour = "commune/residences/liste.jsp";
    String pageModif = "commune/residences/saisie.jsp&acte=update";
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
                   href="<%= lien %>?but=apresTarif.jsp&acte=delete&classe=commune.Residence&nomtable=residence&id=<%= id %>&bute=<%= pageRetour %>">Supprimer</a>
                <a class="btn btn-secondary pull-right"
                   href="<%= lien + "?but=" + pageModif + "&id=" + id %>">Modifier</a>
            </div>
        </div></div>
    </div>
</div>
<% } catch (Exception e) { e.printStackTrace(); %>
<script language="JavaScript"> alert('<%= e.getMessage() %>'); history.back(); </script>
<% } %>
