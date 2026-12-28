package commune;

import bean.CGenUtil;
import bean.ClassFille;
import bean.ClassMere;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjRessource;
import java.sql.Connection;

@ApjRessource(nom = "acte-personne", exposee = false)
public class ActePersonne extends ClassFille {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp
    private String idacte;

    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 255,
            lookup = "personnes")
    private String idpersonne;

    public ActePersonne() throws Exception {
        this.setNomTable("acte_personne");
        this.setNomClasseMere("commune.Acte");
        this.setLiaisonMere("idacte");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("APE", "getseq_acte_personne");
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

    public String getIdacte() {
        return idacte;
    }

    public void setIdacte(String idacte) {
        this.idacte = idacte;
    }

    public String getIdpersonne() {
        return idpersonne;
    }

    public void setIdpersonne(String idpersonne) {
        this.idpersonne = idpersonne;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (idpersonne == null || idpersonne.trim().isEmpty()) {
            throw new ValidationException(
                    "La personne concernée est obligatoire.", "idpersonne");
        }
        String personneId = idpersonne.trim();
        Personne filtrePersonne = new Personne();
        filtrePersonne.setId(personneId);
        Personne[] personnes = (Personne[]) CGenUtil.rechercher(
                filtrePersonne, null, null, c, "");
        if (personnes == null || personnes.length == 0) {
            throw new ValidationException(
                    "La personne sélectionnée n'existe pas.", "idpersonne");
        }

        ClassMere mere = getMere();
        if (mere == null) {
            return;
        }
        ClassFille[] soeurs = mere.getFille();
        int position = -1;
        if (soeurs != null) {
            for (int i = 0; i < soeurs.length; i++) {
                if (soeurs[i] == this) {
                    position = i;
                    break;
                }
            }
            if (position >= 0) {
                for (int i = 0; i < position; i++) {
                    if (soeurs[i] instanceof ActePersonne
                            && personneId.equals(((ActePersonne) soeurs[i]).getIdpersonne())) {
                        throw new ValidationException(
                                "Cette personne est déjà liée à cet acte.", "idpersonne");
                    }
                }
            }
        }

        String idacte = mere.getTuppleID();
        if (idacte == null || idacte.trim().isEmpty() || "0".equals(idacte)) {
            return;
        }
        ActePersonne filtre = new ActePersonne();
        filtre.setIdpersonne(personneId);
        ActePersonne[] existantes = (ActePersonne[]) CGenUtil.rechercher(
                filtre, null, null, c, "");
        if (existantes != null) {
            for (int i = 0; i < existantes.length; i++) {
                ActePersonne existante = existantes[i];
                if (!idacte.equals(existante.getIdacte())) {
                    continue;
                }
                if (id != null && id.equals(existante.getId())) {
                    continue;
                }
                throw new ValidationException(
                        "Cette personne est déjà liée à cet acte.", "idpersonne");
            }
        }
    }

}
