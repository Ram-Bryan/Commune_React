package api.registre;

import api.annotation.ApjChamp;

final class ChampAnnote {
    final String nom;
    final ApjChamp annotation;

    ChampAnnote(String nom, ApjChamp annotation) {
        this.nom = nom;
        this.annotation = annotation;
    }
}
