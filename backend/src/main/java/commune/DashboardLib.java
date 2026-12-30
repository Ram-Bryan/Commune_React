package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import utilitaire.UtilDB;

/** Ligne de DASHBOARD_LIB et agrégats du tableau de bord. */
public class DashboardLib extends ClassMAPTable {
    private String id;
    private String idcommune;
    private String communelib;
    private String idtypeacte;
    private String typelib;
    private Date jour;
    private int nb;
    private double montant;

    private transient String libelle;
    private transient Date du;
    private transient Date au;
    private transient long totalActes;
    private transient BigDecimal totalMontant = BigDecimal.ZERO;
    private transient BigDecimal montantMoyen = BigDecimal.ZERO;
    private transient long nbVentes;
    private transient long nbAchats;
    private transient long nbStocks;
    private transient BigDecimal totalVentes = BigDecimal.ZERO;
    private transient BigDecimal totalAchats = BigDecimal.ZERO;
    private transient BigDecimal valeurStock = BigDecimal.ZERO;
    private transient List<DashboardLib> parJour = new ArrayList<DashboardLib>();
    private transient List<DashboardLib> parType = new ArrayList<DashboardLib>();
    private transient List<DashboardLib> parCommune = new ArrayList<DashboardLib>();

    public DashboardLib() throws Exception {
        setNomTable("dashboard_lib");
    }

    @Override public String getTuppleID() { return id; }
    @Override public String getAttributIDName() { return "id"; }
    @Override public String[] getMotCles() { return new String[]{}; }
    @Override public String[] getValMotCles() { return new String[]{}; }
    @Override public void construirePK(Connection c) throws Exception { }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getIdcommune() { return idcommune; }
    public void setIdcommune(String idcommune) { this.idcommune = idcommune; }
    public String getCommunelib() { return communelib; }
    public void setCommunelib(String communelib) { this.communelib = communelib; }
    public String getIdtypeacte() { return idtypeacte; }
    public void setIdtypeacte(String idtypeacte) { this.idtypeacte = idtypeacte; }
    public String getTypelib() { return typelib; }
    public void setTypelib(String typelib) { this.typelib = typelib; }
    public Date getJour() { return jour; }
    public void setJour(Date jour) { this.jour = jour; }
    public int getNb() { return nb; }
    public void setNb(int nb) { this.nb = nb; }
    public double getMontant() { return montant; }
    public void setMontant(double montant) { this.montant = montant; }

    public String getLibelle() { return libelle; }
    public long getTotalActes() { return totalActes; }
    public BigDecimal getTotalMontant() { return totalMontant; }
    public BigDecimal getMontantMoyen() { return montantMoyen; }
    public long getNbVentes() { return nbVentes; }
    public long getNbAchats() { return nbAchats; }
    public long getNbStocks() { return nbStocks; }
    public BigDecimal getTotalVentes() { return totalVentes; }
    public BigDecimal getTotalAchats() { return totalAchats; }
    public BigDecimal getValeurStock() { return valeurStock; }
    public Date getDu() { return du; }
    public Date getAu() { return au; }
    public List<DashboardLib> getParJour() { return Collections.unmodifiableList(parJour); }
    public List<DashboardLib> getParType() { return Collections.unmodifiableList(parType); }
    public List<DashboardLib> getParCommune() { return Collections.unmodifiableList(parCommune); }

