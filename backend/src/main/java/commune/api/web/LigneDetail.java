package commune.api.web;

/** Origine d'une ligne de détail dans le payload maître/détail. */
final class LigneDetail {
    final String collection;
    final int indice;

    LigneDetail(String collection, int indice) {
        this.collection = collection;
        this.indice = indice;
    }

    String cle() {
        return collection + "[" + indice + "]";
    }

    String cleChamp(String champ) {
        return cle() + "." + champ;
    }

    String prefixe() {
        return cle() + ".";
    }
}
