package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjLookup;
import commune.api.registre.TypeFiltre;
import commune.api.annotation.ApjRessource;
import java.sql.Connection;

@ApjRessource(nom = "fokontany", lecture = FokontanyLib.class)
@ApjLookup(nom = "fokontany", recherche = "nom", libelles = {"nom"}, valeur = "id")
public class Fokontany extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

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
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String nom;

    public Fokontany() throws Exception {
        this.setNomTable("fokontany");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("FOK", "getseq_fokontany");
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

    public String getIdcommune() {
        return idcommune;
    }

    public void setIdcommune(String idcommune) {
        this.idcommune = idcommune;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Logement filtre = new Logement();
        Logement[] logements = (Logement[]) CGenUtil.rechercher(filtre, null, null, c,
                " AND idfokontany='" + id + "'");
        if (logements != null && logements.length > 0) {
            throw new Exception("Ce fokontany contient des logements et ne peut pas être supprimé.");
        }
    }

}
