package commune;

import bean.CGenUtil;
import bean.ClassFille;
import bean.ClassMAPTable;
import bean.ClassMere;
import commune.api.annotation.ApjAction;
import commune.api.annotation.ApjActions;
import commune.api.annotation.ApjChamp;
import commune.api.registre.TypeAction;
import commune.api.registre.TypeFiltre;
import commune.api.annotation.ApjRessource;
import constante.ConstanteEtat;
import java.sql.Connection;
import java.sql.Date;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@ApjRessource(
        nom = "actes",
        lecture = ActeLib.class,
        champsLectureSupplementaires = {"etat", "iduser"})
@ApjActions({
    @ApjAction(nom = "valider", type = TypeAction.VALIDER),
    @ApjAction(nom = "annuler", type = TypeAction.ANNULER)
})
public class Acte extends ClassMere {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 255,
            filtre = TypeFiltre.SELECT,
            lookup = "types-actes")
    private String idtypeacte;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 255,
            filtre = TypeFiltre.SELECT,
            lookup = "communes")
    private String idcommune;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 255,
            filtre = TypeFiltre.SELECT,
            lookup = "personnes")
    private String iddemandeur;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            tri = true,
            filtre = TypeFiltre.DATE)
    private Date dateacte;

    @ApjChamp(
            ecriture = true,
            filtre = TypeFiltre.DATE)
    private Date dateevenement;

    @ApjChamp(ecriture = true, longueurMax = 255, lookup = "logements")
    private String idlogement;

    @ApjChamp(filtre = TypeFiltre.NOMBRE)
    private double montant;

    @ApjChamp
    private Date dateexpiration;

    @ApjChamp(ecriture = true, longueurMax = 255, lookup = "actes")
    private String idacteprecedent;

    @ApjChamp(ecriture = true, longueurMax = 255, lookup = "actes")
    private String idactecible;

    @ApjChamp(ecriture = true, longueurMax = 255)
    private String designation;

    public Acte() throws Exception {
        this.setNomTable("acte");
        this.setNomClasseFille("commune.ActePersonne");
        this.setLiaisonFille("idacte");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("ACT", "getseq_acte");
        this.setId(makePK(c));
    }

    @Override
    public String getTuppleID() {
        return id;
    }

    @Override
    public String getAttributIDName() {
        return "id";
    }

    @Override
    public String[] getMotCles() {
        return new String[]{};
    }

    @Override
    public String[] getValMotCles() {
        return new String[]{};
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getIdtypeacte() {
        return idtypeacte;
    }

    public void setIdtypeacte(String idtypeacte) {
        this.idtypeacte = idtypeacte;
    }

    public String getIdcommune() {
        return idcommune;
    }

    public void setIdcommune(String idcommune) {
        this.idcommune = idcommune;
    }

    public String getIddemandeur() {
        return iddemandeur;
    }

    public void setIddemandeur(String iddemandeur) {
        this.iddemandeur = iddemandeur;
    }

    public Date getDateacte() {
        return dateacte;
    }

    public void setDateacte(Date dateacte) {
        this.dateacte = dateacte;
    }

    public Date getDateevenement() {
        return dateevenement;
    }

    public void setDateevenement(Date dateevenement) {
        this.dateevenement = dateevenement;
    }

    public String getIdlogement() {
        return idlogement;
    }

    public void setIdlogement(String idlogement) {
        this.idlogement = idlogement;
    }

    public double getMontant() {
        return montant;
    }

    public void setMontant(double montant) {
        this.montant = montant;
    }

    public Date getDateexpiration() {
        return dateexpiration;
    }

    public void setDateexpiration(Date dateexpiration) {
        this.dateexpiration = dateexpiration;
    }

    public String getIdacteprecedent() {
        return idacteprecedent;
    }

    public void setIdacteprecedent(String idacteprecedent) {
        this.idacteprecedent = idacteprecedent;
    }

    public String getIdactecible() {
        return idactecible;
    }

    public void setIdactecible(String idactecible) {
        this.idactecible = idactecible;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    /** Contrôles APJ exécutés à la création du brouillon. */
    @Override
    public void controler(Connection c) throws Exception {
        if (dateacte == null) {
            throw new Exception("La date de l'acte est obligatoire.");
        }

        TypeActe type = rechercherType(c);
        if (type == null) {
            throw new Exception("Le type d'acte sélectionné n'existe pas.");
        }
        montant = type.getPrix();

        verifierChampsType(type, c);
        if (dateevenement != null && dateevenement.after(dateacte)) {
            throw new Exception("La date de l'événement ne peut pas être postérieure à la date de l'acte.");
        }
        if (type.getCiblepossible() == 1 || "CERTIFICATION".equals(type.getOperation())
                || "LEGALISATION".equals(type.getOperation())) {
            preparerDepuisCible(type, c);
        }

        List<String> concernes = personnes();
        if ("DIVORCE".equals(type.getOperation()) && vide(idcommune)) {
            if (concernes.size() == 2) {
                idcommune = communeActuelle(concernes.get(0), c);
                if (vide(idcommune)) idcommune = communeActuelle(concernes.get(1), c);
            }
        }

        verifierNombrePersonnes(type, concernes.size());
        if (iddemandeur == null || rechercherPersonne(iddemandeur, c) == null) {
            throw new Exception("Le demandeur doit être une personne enregistrée.");
        }
        if (vide(idcommune)) {
            throw new Exception("La commune de délivrance est obligatoire.");
        }
        verifierPersonnesVivantes(type.getOperation(), concernes, c);
    }

    /** APJ appelle ce hook avant le passage du brouillon à l'état validé. */
    @Override
    public void controlerUpdate(Connection c) throws Exception {
        if (getEtat() != ConstanteEtat.getEtatCreer()) {
            throw new Exception("Seul un acte créé peut être visé.");
        }

        TypeActe type = rechercherType(c);
        if (type == null) {
            throw new Exception("Le type d'acte sélectionné n'existe plus.");
        }

        List<Personne> concernees = personnesCompletes(c);
        verifierPersonnesVivantes(type.getOperation(), personnes(), c);

        String operation = type.getOperation();
        Date dateEffet = dateevenement == null ? dateacte : dateevenement;
        if ("NAISSANCE".equals(operation)) {
            validerNaissance(concernees, dateEffet, c);
            appliquerNaissance(concernees.get(0), c);
        } else if ("DECES".equals(operation)) {
            validerDeces(concernees, dateEffet);
            appliquerDeces(concernees.get(0), dateEffet, c);
        } else if ("MARIAGE".equals(operation)) {
            validerMariage(concernees, dateEffet, c);
            creerMariage(concernees, dateEffet, c);
        } else if ("DIVORCE".equals(operation)) {
            terminerMariage(concernees, c);
        } else if ("DEMENAGEMENT".equals(operation)) {
            validerDemenagement(concernees, dateEffet, c);
            appliquerDemenagement(concernees, dateEffet, c);
        } else if ("RESIDENCE".equals(operation)) {
            validerCertificatResidence(concernees, c);
        } else if ("CIN".equals(operation)) {
            validerCin(concernees, type, c);
        } else if ("CERTIFICATION".equals(operation) || "LEGALISATION".equals(operation)
                || "AUTRE".equals(operation)) {
            validerDocument(type, c);
        }
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        if (getEtat() >= ConstanteEtat.getEtatValider()) {
            throw new Exception("Un acte visé est définitif et ne peut pas être supprimé.");
        }
        Acte filtre = new Acte();
        Acte[] references = (Acte[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND (idacteprecedent='" + id + "' OR idactecible='" + id + "')");
        if (references != null && references.length > 0) {
            throw new Exception("Cet acte est référencé par un autre acte et ne peut pas être supprimé.");
        }
    }

    @Override
    public void controlerAnnulationVisa(Connection c) throws Exception {
        throw new Exception("Un acte visé est définitif et ne peut pas être annulé.");
    }

    @Override
    public ClassMAPTable createObject(String refUser, Connection c) throws Exception {
        return createObject(refUser, c, new HashSet<String>());
    }

    private ClassMAPTable createObject(String refUser, Connection c, Set<String> typesEnCours) throws Exception {
        if (!typesEnCours.add(idtypeacte)) {
            throw new Exception("Cycle de types d'acte nécessaires détecté.");
        }
        try {
            ClassMAPTable resultat = super.createObject(refUser, c);
            creerDemenagementConjoint(refUser, c, typesEnCours);
            creerActesRequis(refUser, c, typesEnCours);
            return resultat;
        } finally {
            typesEnCours.remove(idtypeacte);
        }
    }

    private TypeActe rechercherType(Connection c) throws Exception {
        TypeActe filtre = new TypeActe();
        filtre.setId(idtypeacte);
        TypeActe[] resultats = (TypeActe[]) CGenUtil.rechercher(filtre, null, null, c, "");
        return resultats == null || resultats.length == 0 ? null : resultats[0];
    }

    private List<String> personnes() {
        List<String> resultat = new ArrayList<String>();
        ClassFille[] filles = getFille();
        if (filles == null) return resultat;
        for (ClassFille fille : filles) {
            if (!(fille instanceof ActePersonne)) continue;
            String idPersonne = ((ActePersonne) fille).getIdpersonne();
            if (!vide(idPersonne) && !resultat.contains(idPersonne)) {
                resultat.add(idPersonne);
            }
        }
        return resultat;
    }

    private List<Personne> personnesCompletes(Connection c) throws Exception {
        List<Personne> resultat = new ArrayList<Personne>();
        for (String idPersonne : personnes()) {
            Personne personne = rechercherPersonne(idPersonne, c);
            if (personne == null) throw new Exception("Une personne concernée n'existe plus.");
            resultat.add(personne);
        }
        return resultat;
    }

    private Personne rechercherPersonne(String idPersonne, Connection c) throws Exception {
        Personne filtre = new Personne();
        filtre.setId(idPersonne);
        Personne[] resultats = (Personne[]) CGenUtil.rechercher(filtre, null, null, c, "");
        return resultats == null || resultats.length == 0 ? null : resultats[0];
    }

    private void verifierNombrePersonnes(TypeActe type, int nombre) throws Exception {
        if (nombre < type.getPersonnesmin()) {
            throw new Exception("Le nombre minimum de personnes concernées n'est pas atteint.");
        }
        Integer personnesmax = type.getPersonnesmax();
        if (personnesmax != null && personnesmax > 0 && nombre > personnesmax) {
            throw new Exception("Le nombre maximum de personnes concernées est dépassé.");
        }
    }

    private void verifierPersonnesVivantes(String operation, List<String> ids, Connection c) throws Exception {
        for (String idPersonne : ids) {
            Personne personne = rechercherPersonne(idPersonne, c);
            if (personne == null) throw new Exception("Une personne concernée n'existe plus.");
            if (personne.getDatedeces() != null && !"DECES".equals(operation) && !"DIVORCE".equals(operation)) {
                throw new Exception("Une personne décédée ne peut pas être concernée par un nouvel acte.");
            }
        }
    }

    private void verifierChampsType(TypeActe type, Connection c) throws Exception {
        TypeActeChamp filtre = new TypeActeChamp();
        filtre.setIdtypeacte(type.getId());
        TypeActeChamp[] champs = (TypeActeChamp[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idtypeacte='" + type.getId() + "'");
        HashSet<String> configures = new HashSet<String>();
        if (champs != null) {
            for (TypeActeChamp champ : champs) {
                String nom = champ.getNomchamp();
                configures.add(nom);
                if (champ.getObligatoire() == 1 && champSpecifiqueVide(nom)) {
                    throw new Exception(
                            "Le champ " + nom + " est obligatoire pour ce type d'acte.");
                }
            }
        }
        if (!configures.contains("dateevenement")) dateevenement = null;
        if (!configures.contains("idlogement")) idlogement = null;
        if (!configures.contains("idacteprecedent")) idacteprecedent = null;
        if (!configures.contains("idactecible")) idactecible = null;
        if (!configures.contains("designation")) designation = null;
    }

    private boolean champSpecifiqueVide(String nom) {
        if ("dateevenement".equals(nom)) return dateevenement == null;
        if ("idlogement".equals(nom)) return vide(idlogement);
        if ("idacteprecedent".equals(nom)) return vide(idacteprecedent);
        if ("idactecible".equals(nom)) return vide(idactecible);
        if ("designation".equals(nom)) return vide(designation);
        return true;
    }

    private void validerNaissance(List<Personne> personnes, Date dateEvenement, Connection c) throws Exception {
        if (personnes.size() != 1) throw new Exception("Un acte de naissance doit concerner exactement le nouveau-né.");
        Personne enfant = personnes.get(0);
        if (enfant.getDatenaissance() == null) {
            throw new Exception("La date de l'événement doit correspondre à la date de naissance.");
        }
        if (!vide(enfant.getIdpere()) && enfant.getIdpere().equals(enfant.getIdmere())) {
            throw new Exception("Le père et la mère doivent être différents.");
        }
        verifierParent(enfant.getIdpere(), enfant.getDatenaissance(), false, c);
        verifierParent(enfant.getIdmere(), enfant.getDatenaissance(), true, c);
        ActePersonne filtre = new ActePersonne();
        filtre.setIdpersonne(enfant.getId());
        ActePersonne[] actes = (ActePersonne[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idpersonne='" + enfant.getId() + "'");
        if (actes == null) return;
        for (ActePersonne ligne : actes) {
            Acte filtreActe = new Acte();
            filtreActe.setId(ligne.getIdacte());
            Acte[] trouves = (Acte[]) CGenUtil.rechercher(filtreActe, null, null, c, " AND etat=11");
            if (trouves == null) continue;
            for (Acte trouve : trouves) {
                TypeActe typeAutre = trouve.rechercherType(c);
                if (typeAutre != null && "NAISSANCE".equals(typeAutre.getOperation())) {
                    throw new Exception("Un acte de naissance visé existe déjà.");
                }
            }
        }
    }

    private void verifierParent(String idParent, Date naissance, boolean mere, Connection c) throws Exception {
        if (vide(idParent)) return;
        Personne parent = rechercherPersonne(idParent, c);
        if (parent == null || parent.getDatenaissance() == null || !parent.getDatenaissance().before(naissance)) {
            throw new Exception("Les parents doivent être nés avant l'enfant.");
        }
        if (mere && parent.getDatedeces() != null && !parent.getDatedeces().after(naissance)) {
            throw new Exception("La mère doit être vivante à la date de naissance.");
        }
    }

    private void appliquerNaissance(Personne enfant, Connection c) throws Exception {
        String logement = idlogement;
        if (vide(logement)) logement = logementActuel(enfant.getIdpere(), c);
        if (vide(logement)) logement = logementActuel(enfant.getIdmere(), c);
        if (vide(logement)) logement = logementActuel(enfant.getId(), c);
        if (vide(logement)) {
            setMessageNotif("Aucun logement actuel n'a été trouvé ; aucune résidence n'a été créée.");
            return;
        }
        Residence actuelle = residenceActuelle(enfant.getId(), c);
        if (actuelle != null && actuelle.getDatedebut().equals(enfant.getDatenaissance())) {
            actuelle.setIdactedebut(id);
            actuelle.updateObject(refUser(), c);
            return;
        }
        if (actuelle != null) {
            if (actuelle.getDatedebut().after(enfant.getDatenaissance())) {
                throw new Exception("La résidence initiale commence après la date de naissance.");
            }
            actuelle.setDatefin(enfant.getDatenaissance());
            actuelle.updateObject(refUser(), c);
        }
        Residence residence = new Residence();
        residence.setIdpersonne(enfant.getId());
        residence.setIdlogement(logement);
        residence.setDatedebut(enfant.getDatenaissance());
        residence.setIdactedebut(id);
        residence.createObject(refUser(), c);
    }

    private void validerDeces(List<Personne> personnes, Date date) throws Exception {
        if (personnes.size() != 1 || date == null) {
            throw new Exception("Un acte de décès exige une personne et une date d'événement.");
        }
        Personne defunt = personnes.get(0);
        if (defunt.getDatedeces() != null || date.before(defunt.getDatenaissance()) || date.after(dateacte)) {
            throw new Exception("La personne doit être vivante et la date de décès comprise entre sa naissance et l'acte.");
        }
    }

    private void appliquerDeces(Personne defunt, Date date, Connection c) throws Exception {
        defunt.setDatedeces(date);
        defunt.enregistrerDecesParActe(refUser(), c);
        terminerMariages(defunt.getId(), c);
    }

    private void validerMariage(List<Personne> personnes, Date date, Connection c) throws Exception {
        if (personnes.size() != 2 || personnes.get(0).getId().equals(personnes.get(1).getId())) {
            throw new Exception("Un mariage doit concerner exactement deux personnes distinctes.");
        }
        for (Personne p : personnes) {
            if (p.getDatedeces() != null || age(p.getDatenaissance(), date) < 18) {
                throw new Exception("Les deux conjoints doivent être vivants et majeurs.");
            }
            verifierAucunMariageOuvert(p.getId(), c);
        }
        if (personnes.get(0).getId().equals(personnes.get(1).getIdpere())
                || personnes.get(0).getId().equals(personnes.get(1).getIdmere())
                || personnes.get(1).getId().equals(personnes.get(0).getIdpere())
                || personnes.get(1).getId().equals(personnes.get(0).getIdmere())) {
            throw new Exception("Un parent et son enfant ne peuvent pas se marier.");
        }
        boolean local1 = resideDansCommune(personnes.get(0).getId(), idcommune, c);
        boolean local2 = resideDansCommune(personnes.get(1).getId(), idcommune, c);
        if (!local1 && !local2) {
            throw new Exception("Au moins un conjoint doit résider dans la commune du mariage.");
        }
        if (local1 != local2) {
            if (vide(idlogement) || !idcommune.equals(communeDuLogement(idlogement, c))) {
                throw new Exception("Le logement de destination du conjoint extérieur doit appartenir à la commune du mariage.");
            }
        }
    }

    private void creerMariage(List<Personne> personnes, Date date, Connection c) throws Exception {
        Mariage mariage = new Mariage();
        mariage.setIdconjoint1(personnes.get(0).getId());
        mariage.setIdconjoint2(personnes.get(1).getId());
        mariage.setDatedebut(date);
        mariage.setIdactedebut(id);
        mariage.createObject(refUser(), c);
    }

    private void terminerMariage(List<Personne> personnes, Connection c) throws Exception {
        if (personnes.size() != 2) throw new Exception("Un divorce doit concerner les deux époux.");
        Mariage mariage = mariageOuvert(personnes.get(0).getId(), personnes.get(1).getId(), c);
        if (mariage == null) throw new Exception("Aucun mariage ouvert n'existe entre ces deux personnes.");
        mariage.setIdactefin(id);
        mariage.updateObject(refUser(), c);
    }

    private void validerDemenagement(List<Personne> personnes, Date date, Connection c) throws Exception {
        if (vide(idlogement) || personnes.isEmpty()) {
            throw new Exception("Le logement de destination et les personnes sont obligatoires.");
        }
        verifierGroupeRelie(personnes, c);
        for (Personne personne : personnes) {
            if (personne.getDatedeces() != null) throw new Exception("Une personne décédée ne peut pas déménager.");
            Residence actuelle = residenceActuelle(personne.getId(), c);
            if (actuelle != null && idlogement.equals(actuelle.getIdlogement())) {
                throw new Exception("Le logement de destination est déjà le logement actuel.");
            }
            Residence derniere = derniereResidence(personne.getId(), c);
            if (derniere != null && !date.after(derniere.getDatedebut())) {
                throw new Exception("La date du déménagement doit être postérieure à la résidence actuelle.");
            }
        }
    }

    private void verifierGroupeRelie(List<Personne> personnes, Connection c) throws Exception {
        Set<String> selection = new HashSet<String>();
        for (Personne personne : personnes) selection.add(personne.getId());
        Set<String> atteintes = new HashSet<String>();
        List<String> aVisiter = new ArrayList<String>();
        aVisiter.add(personnes.get(0).getId());

        for (int i = 0; i < aVisiter.size(); i++) {
            String idCourant = aVisiter.get(i);
            if (!atteintes.add(idCourant)) continue;
            Personne courant = rechercherPersonne(idCourant, c);
            if (courant == null) continue;
            ajouterSiSelectionne(aVisiter, selection, courant.getIdpere());
            ajouterSiSelectionne(aVisiter, selection, courant.getIdmere());
            for (Personne candidate : personnes) {
                if (idCourant.equals(candidate.getIdpere()) || idCourant.equals(candidate.getIdmere())) {
                    ajouterSiSelectionne(aVisiter, selection, candidate.getId());
                }
            }
            Mariage ouvert = mariageOuvert(idCourant, null, c);
            if (ouvert != null) {
                String conjoint = idCourant.equals(ouvert.getIdconjoint1())
                        ? ouvert.getIdconjoint2() : ouvert.getIdconjoint1();
                ajouterSiSelectionne(aVisiter, selection, conjoint);
            }
        }

        if (!atteintes.containsAll(selection)) {
            throw new Exception("Les personnes déménagées doivent former un groupe relié par mariage ou filiation.");
        }
    }

    private static void ajouterSiSelectionne(List<String> file, Set<String> selection, String idPersonne) {
        if (idPersonne != null && selection.contains(idPersonne) && !file.contains(idPersonne)) {
            file.add(idPersonne);
        }
    }

    private void appliquerDemenagement(List<Personne> personnes, Date date, Connection c) throws Exception {
        for (Personne personne : personnes) {
            Residence actuelle = residenceActuelle(personne.getId(), c);
            if (actuelle != null) {
                actuelle.setDatefin(date);
                actuelle.updateObject(refUser(), c);
            }
            Residence nouvelle = new Residence();
            nouvelle.setIdpersonne(personne.getId());
            nouvelle.setIdlogement(idlogement);
            nouvelle.setDatedebut(date);
            nouvelle.setIdactedebut(id);
            nouvelle.createObject(refUser(), c);
        }
    }

    private void validerCertificatResidence(List<Personne> personnes, Connection c) throws Exception {
        if (personnes.size() != 1 || personnes.get(0).getDatedeces() != null
                || residenceActuelle(personnes.get(0).getId(), c) == null) {
            throw new Exception("Le titulaire doit être vivant et avoir une résidence actuelle.");
        }
    }

    private void validerCin(List<Personne> personnes, TypeActe type, Connection c) throws Exception {
        if (personnes.size() != 1 || personnes.get(0).getDatedeces() != null
                || age(personnes.get(0).getDatenaissance(), dateacte) < 18) {
            throw new Exception("Une demande de CIN exige un titulaire vivant et majeur.");
        }
        verifierAucuneDemandeCin(personnes.get(0).getId(), c);
        Acte precedent = dernierCin(personnes.get(0).getId(), c);
        if (precedent != null) {
            idacteprecedent = precedent.getId();
        } else if (!vide(idacteprecedent)) {
            throw new Exception("Aucun CIN visé ne peut être renouvelé.");
        }
        Integer dureevalidite = type.getDureevaliditemois();
        if (dureevalidite != null && dureevalidite > 0) {
            Calendar expiration = Calendar.getInstance();
            expiration.setTime(dateacte);
            expiration.add(Calendar.MONTH, dureevalidite);
            dateexpiration = new Date(expiration.getTimeInMillis());
        }
    }

    private void verifierAucuneDemandeCin(String idPersonne, Connection c) throws Exception {
        ActePersonne filtre = new ActePersonne();
        filtre.setIdpersonne(idPersonne);
        ActePersonne[] lignes = (ActePersonne[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idpersonne='" + idPersonne + "'");
        if (lignes == null) return;
        for (ActePersonne ligne : lignes) {
            Acte filtreActe = new Acte();
            filtreActe.setId(ligne.getIdacte());
            Acte[] actes = (Acte[]) CGenUtil.rechercher(filtreActe, null, null, c,
                    " AND etat=1 AND id<>'" + id + "'");
            if (actes == null) continue;
            for (Acte acte : actes) {
                TypeActe type = acte.rechercherType(c);
                if (type != null && "CIN".equals(type.getOperation())) {
                    throw new Exception("Une demande de CIN est déjà en cours pour cette personne.");
                }
            }
        }
    }

    private Acte dernierCin(String idPersonne, Connection c) throws Exception {
        ActePersonne filtre = new ActePersonne();
        filtre.setIdpersonne(idPersonne);
        ActePersonne[] lignes = (ActePersonne[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idpersonne='" + idPersonne + "'");
        Acte dernier = null;
        if (lignes == null) return null;
        for (ActePersonne ligne : lignes) {
            Acte filtreActe = new Acte();
            filtreActe.setId(ligne.getIdacte());
            Acte[] actes = (Acte[]) CGenUtil.rechercher(filtreActe, null, null, c, " AND etat=11");
            if (actes == null || actes.length == 0) continue;
            Acte acte = actes[0];
            TypeActe type = acte.rechercherType(c);
            if (type == null || !"CIN".equals(type.getOperation())) continue;
            if (dernier == null || acte.getDateacte().after(dernier.getDateacte())) dernier = acte;
        }
        return dernier;
    }

    private void validerDocument(TypeActe type, Connection c) throws Exception {
        if (type.getCiblepossible() == 1 && vide(idactecible) && vide(designation)) {
            throw new Exception("Choisissez un acte cible ou indiquez une désignation.");
        }
        if (!vide(idactecible)) {
            Acte cible = chargerCible(c);
            appliquerCible(cible, c);
        }
    }

    private void preparerDepuisCible(TypeActe type, Connection c) throws Exception {
        if (vide(idactecible)) {
            if ((type.getCiblepossible() == 1 || "CERTIFICATION".equals(type.getOperation())
                    || "LEGALISATION".equals(type.getOperation())) && vide(designation)) {
                throw new Exception("Choisissez un acte cible ou indiquez une désignation.");
            }
            return;
        }
        appliquerCible(chargerCible(c), c);
    }

    private Acte chargerCible(Connection c) throws Exception {
        Acte filtre = new Acte();
        filtre.setId(idactecible);
        Acte[] resultats = (Acte[]) CGenUtil.rechercher(filtre, null, null, c, "");
        if (resultats == null || resultats.length == 0
                || resultats[0].getEtat() != ConstanteEtat.getEtatValider()) {
            throw new Exception("L'acte cible doit être visé.");
        }
        Acte cible = resultats[0];
        TypeActe typeCible = cible.rechercherType(c);
        if (typeCible == null || typeCible.getCiblepossible() == 1
                || "CERTIFICATION".equals(typeCible.getOperation())
                || "LEGALISATION".equals(typeCible.getOperation())) {
            throw new Exception("Une certification ou légalisation ne peut pas être une cible.");
        }
        return cible;
    }

    private void appliquerCible(Acte cible, Connection c) throws Exception {
        iddemandeur = cible.getIddemandeur();
        idcommune = cible.getIdcommune();
        dateacte = cible.getDateacte();
        ActePersonne filtre = new ActePersonne();
        filtre.setIdacte(cible.getId());
        ActePersonne[] lignes = (ActePersonne[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idacte='" + cible.getId() + "'");
        List<ClassFille> enfants = new ArrayList<ClassFille>();
        if (lignes != null) {
            for (ActePersonne ligne : lignes) {
                ActePersonne copie = new ActePersonne();
                copie.setIdpersonne(ligne.getIdpersonne());
                enfants.add(copie);
            }
        }
        setFille(enfants);
    }

    private void terminerMariages(String idPersonne, Connection c) throws Exception {
        Mariage filtre = new Mariage();
        Mariage[] mariages = (Mariage[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idactefin IS NULL AND (idconjoint1='" + idPersonne + "' OR idconjoint2='" + idPersonne + "')");
        if (mariages == null) return;
        for (Mariage mariage : mariages) {
            mariage.setIdactefin(id);
            mariage.updateObject(refUser(), c);
        }
    }

    private void verifierAucunMariageOuvert(String idPersonne, Connection c) throws Exception {
        if (mariageOuvert(idPersonne, null, c) != null) {
            throw new Exception("Un conjoint possède déjà un mariage ouvert.");
        }
    }

    private Mariage mariageOuvert(String id1, String id2, Connection c) throws Exception {
        Mariage filtre = new Mariage();
        Mariage[] mariages = (Mariage[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idactefin IS NULL AND (idconjoint1='" + id1 + "' OR idconjoint2='" + id1 + "')");
        if (mariages == null) return null;
        for (Mariage mariage : mariages) {
            if (id2 == null || id2.equals(mariage.getIdconjoint1()) || id2.equals(mariage.getIdconjoint2())) {
                return mariage;
            }
        }
        return null;
    }

    private Residence residenceActuelle(String idPersonne, Connection c) throws Exception {
        if (vide(idPersonne)) return null;
        Residence filtre = new Residence();
        Residence[] residences = (Residence[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idpersonne='" + idPersonne + "' AND datefin IS NULL ORDER BY datedebut DESC");
        return residences == null || residences.length == 0 ? null : residences[0];
    }

    private Residence derniereResidence(String idPersonne, Connection c) throws Exception {
        Residence filtre = new Residence();
        Residence[] residences = (Residence[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idpersonne='" + idPersonne + "' ORDER BY datedebut DESC");
        return residences == null || residences.length == 0 ? null : residences[0];
    }

    private String logementActuel(String idPersonne, Connection c) throws Exception {
        Residence residence = residenceActuelle(idPersonne, c);
        return residence == null ? null : residence.getIdlogement();
    }

    private boolean resideDansCommune(String idPersonne, String commune, Connection c) throws Exception {
        return commune.equals(communeDuLogement(logementActuel(idPersonne, c), c));
    }

    private String communeDuLogement(String idLogement, Connection c) throws Exception {
        if (vide(idLogement)) return null;
        Logement filtreLogement = new Logement();
        filtreLogement.setId(idLogement);
        Logement[] logements = (Logement[]) CGenUtil.rechercher(filtreLogement, null, null, c, "");
        if (logements == null || logements.length == 0) return null;
        Fokontany filtreFokontany = new Fokontany();
        filtreFokontany.setId(logements[0].getIdfokontany());
        Fokontany[] fokontanys = (Fokontany[]) CGenUtil.rechercher(filtreFokontany, null, null, c, "");
        return fokontanys == null || fokontanys.length == 0 ? null : fokontanys[0].getIdcommune();
    }

    private String communeActuelle(String idPersonne, Connection c) throws Exception {
        return communeDuLogement(logementActuel(idPersonne, c), c);
    }

    private void creerDemenagementConjoint(String refUser, Connection c, Set<String> typesEnCours) throws Exception {
        TypeActe type = rechercherType(c);
        if (type == null || !"MARIAGE".equals(type.getOperation())) return;
        List<String> ids = personnes();
        if (ids.size() != 2) return;
        boolean local1 = resideDansCommune(ids.get(0), idcommune, c);
        boolean local2 = resideDansCommune(ids.get(1), idcommune, c);
        if (local1 == local2) return;

        TypeActe filtre = new TypeActe();
        TypeActe[] types = (TypeActe[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND operation='DEMENAGEMENT'");
        if (types == null || types.length == 0) {
            throw new Exception("Aucun type d'acte de déménagement n'est configuré.");
        }

        Acte demenagement = new Acte();
        demenagement.setIdtypeacte(types[0].getId());
        demenagement.setIdcommune(idcommune);
        demenagement.setIddemandeur(iddemandeur);
        demenagement.setDateacte(dateacte);
        demenagement.setDateevenement(dateevenement);
        demenagement.setIdlogement(idlogement);
        ActePersonne personne = new ActePersonne();
        personne.setIdpersonne(local1 ? ids.get(1) : ids.get(0));
        demenagement.setFille(new ClassFille[] { personne });
        demenagement.createObject(refUser, c, typesEnCours);
    }

    private void creerActesRequis(String refUser, Connection c, Set<String> typesEnCours) throws Exception {
        TypeActeNecessaire filtre = new TypeActeNecessaire();
        filtre.setIdtypemere(idtypeacte);
        TypeActeNecessaire[] requis = (TypeActeNecessaire[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idtypemere='" + idtypeacte + "'");
        if (requis == null) return;
        for (TypeActeNecessaire ligne : requis) {
            Acte acteRequis = new Acte();
            acteRequis.setIdtypeacte(ligne.getIdtyperequis());
            acteRequis.setIdcommune(idcommune);
            acteRequis.setIddemandeur(iddemandeur);
            acteRequis.setDateacte(dateacte);
            acteRequis.setDateevenement(dateevenement);

            List<ClassFille> personnesRequises = new ArrayList<ClassFille>();
            for (String idPersonne : personnes()) {
                ActePersonne personne = new ActePersonne();
                personne.setIdpersonne(idPersonne);
                personnesRequises.add(personne);
            }
            acteRequis.setFille(personnesRequises);
            acteRequis.createObject(refUser, c, typesEnCours);
        }
    }

    private static int age(Date naissance, Date date) {
        if (naissance == null || date == null) return 0;
        return java.time.Period.between(naissance.toLocalDate(), date.toLocalDate()).getYears();
    }

    private static boolean vide(String valeur) {
        return valeur == null || valeur.trim().isEmpty() || "null".equalsIgnoreCase(valeur.trim());
    }

    private String refUser() {
        if (getUserEJBBean() == null || getUserEJBBean().getUser() == null) return "0";
        return getUserEJBBean().getUser().getTuppleID();
    }

}
