import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import {
  appliquerChampsCalcules,
  champEstLectureSeule,
  champEstVisible,
  construireLignesSaisie,
  construireValeursInitiales,
  creerContexte,
  erreursServeur,
  ligneSaisieEstVide,
  messageErreur,
  serialiserLignesSaisie,
  serialiserValeurs,
  validerChamps,
  validerLignesSaisie,
} from '../engine';
import type {
  ChampDefinition,
  ContexteChamp,
  DefinitionSaisieMultiple,
  ModeEcran,
  OptionChamp,
} from '../modeles';

interface LigneSaisie {
  cle: number;
  valeurs: Record<string, unknown>;
  enregistree: boolean;
  erreurs: Record<string, string>;
}

/**
 * Saisie multi-lignes / tableau du moteur d'affichage.
 *
 * Transposition déclarative de `PageInsertTableau`, `PageInsertMultiple` et
 * `PageUpdateTableau` : lignes dynamiques, champs communs facultatifs
 * (entête / parent), validation et sérialisation par ligne, enregistrement
 * séquentiel via `SourceDonnees.enregistrer`, erreurs serveur par ligne et
 * reprise sans doublon des lignes déjà enregistrées.
 */
@Component({
  selector: 'apj-moteur-saisie-multiple',
  standalone: true,
  template: `
    <main class="page-shell">
      <header class="page-heading">
        <div>
          <p class="eyebrow">{{ definition().rubrique ?? 'Registres' }}</p>
          <h1>{{ definition().titre }}</h1>
          @if (definition().description) {
            <p class="description">{{ definition().description }}</p>
          }
        </div>
      </header>

      @if (erreurGlobale()) {
        <p class="error" role="alert">{{ erreurGlobale() }}</p>
      }

      <form
        class="page-card moteur-form"
        novalidate
        (submit)="soumettre(); $event.preventDefault()">
        @if (champsCommunsVisibles().length > 0) {
          <section class="moteur-section">
            @if (definition().titreCommuns) {
              <h2>{{ definition().titreCommuns }}</h2>
            }
            <div class="moteur-champs">
              @for (champ of champsCommunsVisibles(); track champ.nom) {
                <div class="moteur-champ">
                  @if (champ.type === 'checkbox') {
                    <label class="moteur-checkbox">
                      <input
                        type="checkbox"
                        [checked]="valeurBooleenneCommune(champ.nom)"
                        [disabled]="champLectureSeuleCommune(champ)"
                        (change)="majCommuneBooleen(champ.nom, $event)" />
                      <span>
                        {{ champ.libelle }}
                        @if (champ.requis) { <span class="requis">*</span> }
                      </span>
                    </label>
                  } @else if (champ.type === 'compteur') {
                    <span class="moteur-libelle">{{ champ.libelle }}</span>
                    <output class="moteur-compteur">
                      {{ valeurTexteCommune(champ.nom) || '—' }}
                    </output>
                  } @else {
                    <label>
                      <span class="moteur-libelle">
                        {{ champ.libelle }}
                        @if (champ.requis) { <span class="requis">*</span> }
                      </span>
                      @switch (champ.type ?? 'text') {
                        @case ('select') {
                          <select
                            [value]="valeurTexteCommune(champ.nom)"
                            [disabled]="champLectureSeuleCommune(champ) || optionsEnChargement(champ)"
                            [attr.aria-invalid]="erreurCommune(champ.nom) ? 'true' : null"
                            (change)="majCommuneTexte(champ.nom, $event)">
                            <option value="">Sélectionner…</option>
                            @for (option of optionsChamp(champ); track option.value) {
                              <option [value]="option.value">{{ option.label }}</option>
                            }
                          </select>
                        }
                        @case ('textarea') {
                          <textarea
                            [value]="valeurTexteCommune(champ.nom)"
                            [placeholder]="champ.placeholder ?? ''"
                            [readonly]="champLectureSeuleCommune(champ)"
                            (input)="majCommuneTexte(champ.nom, $event)"></textarea>
                        }
                        @case ('autocomplete') {
                          <input
                            type="text"
                            [value]="valeurTexteCommune(champ.nom)"
                            [attr.list]="'moteur-multi-options-communs-' + champ.nom"
                            [placeholder]="champ.placeholder ?? ''"
                            [readonly]="champLectureSeuleCommune(champ)"
                            (input)="majCommuneTexte(champ.nom, $event)" />
                          <datalist [id]="'moteur-multi-options-communs-' + champ.nom">
                            @for (option of optionsChamp(champ); track option.value) {
                              <option [value]="option.value">{{ option.label }}</option>
                            }
                          </datalist>
                        }
                        @default {
                          <input
                            [type]="typeInput(champ)"
                            [value]="valeurTexteCommune(champ.nom)"
                            [placeholder]="champ.placeholder ?? ''"
                            [attr.min]="champ.min ?? null"
                            [attr.max]="champ.max ?? null"
                            [attr.step]="champ.type === 'number' ? 'any' : null"
                            [readonly]="champLectureSeuleCommune(champ)"
                            [disabled]="champLectureSeuleCommune(champ)"
                            (input)="majCommuneTexte(champ.nom, $event)" />
                        }
                      }
                    </label>
                  }

                  @if (optionsEnChargement(champ)) {
                    <p class="aide" role="status">Chargement des options…</p>
                  }
                  @if (optionsErreurChamp(champ)) {
                    <p class="erreur-champ" role="alert">{{ optionsErreurChamp(champ) }}</p>
                  }
                  @if (erreurCommune(champ.nom)) {
                    <p class="erreur-champ" role="alert">{{ erreurCommune(champ.nom) }}</p>
                  }
                  @if (champ.aide) {
                    <p class="aide">{{ champ.aide }}</p>
                  }
                </div>
              }
            </div>
          </section>
        }

        <section class="moteur-section">
          @if (definition().titreLignes) {
            <h2>{{ definition().titreLignes }}</h2>
          }

          @if (chargement()) {
            <p class="aide" role="status">Chargement…</p>
          }

          <div class="table-scroll">
            <table class="table-saisie">
              <thead>
                <tr>
                  @for (champ of colonnesVisibles(); track champ.nom) {
                    <th scope="col">
                      {{ champ.libelle }}
                      @if (champ.requis) { <span class="requis">*</span> }
                    </th>
                  }
                  <th scope="col" class="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (ligne of lignes(); track ligne.cle; let i = $index) {
                  <tr [class.ligne-enregistree]="ligne.enregistree">
                    @for (champ of colonnesVisibles(); track champ.nom) {
                      <td>
                        @if (champVisibleLigne(champ, ligne)) {
                          @if (champ.type === 'checkbox') {
                            <input
                              type="checkbox"
                              [attr.aria-label]="champ.libelle + ' ligne ' + (i + 1)"
                              [checked]="valeurBooleenneLigne(ligne, champ.nom)"
                              [disabled]="champLectureSeuleLigne(champ, ligne)"
                              (change)="majLigneBooleen(ligne.cle, champ.nom, $event)" />
                          } @else if (champ.type === 'compteur' || champ.type === 'computed') {
                            <output
                              class="moteur-compteur"
                              [attr.aria-label]="champ.libelle + ' ligne ' + (i + 1)">
                              {{ valeurTexteLigne(ligne, champ.nom) || '—' }}
                            </output>
                          } @else {
                            @switch (champ.type ?? 'text') {
                              @case ('select') {
                                <select
                                  [attr.aria-label]="champ.libelle + ' ligne ' + (i + 1)"
                                  [value]="valeurTexteLigne(ligne, champ.nom)"
                                  [disabled]="
                                    champLectureSeuleLigne(champ, ligne) ||
                                    optionsEnChargement(champ)
                                  "
                                  [attr.aria-invalid]="erreurLigne(ligne, champ.nom) ? 'true' : null"
                                  (change)="majLigneTexte(ligne.cle, champ.nom, $event)">
                                  <option value="">Sélectionner…</option>
                                  @for (option of optionsChamp(champ); track option.value) {
                                    <option [value]="option.value">{{ option.label }}</option>
                                  }
                                </select>
                              }
                              @case ('textarea') {
                                <textarea
                                  [attr.aria-label]="champ.libelle + ' ligne ' + (i + 1)"
                                  [value]="valeurTexteLigne(ligne, champ.nom)"
                                  [placeholder]="champ.placeholder ?? ''"
                                  [readonly]="champLectureSeuleLigne(champ, ligne)"
                                  [attr.aria-invalid]="erreurLigne(ligne, champ.nom) ? 'true' : null"
                                  (input)="majLigneTexte(ligne.cle, champ.nom, $event)"></textarea>
                              }
                              @case ('upload') {
                                <input
                                  type="file"
                                  [attr.aria-label]="champ.libelle + ' ligne ' + (i + 1)"
                                  [disabled]="champLectureSeuleLigne(champ, ligne)"
                                  (change)="majLigneFichier(ligne.cle, champ.nom, $event)" />
                              }
                              @case ('autocomplete') {
                                <input
                                  type="text"
                                  [attr.aria-label]="champ.libelle + ' ligne ' + (i + 1)"
                                  [value]="valeurTexteLigne(ligne, champ.nom)"
                                  [attr.list]="'moteur-multi-options-' + champ.nom + '-' + ligne.cle"
                                  [placeholder]="champ.placeholder ?? ''"
                                  [readonly]="champLectureSeuleLigne(champ, ligne)"
                                  (input)="majLigneTexte(ligne.cle, champ.nom, $event)" />
                                <datalist [id]="'moteur-multi-options-' + champ.nom + '-' + ligne.cle">
                                  @for (option of optionsChamp(champ); track option.value) {
                                    <option [value]="option.value">{{ option.label }}</option>
                                  }
                                </datalist>
                              }
                              @default {
                                <input
                                  [type]="typeInput(champ)"
                                  [attr.aria-label]="champ.libelle + ' ligne ' + (i + 1)"
                                  [value]="valeurTexteLigne(ligne, champ.nom)"
                                  [placeholder]="champ.placeholder ?? ''"
                                  [attr.min]="champ.min ?? null"
                                  [attr.max]="champ.max ?? null"
                                  [attr.step]="champ.type === 'number' ? 'any' : null"
                                  [readonly]="champLectureSeuleLigne(champ, ligne)"
                                  [disabled]="champLectureSeuleLigne(champ, ligne)"
                                  [attr.aria-invalid]="erreurLigne(ligne, champ.nom) ? 'true' : null"
                                  (input)="majLigneTexte(ligne.cle, champ.nom, $event)" />
                              }
                            }
                          }

                          @if (optionsEnChargement(champ) && i === 0) {
                            <p class="aide" role="status">Chargement des options…</p>
                          }
                          @if (optionsErreurChamp(champ) && i === 0) {
                            <p class="erreur-champ" role="alert">{{ optionsErreurChamp(champ) }}</p>
                          }
                          @if (erreurLigne(ligne, champ.nom)) {
                            <p class="erreur-champ" role="alert">{{ erreurLigne(ligne, champ.nom) }}</p>
                          }
                        }
                      </td>
                    }
                    <td class="col-actions">
                      @if (ligne.enregistree) {
                        <span class="badge-enregistree">Enregistrée</span>
                      } @else {
                        <button
                          type="button"
                          class="secondaire bouton-ligne"
                          [attr.aria-label]="'Supprimer la ligne ' + (i + 1)"
                          [disabled]="chargement() || !suppressionAutorisee(ligne)"
                          (click)="supprimerLigne(ligne.cle)">
                          Supprimer
                        </button>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td class="etat-vide" [attr.colspan]="colonnesVisibles().length + 1">
                      {{ definition().messageVide ?? 'Aucune ligne à saisir.' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="actions-lignes">
            <button
              type="button"
              class="secondaire"
              [disabled]="chargement()"
              (click)="ajouterLigne()">
              {{ definition().libelleAjouterLigne ?? 'Ajouter une ligne' }}
            </button>
          </div>
        </section>

        <div class="actions">
          <button type="submit" [disabled]="chargement()">
            {{ chargement() ? 'Enregistrement…' : (definition().libelleEnregistrer ?? 'Enregistrer') }}
          </button>
          <button type="button" class="secondaire" (click)="annuler.emit()">Annuler</button>
        </div>
      </form>
    </main>
  `,
  styles: [`
    .page-shell { max-width: 78rem; margin: 0 auto; padding: 2rem 1.25rem; color: #172033; }
    .page-heading { margin-bottom: 1.5rem; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; text-transform: uppercase; font-size: .8rem; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { color: #64748b; }
    .page-card { padding: 1.25rem; border: 1px solid #e2e8f0; border-radius: .65rem; background: #fff; }
    .moteur-form { display: grid; gap: 1.25rem; }
    .moteur-section { display: grid; gap: .75rem; min-width: 0; }
    .moteur-section h2 { margin: 0; font-size: 1.05rem; }
    .moteur-champs { display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: 1rem; }
    .moteur-champ { display: grid; gap: .35rem; align-content: start; }
    .moteur-libelle { display: block; margin-bottom: .35rem; font-size: .9rem; color: #334155; }
    input, select, textarea { width: 100%; box-sizing: border-box; font: inherit; padding: .6rem; border: 1px solid #cbd5e1; border-radius: .4rem; background: #fff; }
    textarea { min-height: 5rem; resize: vertical; }
    input[readonly], input:disabled, select:disabled, textarea:readonly { background: #f1f5f9; color: #64748b; }
    input[aria-invalid="true"], select[aria-invalid="true"], textarea[aria-invalid="true"] { border-color: #b91c1c; }
    .moteur-checkbox { display: flex; align-items: center; gap: .5rem; }
    .moteur-checkbox input { width: auto; }
    .moteur-compteur { display: block; padding: .5rem; border: 1px solid #e2e8f0; border-radius: .4rem; background: #f8fafc; font-weight: 600; }
    .requis { color: #b91c1c; }
    .aide { margin: 0; color: #64748b; font-size: .8rem; }
    .erreur-champ, .error { margin: 0; padding: .5rem .75rem; border-radius: .4rem; background: #fee2e2; color: #991b1b; }
    .error { margin-bottom: 1rem; }
    .table-scroll { overflow-x: auto; }
    .table-saisie { width: 100%; border-collapse: collapse; }
    .table-saisie th, .table-saisie td { padding: .45rem; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
    .table-saisie th { background: #f8fafc; color: #334155; font-size: .85rem; white-space: nowrap; }
    .table-saisie td { min-width: 9rem; }
    .table-saisie td.col-actions { min-width: 7rem; }
    .ligne-enregistree td { background: #f0fdf4; }
    .badge-enregistree { display: inline-block; padding: .35rem .55rem; border-radius: .35rem; background: #dcfce7; color: #166534; font-size: .85rem; font-weight: 600; }
    .etat-vide { text-align: center; color: #64748b; padding: 1.5rem .7rem; }
    .actions-lignes { display: flex; gap: .6rem; }
    .actions { display: flex; gap: .6rem; padding-top: .5rem; }
    button { font: inherit; padding: .6rem .9rem; border: 0; border-radius: .4rem; cursor: pointer; background: #1d4ed8; color: #fff; }
    button:disabled { opacity: .6; cursor: not-allowed; }
    .secondaire { background: #e2e8f0; color: #172033; }
    .bouton-ligne { padding: .4rem .55rem; font-size: .85rem; }
  `],
})
export class MoteurSaisieMultipleComponent<T extends object> implements OnInit {
  readonly definition = input.required<DefinitionSaisieMultiple<T>>();
  /** Identifiants à charger via `source.charger` pour l'édition multiple. */
  readonly identifiants = input<readonly string[] | null>(null);
  readonly enregistrer = output<readonly T[]>();
  readonly annuler = output<void>();

