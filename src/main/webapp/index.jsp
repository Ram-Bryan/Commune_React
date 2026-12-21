<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f5f6fa">
    <title>Commune — Connexion</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/assets/css/app.css">
</head>
<body>
<div class="login-page">
    <section class="login-showcase" aria-label="Bienvenue dans Commune">
        <div class="login-logo">
            <span class="login-logo-mark" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6M8 10h.01M12 10h.01M16 10h.01"/></svg>
            </span>
            Commune
        </div>
        <div class="login-hero">
            <p class="eyebrow">Votre espace de gestion</p>
            <h2>Le service public, simplement.</h2>
            <p>Retrouvez les registres, les personnes et les actes de votre commune dans un espace clair et organisé.</p>
        </div>
        <div class="login-showcase-foot">Gestion communale · Accès sécurisé</div>
    </section>
    <section class="login-form-side">
        <div class="login-card">
            <h1>Bienvenue</h1>
            <p>Connectez-vous à votre espace de gestion.</p>
            <form action="${pageContext.request.contextPath}/pages/testLogin.jsp" method="post">
                <label class="field">
                    <span>Identifiant</span>
                    <input type="text" name="identifiant" placeholder="Votre identifiant" autocomplete="username" required autofocus>
                </label>
                <label class="field">
                    <span>Mot de passe</span>
                    <input type="password" name="passe" placeholder="Votre mot de passe" autocomplete="current-password" required>
                </label>
                <button type="submit" class="btn-primary">Se connecter
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
                </button>
            </form>
            <div class="login-help">Accès réservé aux utilisateurs autorisés</div>
        </div>
    </section>
</div>
</body>
</html>
