package achat;

import api.annotation.ApjChamp;

public class DemandeAchatFilleLib extends DemandeAchatFille {

    @ApjChamp
    private String idproduitlib;
    @ApjChamp
    private String unite;

    public DemandeAchatFilleLib() throws Exception {
        setNomTable("APJ_DMDACHATFILLE_LIB");
    }

    public String getIdproduitlib() {
        return idproduitlib;
    }

    public void setIdproduitlib(String idproduitlib) {
        this.idproduitlib = idproduitlib;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }
}