  readonly lignes = signal<LigneSaisie[]>([]);
  readonly valeursCommunes = signal<Record<string, unknown>>({});
  readonly erreursCommunes = signal<Record<string, string>>({});
  readonly chargement = signal(false);
  readonly erreurGlobale = signal('');
  readonly optionsDynamiques = signal<Record<string, readonly OptionChamp[]>>({});
  readonly chargementOptions = signal<Record<string, boolean>>({});
  readonly erreurOptions = signal<Record<string, string>>({});

  readonly champsCommuns = computed(() => this.definition().champsCommuns ?? []);
  readonly champs = computed(() => this.definition().champs);
  readonly cleLigne = computed(() => this.definition().cleLigne ?? 'id');

  readonly mode = computed<ModeEcran>(() => {
    const definition = this.definition();
    if (definition.mode) {
      return definition.mode;
    }
    const aDesLignesInitiales = (definition.lignesInitiales?.length ?? 0) > 0;
    const aDesIdentifiants = (this.identifiants()?.length ?? 0) > 0;
    return aDesLignesInitiales || aDesIdentifiants ? 'modification' : 'creation';
  });

  readonly champsCommunsVisibles = computed<readonly ChampDefinition[]>(() => {
    const contexte = creerContexte(this.valeursCommunes(), this.mode());
    return this.champsCommuns().filter((champ) => champEstVisible(champ, contexte));
  });

