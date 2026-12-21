<%@ page pageEncoding="UTF-8" contentType="text/html; charset=UTF-8" %>
<%
    if (session.getAttribute("u") == null) {
        String queryString = request.getQueryString();
        String pageName = request.getRequestURI();
        int slash = pageName.lastIndexOf('/');
        if (slash >= 0) {
            pageName = pageName.substring(slash + 1);
        }
        if (queryString != null && !queryString.isEmpty()) {
            session.setAttribute("pageName", pageName);
        }
        response.sendRedirect(request.getContextPath() + "/index.jsp");
        return;
    }
%>
