<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%@ page import="user.UserEJB" %>
<%
    try {
        Object sessionUser = session.getAttribute("u");
        if (sessionUser instanceof UserEJB) {
            try {
                ((UserEJB) sessionUser).ejbRemove();
            } catch (Exception ignored) {
            }
        }
        session.removeAttribute("u");
        session.removeAttribute("lien");
        session.removeAttribute("dir");
        session.removeAttribute("dirlib");
        session.removeAttribute("menu");
        session.removeAttribute("pageName");
        session.invalidate();
    } catch (Exception ignored) {
    }
    response.sendRedirect(request.getContextPath() + "/index.jsp");
    return;
%>
