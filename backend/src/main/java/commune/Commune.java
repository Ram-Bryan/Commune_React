package commune;

import bean.ClassMAPTable;
import bean.CGenUtil;
import commune.api.annotation.ApjChamp;
import commune.api.annotation.ApjLookup;
import commune.api.registre.TypeFiltre;
import commune.api.annotation.ApjRessource;
import java.sql.Connection;

@ApjRessource(nom = "communes", lecture = CommuneLib.class)
@ApjLookup(nom = "communes", recherche = "nom", libelles = {"nom"}, valeur = "id")
public class Commune extends ClassMAPTable {
    @ApjChamp(tri = true)
    private String id;

    @ApjChamp(
            ecriture = true,
            obligatoire = true,
            longueurMax = 255,
            tri = true,
            filtre = TypeFiltre.TEXTE)
    private String nom;

    public Commune() throws Exception {
        this.setNomTable("commune");
    }

    @Override
    public void construirePK(Connection c) throws Exception {
        this.preparePk("COM", "getseq_commune");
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

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    @Override
    public void controlerDelete(Connection c) throws Exception {
        Fokontany filtreFokontany = new Fokontany();
        Fokontany[] fokontanys = (Fokontany[]) CGenUtil.rechercher(filtreFokontany, null, null, c,
                " AND idcommune='" + id + "'");
        if (fokontanys != null && fokontanys.length > 0) {
            throw new Exception("Cette commune contient des fokontany et ne peut pas être supprimée.");
        }

        Acte filtreActe = new Acte();
        Acte[] actes = (Acte[]) CGenUtil.rechercher(filtreActe, null, null, c,
                " AND idcommune='" + id + "'");
        if (actes != null && actes.length > 0) {
            throw new Exception("Cette commune est référencée par des actes et ne peut pas être supprimée.");
        }
    }

}
