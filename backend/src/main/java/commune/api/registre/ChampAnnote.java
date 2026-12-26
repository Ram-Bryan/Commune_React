package commune.api.registre;

import commune.api.annotation.ApjChamp;

final class ChampAnnote {
    final String nom;
    final ApjChamp annotation;

    ChampAnnote(String nom, ApjChamp annotation) {
        this.nom = nom;
        this.annotation = annotation;
    }
}