  readonly colonnesVisibles = computed<readonly ChampDefinition[]>(() => {
    const premiere = this.lignes()[0]?.valeurs ?? {};
    const contexte = creerContexte(
      { ...this.valeursCommunes(), ...premiere },
      this.mode(),
    );
    const colonnes = this.champs().filter((champ) => champEstVisible(champ, contexte));
    return colonnes.length > 0 ? colonnes : this.champs();
  });

  private compteurCle = 0;
  private readonly sequencesOptions = new Map<string, number>();
  private readonly resultats = new Map<number, T>();

  ngOnInit(): void {
    const definition = this.definition();
    const champsCommuns = this.champsCommuns();
    const valeursCommunes = construireValeursInitiales(
      champsCommuns,
      definition.valeursInitiales as Readonly<Record<string, unknown>> | undefined,
    );
    this.valeursCommunes.set(
      appliquerChampsCalcules(champsCommuns, valeursCommunes, this.mode()),
    );

    const identifiantsChargeables = (this.identifiants() ?? []).filter(
      (identifiant) => identifiant.trim() !== '',
    );
    if (
      identifiantsChargeables.length > 0 &&
      definition.source.charger &&
      (definition.lignesInitiales?.length ?? 0) === 0
    ) {
      void this.chargerLignesParIdentifiants(identifiantsChargeables);
      return;
    }

    this.initialiserLignes(definition.lignesInitiales ?? []);
    this.chargerToutesOptions();
  }

