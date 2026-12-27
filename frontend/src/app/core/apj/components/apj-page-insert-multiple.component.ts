import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, inject } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormGroup,
  FormRecord,
  ReactiveFormsModule,
} from '@angular/forms';
import { map } from 'rxjs';
import { apiProblemMessage } from '../../api/api-error';
import {
  ApjLookupOption,
  ApjMetaService,
  ApjPageState,
  ApjResourceDefinition,
  ApjResourceService,
} from '../services';
import {
  ChampMeta,
  ChampVue,
  ContexteGeneration,
  LigneDetail,
  PayloadMaitreDetail,
  ReponseMaitreDetail,
} from '../models';
import { metaDuChamp } from './apj-field-mapping';
import { ApjFormFieldComponent } from './apj-form-field.component';
import {
  ApjFormRecord,
  champEstObligatoire,
  creerControleChamp,
  effacerErreurServeur,
  libelleInitialChamp,
} from './apj-form-helpers';
import { SuiviGenerations } from './apj-generation';
import { erreursChamp } from './apj-form-validation';

@Component({
  selector: 'apj-page-insert-multiple',
  standalone: true,
  imports: [ReactiveFormsModule, ApjFormFieldComponent],
  template: `
    @if (state.loading()) {
      <p role="status">Chargement ou enregistrement…</p>
    }
    @if (state.error()) {
      <p class="error" role="alert">{{ messageErreur }}</p>
    }
    <form [formGroup]="form" (ngSubmit)="enregistrer()">
      <header class="heading">
        <h1>{{ id ? (page.editTitle ?? 'Modifier ' + resource.label.toLowerCase()) : page.title }}</h1>
      </header>

      <section class="page-card" formGroupName="parent">
        <h2>Informations générales</h2>
        <div class="form-grid">
          @for (champVue of champsParent; track champVue.name) {
            @if (metaParent(champVue.name); as meta) {
              <apj-form-field
                [champ]="meta"
                [vue]="champVue"
                [valeur]="control(parentForm, champVue.name)?.value ?? null"
                [valeurs]="parentForm.getRawValue()"
                [libelleInitial]="libelleInitial(meta.lookup?.initialLabelField, parentForm.getRawValue())"
                [obligatoire]="obligatoire(meta, champVue)"
                [erreurs]="erreurs(parentForm, champVue.name)"
                (valeurChange)="changer(parentForm, champVue.name, $event)"
                (optionChange)="changerOption(parentForm, champVue.name, $event)"
              />
            }
          }
        </div>
      </section>

      <section class="page-card">
        <header class="detail-heading">
          <h2>{{ page.detailTitle }}</h2>
          <button type="button" [disabled]="!peutAjouter" (click)="ajouterLigne()">
            <span aria-hidden="true">+</span> Ajouter une ligne
          </button>
        </header>
        @if (messageLignesManquantes) {
          <p class="field-errors" role="alert">{{ messageLignesManquantes }}</p>
        }
        <div formArrayName="details">
          @for (ligne of details.controls; track cleLigne(ligne); let index = $index) {
            <fieldset [formGroupName]="index">
              <legend>{{ detailLineTitle }} {{ index + 1 }}</legend>
              <div class="detail-row">
                @for (champVue of page.detailFields; track champVue.name) {
                  @if (metaDetail(champVue.name); as meta) {
                    <apj-form-field
                      [champ]="meta"
                      [vue]="champVue"
                      [valeur]="control(ligne, champVue.name)?.value ?? null"
                      [valeurs]="ligne.getRawValue()"
                      [libelleInitial]="libelleInitial(meta.lookup?.initialLabelField, ligne.getRawValue())"
                      [obligatoire]="obligatoire(meta, champVue)"
                      [erreurs]="erreurs(ligne, champVue.name)"
                      [lookupPlaceholder]="'Rechercher par nom ou identifiant…'"
                      (valeurChange)="changer(ligne, champVue.name, $event)"
                      (optionChange)="changerOption(ligne, champVue.name, $event)"
                    />
                  }
                }
                <div class="detail-action">
                  <button
                    type="button"
                    class="delete-detail"
                    [attr.aria-label]="'Supprimer la personne concernée ' + (index + 1)"
                    [disabled]="!peutSupprimer"
                    (click)="supprimerLigne(index)"
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </div>
              </div>
            </fieldset>
          }
        </div>
      </section>

      <div class="actions">
        <button type="submit" [disabled]="state.loading()">
          {{ state.loading() ? 'Enregistrement…' : (page.submitLabel ?? 'Enregistrer') }}
        </button>
        <button type="button" class="secondary" (click)="annuler.emit()">Annuler</button>
      </div>
    </form>
  `,
  styles: [
    `
      :host {
        display: block;
        max-width: none;
        margin: 0;
        padding: 28px 28px 46px;
        color: var(--ink, #191c19);
        background: var(--paper, #f8faf4);
      }
      .heading {
        display: flex;
        align-items: flex-end;
        margin: 0 0 16px;
      }
      h1 {
        margin: 0;
        font-size: 32px;
        line-height: 1.2;
        letter-spacing: 0;
      }
      .page-card {
        margin: 1rem 0;
        padding: 26px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 7px;
        background: var(--surface, #fff);
      }
      .detail-heading,
      .actions {
        display: flex;
        align-items: center;
        gap: 0.6rem;
      }
      .detail-heading {
        justify-content: space-between;
      }
      .detail-heading > button {
        border-color: #b8cdbb;
        background: #fff;
        color: var(--forest, #003b1b);
        box-shadow: 0 1px 2px rgba(25, 28, 25, 0.04);
      }
      .detail-heading > button span {
        margin-right: 0.35rem;
        font-size: 16px;
      }
      fieldset {
        margin: 1rem 0;
        padding: 16px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 7px;
        background: var(--surface, #fff);
      }
      legend {
        padding: 0 0.4rem;
        color: var(--ink, #191c19);
        font-size: 14px;
        font-weight: 700;
      }
      .form-field {
        min-width: 0;
      }
      .detail-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 40px;
        align-items: start;
        gap: 12px;
      }
      .detail-field {
        min-width: 0;
      }
      .detail-action {
        display: grid;
        gap: 0.35rem;
        align-self: start;
      }
      .detail-action::before {
        content: '\\00a0';
        visibility: hidden;
        line-height: normal;
      }
      .delete-detail {
        width: 40px;
        height: 40px;
        padding: 0;
        display: grid;
        place-items: center;
        border: 1px solid #d6bdb8;
        border-radius: 5px;
        background: #fff8f6;
        color: #a63c35;
        font-size: 18px;
      }
      .delete-detail:not(:disabled):hover {
        border-color: #a63c35;
        background: #fff1ee;
      }
      .form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px 16px;
        max-width: 900px;
      }
      .actions {
        justify-content: flex-end;
        position: sticky;
        bottom: 0;
        z-index: 5;
        margin-top: 8px;
        padding: 18px 0 4px;
        border-top: 1px solid var(--line, #c0c9be);
        background: var(--paper, #f8faf4);
      }
      button {
        font: inherit;
        padding: 0.6rem 0.9rem;
        border: 1px solid transparent;
        border-radius: 5px;
        background: var(--forest, #003b1b);
        color: #fff;
        cursor: pointer;
      }
      button:disabled {
        cursor: not-allowed;
        opacity: 0.6;
      }
      .secondary {
        border-color: var(--line, #c0c9be);
        background: var(--surface, #fff);
        color: var(--ink, #191c19);
      }
      .field-errors,
      .error {
        color: #991b1b;
      }
      @media (max-width: 760px) {
        .form-grid,
        fieldset {
          grid-template-columns: 1fr;
        }
        .detail-row {
          grid-template-columns: minmax(0, 1fr) 40px;
        }
        .actions {
          position: static;
        }
      }
    `,
  ],
})
export class ApjPageInsertMultipleComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) resource!: ApjResourceDefinition;
  @Input() id: string | null = null;
  @Output() sauvegarde = new EventEmitter<Record<string, unknown>>();
  @Output() annuler = new EventEmitter<void>();

  readonly state = new ApjPageState<ReponseMaitreDetail>();
  readonly parentForm = new FormRecord<AbstractControl<unknown>>({});
  readonly details = new FormArray<ApjFormRecord>([]);
  readonly form = new FormGroup({ parent: this.parentForm, details: this.details });
  private readonly resources = inject(ApjResourceService);
  private readonly metadata = inject(ApjMetaService);
  private snapshots: { id: string; empreinte: string }[] = [];
  private deletedIds: string[] = [];
  private clesLignes: string[] = [];
  private compteurLignes = 0;
  private libellesParForm = new WeakMap<ApjFormRecord, Record<string, string>>();
  private readonly generations = new SuiviGenerations();

  get page() {
    const definition = this.resource.pages.insertMultiple;
    if (!definition) {
      throw new Error(`Page maître/détail absente pour "${this.resource.name}".`);
    }
    return definition;
  }

  get detailResource(): ApjResourceDefinition {
    const name = this.resource.masterDetail?.detailResource;
    const definition = name ? this.metadata.trouver<never>(name) : undefined;
    if (!definition) {
      throw new Error(`Ressource détail absente pour "${this.resource.name}".`);
    }
    return definition;
  }

  get champsParent(): readonly ChampVue[] {
    const form = this.page.parentForm;
    return form.sections?.length ? form.sections.flatMap((section) => section.fields) : form.fields;
  }

  get peutAjouter(): boolean {
    const max = this.resource.masterDetail?.maxRows;
    return max === undefined || this.details.length < max;
  }

  get peutSupprimer(): boolean {
    return this.details.length > 0;
  }

  get messageLignesManquantes(): string {
    const manque = (this.resource.masterDetail?.minRows ?? 0) - this.details.length;
    if (manque <= 0) return '';
    if (manque === 1) {
      return `Ajoutez au moins une ligne « ${this.detailLineTitle} ».`;
    }
    return `Ajoutez au moins ${manque} lignes « ${this.detailLineTitle} ».`;
  }

  get detailLineTitle(): string {
    const title = this.page.detailTitle.trim();
    if (/personnes concernées/i.test(title)) return 'Personne concernée';
    if (/s$/i.test(title)) return title.slice(0, -1);
    return title;
  }

  get messageErreur(): string {
    return this.state.error() ? apiProblemMessage(this.state.error()!) : '';
  }

  ngOnChanges(): void {
    this.state.reinitialiser();
    for (const name of Object.keys(this.parentForm.controls)) this.parentForm.removeControl(name);
    this.details.clear();
    this.snapshots = [];
    this.deletedIds = [];
    this.clesLignes = [];
    this.generations.reinitialiser();
    this.libellesParForm = new WeakMap<ApjFormRecord, Record<string, string>>();

    if (!this.resource) return;
    this.detailResource;
    if (this.id) {
      this.state.executer(
        this.resources.obtenirMaitreDetail(this.resource, this.id).pipe(map(verifierReponse)),
        (response) => this.initialiser(response),
      );
    } else {
      this.initialiser({ parent: {}, details: [] });
    }
  }

  ngOnDestroy(): void {
    this.state.annuler();
  }

  metaParent(name: string): ChampMeta {
    return metaDuChamp(this.resource, name);
  }

  metaDetail(name: string): ChampMeta {
    return metaDuChamp(this.detailResource, name);
  }

  control(form: ApjFormRecord, name: string): AbstractControl<unknown> | null {
    return form.controls[name] ?? null;
  }

  erreurs(form: ApjFormRecord, name: string): string[] {
    const control = form.controls[name];
    if (!control || (!control.touched && !control.dirty)) return [];
    return erreursChamp(this.metaForForm(form, name), control);
  }

  obligatoire(meta: ChampMeta, vue: ChampVue): boolean {
    return champEstObligatoire(meta, vue);
  }

  libelleInitial(
    fieldName: string | undefined,
    values: Readonly<Record<string, unknown>>,
  ): string {
    return libelleInitialChamp(fieldName, values);
  }

  changerOption(form: ApjFormRecord, name: string, option: ApjLookupOption | null): void {
    const libelles = this.libellesParForm.get(form);
    if (libelles) {
      if (option) libelles[name] = option.label;
      else delete libelles[name];
    }
    this.changer(form, name, option?.value ?? null);
  }

  changer(form: ApjFormRecord, name: string, value: unknown): void {
    const control = form.controls[name];
    if (!control) throw new Error(`Contrôle de formulaire inconnu : ${name}`);
    control.setValue(value);
    control.markAsDirty();
    control.markAsTouched();
    if (value == null || value === '') {
      const libelles = this.libellesParForm.get(form);
      if (libelles) delete libelles[name];
    }
    effacerErreurServeur(control);
    const meta = this.metaForForm(form, name);
    if (form === this.parentForm && meta.generation) {
      this.generations.signalerSaisie(name, value);
      return;
    }
    this.appliquerGenerations();
  }

  ajouterLigne(): void {
    if (!this.peutAjouter) throw new RangeError('Le nombre maximum de lignes est atteint.');
    const ligne = this.creerForm(this.detailResource, this.page.detailFields);
    this.enregistrerCleLigne(ligne);
    this.details.push(ligne);
    this.appliquerGenerations();
  }

  cleLigne(ligne: ApjFormRecord): string {
    const index = this.details.controls.indexOf(ligne);
    const cle = index >= 0 ? this.clesLignes[index] : undefined;
    if (!cle) throw new Error('Clé temporaire de ligne maître/détail absente.');
    return cle;
  }

  supprimerLigne(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= this.details.length) {
      throw new RangeError('Indice de ligne maître/détail invalide.');
    }
    if (!this.peutSupprimer) throw new RangeError('Aucune ligne à supprimer.');
    const id = this.details.at(index).getRawValue()['id'];
    if (typeof id === 'string' && id) this.deletedIds.push(id);
    this.details.removeAt(index);
    this.clesLignes.splice(index, 1);
    this.appliquerGenerations();
  }

  enregistrer(): void {
    this.parentForm.markAllAsTouched();
    for (const ligne of this.details.controls) ligne.markAllAsTouched();
    if (this.details.length < (this.resource.masterDetail?.minRows ?? 0)) return;
    if (this.state.loading() || this.parentForm.invalid || this.details.invalid) return;

    const payload = this.construirePayload();
    this.state.executer(
      this.resources
        .sauvegarderMaitreDetail(this.resource, this.id, payload)
        .pipe(map(verifierReponse)),
      (response) => this.sauvegarde.emit(response.parent),
    );
  }

  private initialiser(response: ReponseMaitreDetail): void {
    this.construireForm(this.parentForm, this.resource, this.champsParent, response.parent);
    this.details.clear();
    this.snapshots = [];
    this.deletedIds = [];
    this.clesLignes = [];
    for (const detail of response.details) {
      const ligne = this.creerForm(this.detailResource, this.page.detailFields, detail);
      this.enregistrerCleLigne(ligne);
      const id = ligne.getRawValue()['id'];
      if (typeof id === 'string' && id) {
        this.snapshots.push({ id, empreinte: empreinte(ligne.getRawValue()) });
      }
      this.details.push(ligne);
    }
    while (this.details.length < (this.resource.masterDetail?.minRows ?? 0)) {
      this.ajouterLigne();
    }
    this.initialiserGenerationsParent();
  }

  private enregistrerCleLigne(_ligne: ApjFormRecord): void {
    this.compteurLignes += 1;
    this.clesLignes.push(`detail-${this.compteurLignes}`);
  }

  private creerForm(
    resource: ApjResourceDefinition,
    champs: readonly ChampVue[],
    values: Readonly<Record<string, unknown>> = {},
  ): ApjFormRecord {
    const form = new FormRecord<AbstractControl<unknown>>({});
    this.construireForm(form, resource, champs, values);
    return form;
  }

  private construireForm(
    form: ApjFormRecord,
    resource: ApjResourceDefinition,
    champs: readonly ChampVue[],
    values: Readonly<Record<string, unknown>>,
  ): void {
    for (const name of Object.keys(form.controls)) form.removeControl(name);
    const libelles: Record<string, string> = {};
    this.libellesParForm.set(form, libelles);
    for (const champ of champs) {
      const meta = metaDuChamp(resource, champ.name);
      form.addControl(champ.name, creerControleChamp(meta, champ, values));
      const champLibelle = meta.lookup?.initialLabelField;
      if (champLibelle) {
        const libelle = libelleInitialChamp(champLibelle, values);
        if (libelle) libelles[champ.name] = libelle;
      }
    }
  }

  private construirePayload(): PayloadMaitreDetail {
    const lignesAjoutees: LigneDetail[] = [];
    const lignesModifiees: LigneDetail[] = [];
    for (const ligne of this.details.controls) {
      const current = ligne.getRawValue();
      const values = { ...current };
      for (const champ of this.page.detailFields) {
        if (champ.submit === false) delete values[champ.name];
      }
      delete values[this.resource.masterDetail!.parentLinkField];
      const id = current['id'];
      if (typeof id !== 'string' || !id) {
        delete values['id'];
        lignesAjoutees.push(values);
      } else if (this.snapshotDe(id) !== empreinte(current)) {
        delete values['id'];
        lignesModifiees.push({ ...values, id });
      }
    }
    const parent = { ...this.parentForm.getRawValue() };
    for (const champ of this.champsParent) {
      if (champ.submit === false) delete parent[champ.name];
    }
    return {
      parent,
      lignesAjoutees,
      lignesModifiees,
      lignesSupprimees: this.deletedIds.slice(),
    };
  }

  private snapshotDe(id: string): string | undefined {
    for (const snapshot of this.snapshots) {
      if (snapshot.id === id) return snapshot.empreinte;
    }
    return undefined;
  }

  private metaForForm(form: ApjFormRecord, name: string): ChampMeta {
    return form === this.parentForm ? this.metaParent(name) : this.metaDetail(name);
  }

  private initialiserGenerationsParent(): void {
    this.generations.initialiser(
      this.parentForm,
      this.champsParent,
      (name) => metaDuChamp(this.resource, name),
      this.contexteGeneration(),
    );
  }

  private appliquerGenerations(): void {
    this.generations.appliquer(
      this.parentForm,
      (name) => metaDuChamp(this.resource, name),
      this.contexteGeneration(),
    );
  }

  private contexteGeneration(): ContexteGeneration {
    const lignes = this.details.controls.map((ligne) => ({
      valeurs: ligne.getRawValue(),
      libelles: this.libellesParForm.get(ligne) ?? {},
    }));
    return {
      valeurs: this.parentForm.getRawValue(),
      libelles: this.libellesParForm.get(this.parentForm) ?? {},
      lignes,
    };
  }
}

function empreinte(values: Readonly<Record<string, unknown>>): string {
  const cles: string[] = [];
  for (const key of Object.keys(values)) {
    cles.push(key);
  }
  for (let i = 1; i < cles.length; i++) {
    const courante = cles[i];
    let position = i;
    while (position > 0 && cles[position - 1] > courante) {
      cles[position] = cles[position - 1];
      position -= 1;
    }
    cles[position] = courante;
  }
  const entrees: unknown[][] = [];
  for (const key of cles) {
    entrees.push([key, values[key]]);
  }
  return JSON.stringify(entrees);
}

function verifierReponse(value: unknown): ReponseMaitreDetail {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('parent' in value) ||
    !('details' in value) ||
    typeof value.parent !== 'object' ||
    value.parent === null ||
    !Array.isArray(value.details) ||
    !value.details.every((detail) => typeof detail === 'object' && detail !== null)
  ) {
    throw new TypeError('Réponse maître/détail invalide.');
  }
  return value as ReponseMaitreDetail;
}
