import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormGroup,
  FormRecord,
  ReactiveFormsModule,
} from '@angular/forms';
import { map } from 'rxjs';
import { apiProblemMessage } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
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
  PayloadMaitreDetail,
  ReponseMaitreDetail,
  conditionRespectee,
} from '../models';
import { metaDuChamp } from './apj-field-mapping';
import { ApjFormFieldComponent } from './apj-form-field.component';
import {
  ApjFormRecord,
  champEstObligatoire,
  construireFormRecord,
  effacerErreurServeur,
  libelleInitialChamp,
  rafraichirValidateursChamp,
} from './apj-form-helpers';
import { SuiviGenerations } from './apj-generation';
import { erreursChamp } from './apj-form-validation';
import {
  construirePayloadMaitreDetail,
  creerSnapshotLigne,
  ligneEstAjoutee,
  ligneEstModifiee,
  repartirErreursMaitreDetail,
  SnapshotLigneDetail,
  verifierReponseMaitreDetail,
} from './apj-master-detail';

const EMPTY_MESSAGES: readonly string[] = [];

function messagesServeur(control: AbstractControl<unknown>): string[] {
  const server = control.errors?.['server'];
  return Array.isArray(server)
    ? server.filter((item): item is string => typeof item === 'string')
    : [];
}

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
    @if (erreursGlobales().length) {
      <div class="field-errors" role="alert">
        @for (message of erreursGlobales(); track $index) {
          <p>{{ message }}</p>
        }
      </div>
    }
    @if (verrouille()) {
      <section class="page-card">
        <p class="locked" role="alert">
          Ce document a été validé ou annulé : il ne peut plus être modifié.
        </p>
        <button type="button" class="secondary" (click)="annuler.emit()">Retour</button>
      </section>
    } @else {
    <form [formGroup]="form" (ngSubmit)="enregistrer()">
      @if (afficherTitre) {
        <header class="heading">
          <h1>{{ id ? (page.editTitle ?? 'Modifier ' + resource.label.toLowerCase()) : page.title }}</h1>
        </header>
      }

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
                [libelleInitial]="libelleInitial(parentForm, champVue.name, meta.lookup?.initialLabelField)"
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
              @if (erreursLigne(ligne).length) {
                <div class="field-errors" role="alert">
                  @for (message of erreursLigne(ligne); track $index) {
                    <p>{{ message }}</p>
                  }
                </div>
              }
              <div class="detail-row">
                <div class="detail-fields">
                  @for (champVue of page.detailFields; track champVue.name) {
                    @if (metaDetail(champVue.name); as meta) {
                      <apj-form-field
                        [champ]="meta"
                        [vue]="champVue"
                        [valeur]="control(ligne, champVue.name)?.value ?? null"
                        [valeurs]="valeursContexteDetail(ligne)"
                        [contextValues]="valeursContexteDetail(ligne)"
                        [libelleInitial]="libelleInitial(ligne, champVue.name, meta.lookup?.initialLabelField)"
                        [obligatoire]="obligatoire(meta, champVue)"
                        [erreurs]="erreurs(ligne, champVue.name)"
                        [lookupPlaceholder]="'Rechercher par nom ou identifiant…'"
                        (valeurChange)="changer(ligne, champVue.name, $event)"
                        (optionChange)="changerOption(ligne, champVue.name, $event)"
                      />
                    }
                  }
                </div>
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
    }
  `,
  styles: [
    `
      :host {
        display: block;
        max-width: none;
        margin: 0;
        padding: 28px 24px 46px;
        color: var(--ink);
        background: var(--paper);
      }
      :host(.compact-layout) {
        padding-top: 16px;
      }
      .heading {
        display: flex;
        align-items: flex-end;
        margin: 0 0 16px;
      }
      h1 {
        margin: 0;
        font-family: var(--font-display);
        font-size: 28px;
        line-height: 34px;
        letter-spacing: 0;
      }
      .page-card {
        margin: 16px 0;
        padding: 24px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--surface);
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
        border-color: var(--line);
        background: var(--surface);
        color: var(--forest);
      }
      .detail-heading > button span {
        margin-right: 0.35rem;
        font-size: 16px;
      }
      fieldset {
        margin: 1rem 0;
        padding: 16px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface-low);
      }
      legend {
        padding: 0 0.4rem;
        color: var(--ink);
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
      .detail-fields {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
        align-items: start;
        gap: 12px;
        min-width: 0;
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
        border: 1px solid var(--danger-border);
        border-radius: 4px;
        background: var(--danger-surface);
        color: var(--danger-ink);
        font-size: 18px;
      }
      .delete-detail:not(:disabled):hover {
        border-color: var(--danger-ink);
        background: var(--danger-hover-surface);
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
        border-top: 1px solid var(--line);
        background: var(--paper);
      }
      button {
        font: inherit;
        padding: 0.6rem 0.9rem;
        border: 1px solid transparent;
        border-radius: 4px;
        background: var(--forest);
        color: var(--primary-contrast);
        cursor: pointer;
      }
      button:disabled {
        cursor: not-allowed;
        opacity: 0.6;
      }
      .secondary {
        border-color: var(--line);
        background: var(--surface);
        color: var(--ink);
      }
      .field-errors,
      .error,
      .locked {
        color: var(--danger);
      }
      @media (max-width: 760px) {
        .form-grid,
        fieldset {
          grid-template-columns: 1fr;
        }
        .detail-row {
          grid-template-columns: minmax(0, 1fr) 40px;
        }
        .detail-fields {
          grid-template-columns: minmax(0, 1fr);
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
  @Input() afficherTitre = true;
  @Output() sauvegarde = new EventEmitter<Record<string, unknown>>();
  @Output() annuler = new EventEmitter<void>();
  @Output() parentChange = new EventEmitter<Record<string, unknown>>();

  readonly state = new ApjPageState<ReponseMaitreDetail>();
  readonly verrouille = signal(false);
  readonly erreursGlobales = signal<readonly string[]>([]);
  readonly erreursStructurelles = signal<
    ReadonlyMap<ApjFormRecord, readonly string[]>
  >(new Map());
  readonly parentForm = new FormRecord<AbstractControl<unknown>>({});
  readonly details = new FormArray<ApjFormRecord>([]);
  readonly form = new FormGroup({ parent: this.parentForm, details: this.details });
  private readonly resources = inject(ApjResourceService);
  private readonly metadata = inject(ApjMetaService);
  private snapshots: SnapshotLigneDetail[] = [];
  private deletedIds: string[] = [];
  private clesLignes = new WeakMap<ApjFormRecord, string>();
  private compteurLignes = 0;
  private libellesParForm = new WeakMap<ApjFormRecord, Record<string, string>>();
  private readonly generations = new SuiviGenerations();
  private resourceCourante: ApjResourceDefinition | null = null;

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
    this.effacerErreursServeur();
    this.state.reinitialiser();
    this.verrouille.set(false);
    const premiereDefinition = this.resourceCourante === null;
    const resourceChanged = this.resourceCourante !== this.resource;
    const parentCourant = this.parentForm.getRawValue();
    const detailsCourantes = this.details.controls.map((ligne) => ligne.getRawValue());
    const libellesParent = { ...(this.libellesParForm.get(this.parentForm) ?? {}) };
    const libellesDetails = this.details.controls.map((ligne) => ({
      ...(this.libellesParForm.get(ligne) ?? {}),
    }));
    for (const name of Object.keys(this.parentForm.controls)) this.parentForm.removeControl(name);
    this.details.clear();
    this.snapshots = [];
    this.deletedIds = [];
    this.generations.reinitialiser();
    this.libellesParForm = new WeakMap<ApjFormRecord, Record<string, string>>();

    if (!this.resource) return;
    this.resourceCourante = this.resource;
    this.detailResource;
    if (this.id && (premiereDefinition || !resourceChanged)) {
      this.state.executer(
        this.resources.obtenirMaitreDetail(this.resource, this.id).pipe(
          map(verifierReponseMaitreDetail),
        ),
        (response) => {
          this.verrouille.set(this.estVerrouille(response.parent));
          this.initialiser(response, libellesParent, libellesDetails);
        },
      );
    } else {
      this.initialiser(
        {
          parent: parentCourant,
          details: resourceChanged
            ? this.limiterLignesSelonMaximum(detailsCourantes)
            : [],
        },
        libellesParent,
        libellesDetails,
      );
    }
  }

  private limiterLignesSelonMaximum<T>(lignes: readonly T[]): readonly T[] {
    const maxRows = this.resource.masterDetail?.maxRows;
    if (maxRows === undefined) return lignes;
    return lignes.slice(0, Math.max(0, maxRows));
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
    if (!control) return [];
    if (control.touched || control.dirty) {
      return erreursChamp(this.metaForForm(form, name), control);
    }
    return messagesServeur(control);
  }

  erreursLigne(ligne: ApjFormRecord): readonly string[] {
    return this.erreursStructurelles().get(ligne) ?? EMPTY_MESSAGES;
  }

  obligatoire(meta: ChampMeta, vue: ChampVue): boolean {
    return champEstObligatoire(meta, vue);
  }

  libelleInitial(
    form: ApjFormRecord,
    name: string,
    fieldName?: string,
  ): string {
    const libelle = this.libellesParForm.get(form)?.[name];
    if (libelle) return libelle;
    return libelleInitialChamp(fieldName, form.getRawValue());
  }

  changerOption(form: ApjFormRecord, name: string, option: ApjLookupOption | null): void {
    const lookup = this.metaForForm(form, name)?.lookup;
    for (const [champ, source] of Object.entries(lookup?.copyValues ?? {})) {
      if (!form.controls[champ]) {
        throw new Error(`Champ de copie de lookup inconnu : ${champ}.`);
      }
      this.changer(form, champ, option?.values?.[source] ?? null);
    }
    const libelles = this.libellesParForm.get(form);
    if (libelles) {
      if (option) libelles[name] = option.label;
      else delete libelles[name];
    }
    this.changer(form, name, option?.value ?? null);
  }

  valeursContexteDetail(ligne: ApjFormRecord): Record<string, unknown> {
    return {
      ...this.parentForm.getRawValue(),
      ...ligne.getRawValue(),
    };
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
    if (form === this.parentForm) {
      this.parentChange.emit(form.getRawValue());
    }
    if (form === this.parentForm && meta.generation) {
      this.generations.signalerSaisie(name, value);
      this.rafraichirValidateurs(form);
      return;
    }
    this.appliquerGenerations();
    this.rafraichirValidateurs(form);
  }

  ajouterLigne(): void {
    if (!this.peutAjouter) throw new RangeError('Le nombre maximum de lignes est atteint.');
    const ligne = this.creerForm(this.detailResource, this.page.detailFields);
    this.enregistrerCleLigne(ligne);
    this.details.push(ligne);
    this.appliquerGenerations();
    this.rafraichirValidateurs(this.parentForm);
  }

  cleLigne(ligne: ApjFormRecord): string {
    const cle = this.clesLignes.get(ligne);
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
    this.appliquerGenerations();
    this.rafraichirValidateurs(this.parentForm);
  }

  enregistrer(): void {
    if (this.verrouille()) return;
    this.effacerErreursServeur();
    this.state.effacerErreur();
    this.parentForm.markAllAsTouched();
    for (const ligne of this.details.controls) ligne.markAllAsTouched();
    if (this.details.length < (this.resource.masterDetail?.minRows ?? 0)) return;
    if (this.state.loading() || this.parentForm.invalid || this.details.invalid) return;

    const payload = this.construirePayload();
    this.state.executer(
      this.resources
        .sauvegarderMaitreDetail(this.resource, this.id, payload)
        .pipe(map(verifierReponseMaitreDetail)),
      (response) => this.sauvegarde.emit(response.parent),
      (problem) => this.appliquerErreursServeur(problem),
    );
  }

  private estVerrouille(parent: Readonly<Record<string, unknown>>): boolean {
    const condition = this.resource.pages.consulte?.modifiableSi;
    return !conditionRespectee(condition, parent);
  }

  private effacerErreursServeur(): void {
    for (const control of Object.values(this.parentForm.controls)) {
      effacerErreurServeur(control);
    }
    for (const ligne of this.details.controls) {
      for (const control of Object.values(ligne.controls)) {
        effacerErreurServeur(control);
      }
    }
    this.erreursGlobales.set([]);
    this.erreursStructurelles.set(new Map());
  }

  private appliquerErreursServeur(problem: ApiProblem): void {
    const erreurs = problem.errors;
    if (!erreurs) return;
    const globales: string[] = [];
    const structurelles = new Map<ApjFormRecord, string[]>();
    const ajouterStructurelle = (ligne: ApjFormRecord, messages: readonly string[]) => {
      const existantes = structurelles.get(ligne) ?? [];
      structurelles.set(ligne, [...existantes, ...messages]);
    };
    const ajouterChamp = (control: AbstractControl<unknown>, messages: readonly string[]) => {
      control.setErrors({ ...(control.errors ?? {}), server: [...messages] });
    };
    const lignesAjoutees = this.details.controls.filter((ligne) =>
      ligneEstAjoutee(ligne.getRawValue()),
    );
    const lignesModifiees = this.details.controls.filter((ligne) =>
      ligneEstModifiee(ligne.getRawValue(), this.snapshots),
    );

    for (const cible of repartirErreursMaitreDetail(
      erreurs,
      this.champsParent.map((champ) => champ.name),
    )) {
      if (cible.type === 'parent') {
        const control = this.parentForm.controls[cible.champ];
        if (control) ajouterChamp(control, cible.messages);
        else globales.push(...cible.messages);
        continue;
      }
      if (cible.type === 'global') {
        globales.push(...cible.messages);
        continue;
      }
      const cibles = cible.type === 'ajout' ? lignesAjoutees : lignesModifiees;
      const ligne = cibles[cible.indice];
      if (!ligne) {
        globales.push(...cible.messages);
        continue;
      }
      if (cible.champ) {
        const control = ligne.controls[cible.champ];
        if (control) ajouterChamp(control, cible.messages);
        else ajouterStructurelle(ligne, cible.messages);
      } else {
        ajouterStructurelle(ligne, cible.messages);
      }
    }
    this.erreursGlobales.set(globales);
    this.erreursStructurelles.set(structurelles);
  }

  private initialiser(
    response: ReponseMaitreDetail,
    libellesParent: Readonly<Record<string, string>> = {},
    libellesDetails: readonly Readonly<Record<string, string>>[] = [],
  ): void {
    this.effacerErreursServeur();
    this.construireForm(this.parentForm, this.resource, this.champsParent, response.parent);
    this.restaurerLibelles(this.parentForm, libellesParent);
    this.details.clear();
    this.snapshots = [];
    this.deletedIds = [];
    for (let index = 0; index < response.details.length; index++) {
      const detail = response.details[index];
      const ligne = this.creerForm(this.detailResource, this.page.detailFields, detail);
      this.restaurerLibelles(ligne, libellesDetails[index] ?? {});
      this.enregistrerCleLigne(ligne);
      const snapshot = creerSnapshotLigne(ligne.getRawValue());
      if (snapshot) this.snapshots.push(snapshot);
      this.details.push(ligne);
    }
    while (this.details.length < (this.resource.masterDetail?.minRows ?? 0)) {
      this.ajouterLigne();
    }
    this.initialiserGenerationsParent();
    this.rafraichirValidateurs(this.parentForm);
    this.parentChange.emit(this.parentForm.getRawValue());
  }

  private restaurerLibelles(
    form: ApjFormRecord,
    libelles: Readonly<Record<string, string>>,
  ): void {
    const cibles = this.libellesParForm.get(form) ?? {};
    for (const [name, libelle] of Object.entries(libelles)) {
      const control = form.controls[name];
      if (!control || !libelle) continue;
      const valeur = control.value;
      if (valeur === null || valeur === undefined || valeur === '') continue;
      cibles[name] = libelle;
    }
    this.libellesParForm.set(form, cibles);
  }

  private enregistrerCleLigne(ligne: ApjFormRecord): void {
    this.compteurLignes += 1;
    this.clesLignes.set(ligne, `detail-${this.compteurLignes}`);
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
    const libelles = construireFormRecord(
      form,
      champs,
      (name) => metaDuChamp(resource, name),
      values,
    );
    this.libellesParForm.set(form, libelles);
  }

  private construirePayload(): PayloadMaitreDetail {
    return construirePayloadMaitreDetail({
      parent: this.parentForm.getRawValue(),
      champsParent: this.champsParent,
      lignes: this.details.controls.map((ligne) => ligne.getRawValue()),
      champsDetail: this.page.detailFields,
      parentLinkField: this.resource.masterDetail!.parentLinkField,
      snapshots: this.snapshots,
      lignesSupprimees: this.deletedIds,
    });
  }

  private rafraichirValidateurs(form: ApjFormRecord): void {
    const champs = form === this.parentForm ? this.champsParent : this.page.detailFields;
    const valeurs = form.getRawValue();
    for (const champ of champs) {
      const control = form.controls[champ.name];
      if (!control) continue;
      rafraichirValidateursChamp(
        control,
        this.metaForForm(form, champ.name),
        champ,
        valeurs,
      );
    }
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