  typeInput(champ: ChampDefinition): string {
    switch (champ.type) {
      case 'number':
      case 'date':
      case 'email':
        return champ.type;
      default:
        return 'text';
    }
  }

  valeurTexteCommune(nom: string): string {
    const valeur = this.valeursCommunes()[nom];
    return valeur === null || valeur === undefined ? '' : String(valeur);
  }

  valeurBooleenneCommune(nom: string): boolean {
    return this.valeursCommunes()[nom] === true;
  }

  valeurTexteLigne(ligne: LigneSaisie, nom: string): string {
    const valeur = ligne.valeurs[nom];
    return valeur === null || valeur === undefined ? '' : String(valeur);
  }

  valeurBooleenneLigne(ligne: LigneSaisie, nom: string): boolean {
    return ligne.valeurs[nom] === true;
  }

  erreurCommune(nom: string): string {
    return this.erreursCommunes()[nom] ?? '';
  }

  erreurLigne(ligne: LigneSaisie, nom: string): string {
    return ligne.erreurs[nom] ?? '';
  }

  optionsChamp(champ: ChampDefinition): readonly OptionChamp[] {
    return this.optionsDynamiques()[champ.nom] ?? champ.options ?? [];
  }

  optionsEnChargement(champ: ChampDefinition): boolean {
    return this.chargementOptions()[champ.nom] === true;
  }

