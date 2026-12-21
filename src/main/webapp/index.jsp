<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Commune - Connexion</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/assets/css/app.css">
</head>
<body>
<div class="login-page">
    <div class="login-card">
        <h1>Commune</h1>
        <p>Acc&eacute;dez &agrave; la gestion des actes et des citoyens.</p>
        <form action="${pageContext.request.contextPath}/pages/testLogin.jsp" method="post">
            <label class="field">
                <span>Identifiant</span>
                <input type="text" name="identifiant" placeholder="Entrez votre identifiant" required autofocus>
            </label>
            <label class="field">
                <span>Mot de passe</span>
                <input type="password" name="passe" placeholder="Entrez votre mot de passe" required>
            </label>
            <button type="submit" class="btn-primary">Se connecter</button>
        </form>
    </div>
</div>
</body>
</html>
