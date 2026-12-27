import { AbstractControl, FormRecord } from '@angular/forms';
import { ChampMeta, ChampVue, ContexteGeneration } from '../models';

export interface EtatChampGenere {
  derniereValeurAuto: string;
  manuel: boolean;
}

export interface ResultatGeneration {
  valeur?: string;
  etat: EtatChampGenere;
}

/** Prépare l'état d'un champ généré à partir de la valeur chargée. */
export function initialiserGeneration(
  meta: ChampMeta,
  valeur: unknown,
  contexte: ContexteGeneration,
): ResultatGeneration {
  if (!meta.generation) {
    throw new Error(`Le champ "${meta.name}" ne déclare pas de génération automatique.`);
  }
  const candidat = meta.generation.calculer(contexte);
  const actuelle =
    typeof valeur === 'string' ? valeur : typeof valeur === 'number' ? String(valeur) : '';
  if (actuelle.trim() === '') {
    return {
      valeur: candidat !== actuelle ? candidat : undefined,
      etat: { derniereValeurAuto: candidat, manuel: false },
    };
  }
  return {
    etat: { derniereValeurAuto: candidat, manuel: actuelle !== candidat },
  };
}

/** Met à jour l'état après une saisie manuelle dans le champ généré. */
export function etatApresSaisieGeneree(
  etat: EtatChampGenere,
  valeur: unknown,
): EtatChampGenere {
  const texte = typeof valeur === 'string' ? valeur : '';
  if (texte.trim() === '') {
    return { derniereValeurAuto: etat.derniereValeurAuto, manuel: false };
  }
  return {
    derniereValeurAuto: etat.derniereValeurAuto,
    manuel: texte !== etat.derniereValeurAuto,
  };
}

/** Recalcule un champ généré sauf si l'utilisateur l'a modifié manuellement. */
export function appliquerGeneration(
  meta: ChampMeta,
  etat: EtatChampGenere,
  valeurCourante: unknown,
  contexte: ContexteGeneration,
): ResultatGeneration {
  if (!meta.generation) return { etat };
  const candidat = meta.generation.calculer(contexte);
  const actuelle = typeof valeurCourante === 'string' ? valeurCourante : '';
  const prochainEtat: EtatChampGenere = {
    derniereValeurAuto: candidat,
    manuel: etat.manuel,
  };
  if (etat.manuel || actuelle === candidat) {
    return { etat: prochainEtat };
  }
  return { valeur: candidat, etat: prochainEtat };
}

type FormRecordChamps = FormRecord<AbstractControl<unknown>>;

/** Suit l'état des champs générés pour un formulaire donné. */
export class SuiviGenerations {
  private readonly etats = new Map<string, EtatChampGenere>();

  reinitialiser(): void {
    this.etats.clear();
  }

  initialiser(
    form: FormRecordChamps,
    champs: readonly ChampVue[],
    metaDe: (name: string) => ChampMeta,
    contexte: ContexteGeneration,
  ): void {
    this.etats.clear();
    for (const champVue of champs) {
      const meta = metaDe(champVue.name);
      if (!meta.generation) continue;
      const control = form.controls[champVue.name];
      if (!control) continue;
      const { valeur, etat } = initialiserGeneration(meta, control.value, contexte);
      this.etats.set(champVue.name, etat);
      if (valeur !== undefined && control.value !== valeur) {
        control.setValue(valeur, { emitEvent: false });
      }
    }
  }

  signalerSaisie(name: string, valeur: unknown): void {
    const etat = this.etats.get(name);
    if (etat) {
      this.etats.set(name, etatApresSaisieGeneree(etat, valeur));
    }
  }

  appliquer(
    form: FormRecordChamps,
    metaDe: (name: string) => ChampMeta,
    contexte: ContexteGeneration,
  ): void {
    for (const [name, etat] of this.etats) {
      const control = form.controls[name];
      if (!control) continue;
      const meta = metaDe(name);
      const resultat = appliquerGeneration(meta, etat, control.value, contexte);
      if (resultat.valeur !== undefined && control.value !== resultat.valeur) {
        control.setValue(resultat.valeur);
      }
      this.etats.set(name, resultat.etat);
    }
  }
}
