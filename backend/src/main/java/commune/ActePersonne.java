package commune;

import bean.ClassFille;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjRessource;
import java.sql.Connection;

@ApjRessource(nom = "acte-personne", exposee = false)
public class ActePersonne extends ClassFille {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp
    private String idacte;

    @ApjChamp(ecriture = true, obligatoire = true, longueurMax = 255)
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

}