  optionsErreurChamp(champ: ChampDefinition): string {
    return this.erreurOptions()[champ.nom] ?? '';
  }

  champLectureSeuleCommune(champ: ChampDefinition): boolean {
    return champEstLectureSeule(
      champ,
      creerContexte(this.valeursCommunes(), this.mode()),
    );
  }

  champVisibleLigne(champ: ChampDefinition, ligne: LigneSaisie): boolean {
    return champEstVisible(
      champ,
      creerContexte({ ...this.valeursCommunes(), ...ligne.valeurs }, this.mode()),
    );
  }

  champLectureSeuleLigne(champ: ChampDefinition, ligne: LigneSaisie): boolean {
    if (ligne.enregistree) {
      return true;
    }
    return champEstLectureSeule(
      champ,
      creerContexte({ ...this.valeursCommunes(), ...ligne.valeurs }, this.mode()),
    );
  }

  suppressionAutorisee(ligne: LigneSaisie): boolean {
    if (this.lignes().length <= 1) {
      return false;
    }
    if (ligne.enregistree) {
      return false;
    }
    return !(this.mode() === 'modification' && this.identifiantLigne(ligne) !== null);
  }

  majCommuneTexte(nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    this.majCommune(nom, cible?.value ?? '');
  }

  majCommuneBooleen(nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | null;
    this.majCommune(nom, cible?.checked ?? false);
  }

