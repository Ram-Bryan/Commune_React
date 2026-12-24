package commune.api;

import user.UserEJBBean;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpSession;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Accès à la session APJ (attribut {@code u}, compatible avec les JSP
 * historiques) pour les servlets REST.
 */
final class SessionApj {

    static final String ATTRIBUT_UTILISATEUR = "u";
    static final String ATTRIBUT_CSRF = "csrfToken";
    private static final SecureRandom ALEATOIRE = new SecureRandom();

    private SessionApj() {
    }

    static UserEJBBean exiger(HttpServletRequest req) throws ApiException {
        HttpSession session = req.getSession(false);
        return exiger(session);
    }

    static UserEJBBean exiger(HttpSession session) throws ApiException {
        if (session == null) {
            throw ApiException.nonAuthentifie();
        }
        Object valeur = session.getAttribute(ATTRIBUT_UTILISATEUR);
        if (!(valeur instanceof UserEJBBean)) {
            throw ApiException.nonAuthentifie();
        }
        UserEJBBean bean = (UserEJBBean) valeur;
        if (!bean.estConnecte()) {
            throw ApiException.nonAuthentifie();
        }
        return bean;
    }

    static String nouveauJetonCsrf(HttpSession session) {
        byte[] octets = new byte[32];
        ALEATOIRE.nextBytes(octets);
        String valeur = Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
        session.setAttribute(ATTRIBUT_CSRF, valeur);
        return valeur;
    }

    static boolean csrfValide(HttpServletRequest req, HttpSession session) {
        Object attendu = session.getAttribute(ATTRIBUT_CSRF);
        String fourni = req.getHeader("X-CSRF-Token");
        if (!(attendu instanceof String) || fourni == null) {
            return false;
        }
        return MessageDigest.isEqual(
                ((String) attendu).getBytes(StandardCharsets.UTF_8),
                fourni.getBytes(StandardCharsets.UTF_8));
    }
}
