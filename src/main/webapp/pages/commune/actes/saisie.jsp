<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="affichage.PageInsertMultiple" %>
<%@ page import="affichage.Liste" %>
<%@ page import="affichage.Champ" %>
<%@ page import="user.UserEJB" %>
<%@ page import="commune.Acte" %>
<%@ page import="commune.ActePersonne" %>
<%@ page import="commune.TypeActe" %>
<%@ page import="commune.Commune" %>
<%@ page import="commune.PersonneLib" %>
<%@ page import="commune.Logement" %>
<%@ page import="commune.ActeLib" %>

<% try {
    UserEJB u = (UserEJB) session.getAttribute("u");
    String action = request.getParameter("acte");
    int taille = 5;

    Acte mere = new Acte();
    ActePersonne fille = new ActePersonne();
    PageInsertMultiple pi = new PageInsertMultiple(mere, fille, request, taille, u);
    pi.setLien((String) session.getAttribute("lien"));
    pi.setTitre("Saisie acte");

    if ("update".equalsIgnoreCase(action)) {
        pi.setTitre("Modification acte");
        pi.getFormufle().setCheckAuto(true, pi.getTailleFille());
    }

    Liste logementListe = new Liste("idlogement", new Logement(), "nom", "id");
    logementListe.setEstVide(true);
    Liste precedentListe = new Liste("idacteprecedent", new ActeLib(), "typeactelib", "id");
    precedentListe.setEstVide(true);
    Liste cibleListe = new Liste("idactecible", new ActeLib(), "typeactelib", "id");
    cibleListe.setEstVide(true);

    pi.getFormu().changerEnChamp(new Liste[] {
        new Liste("idtypeacte", new TypeActe(), "nom", "id"),
        new Liste("idcommune", new Commune(), "nom", "id"),
        new Liste("iddemandeur", new PersonneLib(), "nomcomplet", "id"),
        logementListe,
        precedentListe,
        cibleListe
    });
    pi.getFormufle().changerEnChamp(new Liste[] {
        new Liste("idpersonne", new PersonneLib(), "nomcomplet", "id")
    });

    for (String champ : new String[] { "id", "idacte", "etat", "iduser" }) {
        Champ.setVisible(pi.getFormufle().getChampMulitple(champ).getListeChamp(), false);
    }
    pi.getFormufle().setColOrdre(new String[] { "idpersonne" });

    pi.preparerDataFormu();
    pi.getFormu().makeHtmlInsertTabIndex();
    pi.getFormufle().makeHtmlInsertTableauIndex();
%>
<div class="content-wrapper">
    <h1><%= pi.getTitre() %></h1>
    <form action="<%= pi.getLien() %>?but=apresMultiple.jsp" method="post">
        <% out.println(pi.getFormu().getHtmlInsert()); %>
        <% out.println(pi.getFormufle().getHtmlTableauInsert()); %>
        <input type="hidden" name="acte" value="insert">
        <input type="hidden" name="bute" value="commune/actes/fiche.jsp">
        <input type="hidden" name="classe" value="commune.Acte">
        <input type="hidden" name="classefille" value="commune.ActePersonne">
        <input type="hidden" name="nomtable" value="acte_personne">
        <input type="hidden" name="nombreLigne" value="<%= taille %>">
        <input type="hidden" name="colonneMere" value="idacte">
    </form>
</div>
<% } catch (Exception e) { e.printStackTrace(); %>
<script language="JavaScript"> alert('<%= e.getMessage() %>'); history.back(); </script>
<% } %>
