package commune;

import bean.CGenUtil;
import bean.ClassMAPTable;
import bean.ValidationException;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjLookup;
import commune.api.annotation.ApjRessource;
import commune.api.registre.TypeFiltre;

import java.sql.Connection;

@ApjRessource(nom = "sexes")
@ApjLookup(nom = "sexes", recherche = "libelle", libelles = {"libelle"}, valeur = "id")
public class Sexe extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 50,
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String libelle;

    public Sexe() throws Exception {
        this.setNomTable("sexe");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("SEX", "getseq_sexe");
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

    public String getLibelle() {
        return libelle;
    }

    public void setLibelle(String libelle) {
        this.libelle = libelle;
    }

    @Override
    public void controler(Connection c) throws Exception {
        if (libelle == null || libelle.trim().isEmpty()) {
            throw new ValidationException("Le libellé du sexe est obligatoire.", "libelle");
        }
    }

    @Override
    public int updateObject(String refUser, Connection c) throws Exception {
        controler(c);
        return super.updateObject(refUser, c);
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Personne filtre = new Personne();
        filtre.addAttributRecherchePrecis("idsexe");
        filtre.setIdsexe(id);
        Personne[] personnes = (Personne[]) CGenUtil.rechercher(filtre, null, null, c, "");
        if (personnes != null && personnes.length > 0) {
            throw new ValidationException(
                    "Ce sexe est utilisé par des personnes et ne peut pas être supprimé.", "id");
        }
    }

}
