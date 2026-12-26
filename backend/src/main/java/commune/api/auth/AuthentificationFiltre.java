package commune.api.auth;

import commune.api.error.ApiException;

import javax.servlet.Filter;
import javax.servlet.FilterChain;
import javax.servlet.FilterConfig;
import javax.servlet.ServletException;
import javax.servlet.ServletRequest;
import javax.servlet.ServletResponse;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

/** Applique la session APJ et la protection CSRF à toute l'API REST. */
public class AuthentificationFiltre implements Filter {

    private static final Gson GSON = new GsonBuilder().disableHtmlEscaping().create();

    @Override
    public void init(FilterConfig filterConfig) {
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse resp = (HttpServletResponse) response;
        String chemin = req.getRequestURI().substring(req.getContextPath().length());

        if ("/api/v1/auth/login".equals(chemin)) {
            chain.doFilter(request, response);
            return;
        }

        try {
            HttpSession session = req.getSession(false);
            SessionApj.exiger(session);
            if (estMutation(req.getMethod()) && !SessionApj.csrfValide(req, session)) {
                ecrireProbleme(resp, ApiException.interdit());
                return;
            }
        } catch (ApiException erreur) {
            ecrireProbleme(resp, erreur);
            return;
        }
        chain.doFilter(request, response);
    }

    private static boolean estMutation(String methode) {
        return "POST".equalsIgnoreCase(methode)
                || "PUT".equalsIgnoreCase(methode)
                || "PATCH".equalsIgnoreCase(methode)
                || "DELETE".equalsIgnoreCase(methode);
    }

    private static void ecrireProbleme(HttpServletResponse resp, ApiException erreur)
            throws IOException {
        resp.setStatus(erreur.getStatus());
        resp.setCharacterEncoding("UTF-8");
        resp.setContentType("application/problem+json; charset=UTF-8");
        resp.getWriter().write(GSON.toJson(erreur.versJson()));
    }

    @Override
    public void destroy() {
    }
}