  majLigneTexte(cle: number, nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    this.majLigne(cle, nom, cible?.value ?? '');
  }

  majLigneBooleen(cle: number, nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | null;
    this.majLigne(cle, nom, cible?.checked ?? false);
  }

  majLigneFichier(cle: number, nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | null;
    this.majLigne(cle, nom, cible?.files?.[0] ?? null);
  }

  ajouterLigne(): void {
    if (this.chargement()) {
      return;
    }
    const valeurs = construireValeursInitiales(this.champs(), undefined);
    this.lignes.update((lignes) => [...lignes, this.creerLigne(valeurs)]);
    this.erreurGlobale.set('');
  }

  supprimerLigne(cle: number): void {
    if (this.chargement()) {
      return;
    }
    const ligne = this.lignes().find((candidate) => candidate.cle === cle);
    if (!ligne || !this.suppressionAutorisee(ligne)) {
      return;
    }
    this.resultats.delete(cle);
    this.lignes.update((lignes) => lignes.filter((candidate) => candidate.cle !== cle));
  }

  async soumettre(): Promise<void> {
    if (this.chargement()) {
      return;
    }
    const definition = this.definition();
    const mode = this.mode();
    const champs = this.champs();
    const champsCommuns = this.champsCommuns();
    const communes = this.valeursCommunes();

    this.erreurGlobale.set('');
    const erreursCommunes = validerChamps(champsCommuns, communes, mode);
    this.erreursCommunes.set(erreursCommunes);

    const lignesCourantes = this.lignes();
    const actives = lignesCourantes.map((ligne) => {
      if (ligne.enregistree) {
        return false;
      }
      if (mode === 'modification' && this.identifiantLigne(ligne) !== null) {
        return true;
      }
      return !ligneSaisieEstVide(champs, ligne.valeurs, communes, mode);
    });

    const erreursParIndex = validerLignesSaisie(
      champs,
      lignesCourantes.map((ligne) => ligne.valeurs),
      mode,
      { communs: communes, actives },
    );

    if (
      Object.keys(erreursCommunes).length > 0 ||
      Object.keys(erreursParIndex).length > 0
    ) {
      this.lignes.set(
        lignesCourantes.map((ligne, index) => ({
          ...ligne,
          erreurs: erreursParIndex[index] ?? {},
        })),
      );
      return;
    }

    if (!actives.some(Boolean)) {
      if (lignesCourantes.length > 0 && lignesCourantes.every((ligne) => ligne.enregistree)) {
        this.emettreResultats();
        return;
      }
      this.erreurGlobale.set('Renseignez au moins une ligne avant d’enregistrer.');
      this.lignes.set(
        lignesCourantes.map((ligne) => ({ ...ligne, erreurs: {} })),
      );
      return;
    }

    const enregistrer = definition.source.enregistrer;
    if (!enregistrer) {
      this.erreurGlobale.set('Enregistrement non configuré pour cette source.');
      return;
    }

    const communsSerialises = serialiserValeurs(champsCommuns, communes, mode);
    const lignesAEnregistrer = serialiserLignesSaisie<T>(
      champs,
      lignesCourantes.map((ligne) => ligne.valeurs),
      mode,
      { communs: communes, communsSerialises, actives },
    );

    this.chargement.set(true);
    let echec = false;

    for (const { index, donnees } of lignesAEnregistrer) {
      const cle = lignesCourantes[index]?.cle;
      const ligne = this.lignes().find((candidate) => candidate.cle === cle);
      if (!ligne) {
        continue;
      }
      const identifiant = this.identifiantLigne(ligne) ?? undefined;

      try {
        const resultat = await enregistrer(donnees, identifiant);
        this.resultats.set(ligne.cle, resultat);
        this.majLigneParCle(ligne.cle, (courante) => ({
          ...courante,
          enregistree: identifiant === undefined ? true : courante.enregistree,
          erreurs: {},
        }));
      } catch (error: unknown) {
        const serveur = erreursServeur(error, 'Impossible d’enregistrer les lignes.');
        const erreursLigne: Record<string, string> = {};
        const erreursCommunesMaj: Record<string, string> = { ...this.erreursCommunes() };
        for (const [nom, message] of Object.entries(serveur.champs)) {
          if (champsCommuns.some((champ) => champ.nom === nom)) {
            erreursCommunesMaj[nom] = message;
          } else {
            erreursLigne[nom] = message;
          }
        }
        if (Object.keys(erreursCommunesMaj).length > 0) {
          this.erreursCommunes.set(erreursCommunesMaj);
        }
        this.majLigneParCle(ligne.cle, (courante) => ({
          ...courante,
          erreurs: erreursLigne,
        }));
        this.erreurGlobale.set(`Ligne ${index + 1} : ${serveur.global}`);
        echec = true;
        break;
      }
    }

    this.chargement.set(false);
    if (echec) {
      return;
    }
    this.emettreResultats();
  }