    /** Charge une période et agrège les lignes de la vue dans cette instance. */
    public DashboardLib charger(Connection connection, Date dateDebut, Date dateFin, String ordre) throws Exception {
        if (dateDebut == null || dateFin == null) {
            throw new IllegalArgumentException("La période doit avoir deux dates.");
        }
        if (dateDebut.after(dateFin)) {
            throw new IllegalArgumentException("La date de début doit précéder ou égaler la date de fin.");
        }

        boolean croissant = "ASC".equalsIgnoreCase(ordre);
        if (!croissant && !"DESC".equalsIgnoreCase(ordre)) croissant = false;
        Connection cn = connection;
        boolean connexionOuverte = false;
        try {
            if (cn == null) {
                cn = new UtilDB().GetConn();
                connexionOuverte = true;
            }
            reinitialiser(dateDebut, dateFin);
            Date finExclusive = Date.valueOf(dateFin.toLocalDate().plusDays(1));
            DashboardLib[] lignes = (DashboardLib[]) CGenUtil.rechercher(new DashboardLib(), null, null, cn, "");
            initialiserCommunes(cn);

            if (lignes != null) {
                for (DashboardLib ligne : lignes) {
                    if ("STOCK".equals(ligne.getIdtypeacte())) {
                        // Instantané courant : indépendant de la période demandée.
                        nbStocks += ligne.getNb();
                        valeurStock = valeurStock.add(BigDecimal.valueOf(ligne.getMontant()));
                        continue;
                    }
                    if (ligne.getJour() == null) continue;
                    if (ligne.getJour().before(dateDebut)
                            || !ligne.getJour().before(finExclusive)) continue;
                    if ("VENTE".equals(ligne.getIdtypeacte())) {
                        nbVentes += ligne.getNb();
                        totalVentes = totalVentes.add(BigDecimal.valueOf(ligne.getMontant()));
                        continue;
                    }
                    if ("ACHAT".equals(ligne.getIdtypeacte())) {
                        nbAchats += ligne.getNb();
                        totalAchats = totalAchats.add(BigDecimal.valueOf(ligne.getMontant()));
                        continue;
                    }
                    // Seules les lignes ACTE alimentent les agrégats et répartitions d'actes.
                    totalActes += ligne.getNb();
                    totalMontant = totalMontant.add(BigDecimal.valueOf(ligne.getMontant()));
                    ajouter(parJour, ligne.getJour().toString(), ligne.getJour(), null, null,
                            ligne.getNb(), ligne.getMontant());
                    ajouter(parType, ligne.getIdtypeacte(), null, ligne.getIdtypeacte(),
                            ligne.getTypelib(), ligne.getNb(), ligne.getMontant());
                    ajouter(parCommune, ligne.getIdcommune(), null, null,
                            ligne.getCommunelib(), ligne.getNb(), ligne.getMontant());
                }
            }

            Collections.sort(parJour, (a, b) -> a.jour.compareTo(b.jour));
            trierParMontant(parType, false);
            trierParMontant(parCommune, croissant);
            montantMoyen = totalActes == 0 ? BigDecimal.ZERO
                    : totalMontant.divide(BigDecimal.valueOf(totalActes), 2, java.math.RoundingMode.HALF_UP);
            return this;
        } finally {
            if (connexionOuverte && cn != null) {
                try { cn.close(); } catch (Exception ignored) { }
            }
        }
    }

    private void reinitialiser(Date dateDebut, Date dateFin) {
        du = dateDebut;
        au = dateFin;
        totalActes = 0;
        totalMontant = BigDecimal.ZERO;
        montantMoyen = BigDecimal.ZERO;
        nbVentes = 0;
        nbAchats = 0;
        nbStocks = 0;
        totalVentes = BigDecimal.ZERO;
        totalAchats = BigDecimal.ZERO;
        valeurStock = BigDecimal.ZERO;
        parJour = new ArrayList<DashboardLib>();
        parType = new ArrayList<DashboardLib>();
        parCommune = new ArrayList<DashboardLib>();
    }

    private void initialiserCommunes(Connection c) throws Exception {
        Commune[] communes = (Commune[]) CGenUtil.rechercher(new Commune(), null, null, c, "");
        if (communes == null) return;
        for (Commune commune : communes) {
            DashboardLib ligne = new DashboardLib();
            ligne.idcommune = commune.getId();
            ligne.communelib = commune.getNom();
            ligne.libelle = commune.getNom();
            parCommune.add(ligne);
        }
    }

    private void ajouter(List<DashboardLib> liste, String cle, Date date, String code,
            String texte, int nombre, double somme) throws Exception {
        DashboardLib destination = null;
        for (DashboardLib candidat : liste) {
            String candidateKey;
            if (date != null) candidateKey = String.valueOf(candidat.jour);
            else if (code != null) candidateKey = candidat.idtypeacte;
            else candidateKey = candidat.idcommune;
            if (cle.equals(candidateKey)) {
                destination = candidat;
                break;
            }
        }
        if (destination == null) {
            destination = new DashboardLib();
            destination.jour = date;
            destination.idtypeacte = code;
            if (date == null && code == null) destination.idcommune = cle;
            destination.libelle = texte;
            liste.add(destination);
        }
        destination.nb += nombre;
        destination.montant += somme;
    }

    private void trierParMontant(List<DashboardLib> liste, boolean croissant) {
        Collections.sort(liste, (a, b) -> {
            int montantOrdre = Double.compare(a.montant, b.montant);
            if (!croissant) montantOrdre = -montantOrdre;
            if (montantOrdre != 0) return montantOrdre;
            String libelleA = a.libelle == null ? "" : a.libelle;
            String libelleB = b.libelle == null ? "" : b.libelle;
            return libelleA.compareToIgnoreCase(libelleB);
        });
    }
}
