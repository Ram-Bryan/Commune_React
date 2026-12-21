package commune;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import utilitaire.UtilDB;

/** Read-only dashboard queries over validated acts aggregated by DASHBOARD_LIB. */
public final class DashboardService {
    private DashboardService() { }

    public static final class Ligne {
        private final String code;
        private final String libelle;
        private final Date jour;
        private final long nombre;
        private final BigDecimal montant;

        private Ligne(String code, String libelle, Date jour, long nombre, BigDecimal montant) {
            this.code = code;
            this.libelle = libelle;
            this.jour = jour;
            this.nombre = nombre;
            this.montant = montant == null ? BigDecimal.ZERO : montant;
        }
        public String getCode() { return code; }
        public String getLibelle() { return libelle; }
        public Date getJour() { return jour; }
        public long getNombre() { return nombre; }
        public BigDecimal getMontant() { return montant; }
    }

    public static final class Donnees {
        private final long nombreActes;
        private final BigDecimal montant;
        private final List<Ligne> jours;
        private final List<Ligne> types;
        private final List<Ligne> communes;

        private Donnees(long nombreActes, BigDecimal montant, List<Ligne> jours,
                        List<Ligne> types, List<Ligne> communes) {
            this.nombreActes = nombreActes;
            this.montant = montant == null ? BigDecimal.ZERO : montant;
            this.jours = Collections.unmodifiableList(jours);
            this.types = Collections.unmodifiableList(types);
            this.communes = Collections.unmodifiableList(communes);
        }
        public long getNombreActes() { return nombreActes; }
        public BigDecimal getMontant() { return montant; }
        public List<Ligne> getJours() { return jours; }
        public List<Ligne> getTypes() { return types; }
        public List<Ligne> getCommunes() { return communes; }
    }

    public static Donnees charger(Date debut, Date fin) throws Exception {
        if (debut == null || fin == null) throw new IllegalArgumentException("La période doit avoir deux dates.");
        if (debut.after(fin)) throw new IllegalArgumentException("La date de début doit précéder la date de fin.");
        Date finExclusive = Date.valueOf(fin.toLocalDate().plusDays(1));
        try (Connection cn = new UtilDB().GetConn()) {
            long nombre = 0;
            BigDecimal montant = BigDecimal.ZERO;
            String totalSql = "SELECT NVL(SUM(nb), 0), NVL(SUM(montant), 0) FROM DASHBOARD_LIB WHERE jour >= ? AND jour < ?";
            try (PreparedStatement ps = cn.prepareStatement(totalSql)) {
                ps.setDate(1, debut);
                ps.setDate(2, finExclusive);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) {
                        nombre = rs.getLong(1);
                        montant = rs.getBigDecimal(2);
                    }
                }
            }

            List<Ligne> jours = lire(cn,
                "SELECT jour, SUM(nb), SUM(montant) FROM DASHBOARD_LIB WHERE jour >= ? AND jour < ? GROUP BY jour ORDER BY jour",
                debut, finExclusive, true);
            List<Ligne> types = lire(cn,
                "SELECT idtypeacte, typelib, SUM(nb), SUM(montant) FROM DASHBOARD_LIB WHERE jour >= ? AND jour < ? GROUP BY idtypeacte, typelib ORDER BY SUM(montant) DESC, typelib",
                debut, finExclusive, false);
            List<Ligne> communes = lire(cn,
                "SELECT idcommune, communelib, SUM(nb), SUM(montant) FROM DASHBOARD_LIB WHERE jour >= ? AND jour < ? GROUP BY idcommune, communelib ORDER BY SUM(montant) DESC, communelib",
                debut, finExclusive, false);
            return new Donnees(nombre, montant, jours, types, communes);
        }
    }

    private static List<Ligne> lire(Connection cn, String sql, Date debut, Date finExclusive, boolean jour) throws Exception {
        List<Ligne> lignes = new ArrayList<Ligne>();
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setDate(1, debut);
            ps.setDate(2, finExclusive);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (jour) {
                        Date date = rs.getDate(1);
                        lignes.add(new Ligne(null, null, date, rs.getLong(2), rs.getBigDecimal(3)));
                    } else {
                        lignes.add(new Ligne(rs.getString(1), rs.getString(2), null, rs.getLong(3), rs.getBigDecimal(4)));
                    }
                }
            }
        }
        return lignes;
    }
}