  private emettreResultats(): void {
    const resultats = this.lignes()
      .map((ligne) => this.resultats.get(ligne.cle))
      .filter((resultat): resultat is T => resultat !== undefined);
    this.enregistrer.emit(resultats);
  }

  private initialiserLignes(
    initiales: readonly Readonly<Record<string, unknown>>[],
  ): void {
    const definition = this.definition();
    const brutes = construireLignesSaisie(this.champs(), {
      lignesInitiales: initiales,
      nombreLignesInitial: definition.nombreLignesInitial,
    });
    this.lignes.set(brutes.map((valeurs) => this.creerLigne(valeurs)));
  }

  private async chargerLignesParIdentifiants(ids: readonly string[]): Promise<void> {
    const charger = this.definition().source.charger;
    if (!charger) {
      return;
    }
    this.chargement.set(true);
    this.erreurGlobale.set('');
    try {
      const donnees: Record<string, unknown>[] = [];
      for (const id of ids) {
        const element = await charger(id);
        donnees.push(element as unknown as Record<string, unknown>);
      }
      this.lignes.set(donnees.map((valeurs) => this.creerLigne({ ...valeurs })));
      this.chargerToutesOptions();
    } catch (error: unknown) {
      this.erreurGlobale.set(
        messageErreur(error, 'Impossible de charger les lignes à modifier.'),
      );
      this.initialiserLignes([]);
    } finally {
      this.chargement.set(false);
    }
  }

  private creerLigne(valeurs: Record<string, unknown>): LigneSaisie {
    this.compteurCle += 1;
    return {
      cle: this.compteurCle,
      valeurs: this.recalculerLigne({ ...valeurs }),
      enregistree: false,
      erreurs: {},
    };
  }

  private recalculerLigne(valeurs: Record<string, unknown>): Record<string, unknown> {
    const champs = this.champs();
    const calculees = appliquerChampsCalcules(
      champs,
      { ...this.valeursCommunes(), ...valeurs },
      this.mode(),
    );
    const resultat: Record<string, unknown> = { ...valeurs };
    for (const champ of champs) {
      if (champ.type === 'computed' && champ.nom in calculees) {
        resultat[champ.nom] = calculees[champ.nom];
      }
    }
    return resultat;
  }

