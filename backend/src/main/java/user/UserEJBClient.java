package user;

import javax.naming.Context;
import javax.naming.InitialContext;
import javax.naming.NamingException;

/** Récupération locale du bean utilisateur APJ. */
public class UserEJBClient {
    public static UserEJB lookupUserEJBBeanLocal() {
        try {
            Context c = new InitialContext();
            return (UserEJB) c.lookup("java:module/UserEJBBean!user.UserEJB");
        } catch (NamingException ne) {
            throw new RuntimeException(ne);
        }
    }
}