  private identifiantLigne(ligne: LigneSaisie): string | null {
    const valeur = ligne.valeurs[this.cleLigne()];
    if (valeur === null || valeur === undefined) {
      return null;
    }
    const texte = String(valeur).trim();
    return texte === '' ? null : texte;
  }

  private majCommune(nom: string, valeur: unknown): void {
    const champsCommuns = this.champsCommuns();
    const calculees = appliquerChampsCalcules(
      champsCommuns,
      { ...this.valeursCommunes(), [nom]: valeur },
      this.mode(),
    );
    this.valeursCommunes.set(calculees);
    this.lignes.update((lignes) =>
      lignes.map((ligne) => ({
        ...ligne,
        valeurs: this.recalculerLigne(ligne.valeurs),
      })),
    );
    if (this.erreursCommunes()[nom]) {
      this.erreursCommunes.update((erreurs) => {
        const suivantes = { ...erreurs };
        delete suivantes[nom];
        return suivantes;
      });
    }
    this.erreurGlobale.set('');
    this.rechargerOptionsDependantes(nom);
  }

  private majLigne(cle: number, nom: string, valeur: unknown): void {
    this.lignes.update((lignes) =>
      lignes.map((ligne) => {
        if (ligne.cle !== cle || ligne.enregistree) {
          return ligne;
        }
        const erreurs = { ...ligne.erreurs };
        delete erreurs[nom];
        return {
          ...ligne,
          erreurs,
          valeurs: this.recalculerLigne({ ...ligne.valeurs, [nom]: valeur }),
        };
      }),
    );
    this.erreurGlobale.set('');
  }

  private majLigneParCle(
    cle: number,
    transformation: (ligne: LigneSaisie) => LigneSaisie,
  ): void {
    this.lignes.update((lignes) =>
      lignes.map((ligne) => (ligne.cle === cle ? transformation(ligne) : ligne)),
    );
  }

  private contexteOptions(): ContexteChamp {
    const premiere = this.lignes()[0]?.valeurs ?? {};
    return creerContexte(
      { ...this.valeursCommunes(), ...premiere },
      this.mode(),
    );
  }

  private chargerToutesOptions(): void {
    const vus = new Set<string>();
    for (const champ of [...this.champsCommuns(), ...this.champs()]) {
      if (vus.has(champ.nom)) {
        continue;
      }
      vus.add(champ.nom);
      if (champ.optionsSource) {
        void this.chargerOptions(champ);
      }
    }
  }

  private rechargerOptionsDependantes(nomChange: string): void {
    const vus = new Set<string>();
    for (const champ of [...this.champsCommuns(), ...this.champs()]) {
      if (vus.has(champ.nom) || !champ.optionsSource) {
        continue;
      }
      vus.add(champ.nom);
      if (champ.dependDe?.includes(nomChange)) {
        void this.chargerOptions(champ);
      }
    }
  }

  private async chargerOptions(champ: ChampDefinition): Promise<void> {
    const source = champ.optionsSource;
    if (!source) {
      return;
    }
    const nom = champ.nom;
    const requete = (this.sequencesOptions.get(nom) ?? 0) + 1;
    this.sequencesOptions.set(nom, requete);
    this.chargementOptions.update((etats) => ({ ...etats, [nom]: true }));
    this.erreurOptions.update((erreurs) => {
      const suivantes = { ...erreurs };
      delete suivantes[nom];
      return suivantes;
    });

    try {
      const options = await source(this.contexteOptions());
      if (this.sequencesOptions.get(nom) !== requete) {
        return;
      }
      this.optionsDynamiques.update((toutes) => ({ ...toutes, [nom]: options }));
    } catch (error: unknown) {
      if (this.sequencesOptions.get(nom) !== requete) {
        return;
      }
      this.erreurOptions.update((erreurs) => ({
        ...erreurs,
        [nom]: messageErreur(error, 'Impossible de charger les options.'),
      }));
    } finally {
      if (this.sequencesOptions.get(nom) === requete) {
        this.chargementOptions.update((etats) => ({ ...etats, [nom]: false }));
      }
    }
  }
}
