import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, inject } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  FormRecord,
  ReactiveFormsModule,
} from '@angular/forms';
import { map } from 'rxjs';
import { apiProblemMessage } from '../../api/api-error';
import { ApjPageState, ApjResourceService, ApjResourceDefinition, ApjMetaService } from '../services';
import {
  ChampMeta,
  ChampVue,
  LigneDetail,
  PayloadMaitreDetail,
  ReponseMaitreDetail,
  conditionChampVraie,
} from '../models';
import { ApjChampComponent } from './apj-champ.component';
import { ApjLookupComponent } from './apj-lookup.component';
import { erreursChamp, validateursChamp, valeurInitialeChamp } from './apj-form-validation';

type ApjFormRecord = FormRecord<AbstractControl<unknown>>;

@Component({
  selector: 'apj-page-insert-multiple',
  standalone: true,
  imports: [ReactiveFormsModule, ApjChampComponent, ApjLookupComponent],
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
        <h2>{{ resource.label }}</h2>
        @for (champVue of champsParent; track champVue.name) {
          @if (metaParent(champVue.name); as meta) {
            @if (champVisible(champVue, parentForm.getRawValue())) {
              <div class="form-field">
                @if (meta.lookup; as lookup) {
                  <apj-lookup
                    [lookup]="lookup"
                    [label]="champVue.label ?? meta.label"
                    [placeholder]="meta.placeholder ?? 'Rechercher…'"
                    [valeur]="control(parentForm, champVue.name)?.value ?? null"
                    [initialLabel]="libelleInitial(lookup.initialLabelField, parentForm.getRawValue())"
                    [required]="obligatoire(meta, champVue)"
                    [disabled]="champVue.disabled ?? false"
                    [readOnly]="champVue.readonly ?? false"
                    (valeurChange)="changer(parentForm, champVue.name, $event)"
                  />
                } @else {
                  <apj-champ
                    [champ]="meta"
                    [vue]="champVue"
                    [valeur]="control(parentForm, champVue.name)?.value ?? null"
                    [valeurs]="parentForm.getRawValue()"
                    (valeurChange)="changer(parentForm, champVue.name, $event)"
                  />
                }
                @if (erreurs(parentForm, champVue.name).length) {
                  <ul class="field-errors" role="alert">
                    @for (message of erreurs(parentForm, champVue.name); track message) {
                      <li>{{ message }}</li>
                    }
                  </ul>
                }
              </div>
            }
          }
        }
      </section>

      <section class="page-card">
        <header class="detail-heading">
          <h2>{{ page.detailTitle }}</h2>
          <button type="button" [disabled]="!peutAjouter" (click)="ajouterLigne()">
            Ajouter une ligne
          </button>
        </header>
        <div formArrayName="details">
          @for (ligne of details.controls; track cleLigne(ligne); let index = $index) {
            <fieldset [formGroupName]="index">
              <legend>{{ page.detailTitle }} {{ index + 1 }}</legend>
              @for (champVue of page.detailFields; track champVue.name) {
                @if (metaDetail(champVue.name); as meta) {
                  @if (champVisible(champVue, ligne.getRawValue())) {
                    <div class="form-field">
                      @if (meta.lookup; as lookup) {
                        <apj-lookup
                          [lookup]="lookup"
                          [label]="champVue.label ?? meta.label"
                          [placeholder]="meta.placeholder ?? 'Rechercher…'"
                          [valeur]="control(ligne, champVue.name)?.value ?? null"
                          [initialLabel]="libelleInitial(lookup.initialLabelField, ligne.getRawValue())"
                          [required]="obligatoire(meta, champVue)"
                          [disabled]="champVue.disabled ?? false"
                          [readOnly]="champVue.readonly ?? false"
                          (valeurChange)="changer(ligne, champVue.name, $event)"
                        />
                      } @else {
                        <apj-champ
                          [champ]="meta"
                          [vue]="champVue"
                          [valeur]="control(ligne, champVue.name)?.value ?? null"
                          [valeurs]="ligne.getRawValue()"
                          (valeurChange)="changer(ligne, champVue.name, $event)"
                        />
                      }
                      @if (erreurs(ligne, champVue.name).length) {
                        <ul class="field-errors" role="alert">
                          @for (message of erreurs(ligne, champVue.name); track message) {
                            <li>{{ message }}</li>
                          }
                        </ul>
                      }
                    </div>
                  }
                }
              }
              <button
                type="button"
                class="secondary"
                [disabled]="!peutSupprimer"
                (click)="supprimerLigne(index)"
              >
                Supprimer cette ligne
              </button>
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
        max-width: 72rem;
        margin: 0 auto;
        padding: 2rem 1.25rem;
      }
      .page-card {
        margin: 1rem 0;
        padding: 1.25rem;
        border: 1px solid #e2e8f0;
        border-radius: 0.65rem;
        background: #fff;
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
      fieldset {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
        gap: 1rem;
        margin: 1rem 0;
        padding: 1rem;
        border: 1px solid #cbd5e1;
        border-radius: 0.4rem;
      }
      legend {
        padding: 0 0.4rem;
      }
      .form-field {
        min-width: 0;
      }
      .actions {
        justify-content: flex-end;
      }
      button {
        font: inherit;
        padding: 0.6rem 0.9rem;
        border: 0;
        border-radius: 0.4rem;
        cursor: pointer;
      }
      button:disabled {
        cursor: not-allowed;
        opacity: 0.6;
      }
      .secondary {
        background: #e2e8f0;
      }
      .field-errors,
      .error {
        color: #991b1b;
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
  private readonly snapshots = new Map<string, string>();
  private readonly deletedIds = new Set<string>();
  private readonly clesLignes = new WeakMap<ApjFormRecord, string>();
  private compteurLignes = 0;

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
    return this.details.length > (this.resource.masterDetail?.minRows ?? 0);
  }

  get messageErreur(): string {
    return this.state.error() ? apiProblemMessage(this.state.error()!) : '';
  }

  ngOnChanges(): void {
    this.state.reinitialiser();
    for (const name of Object.keys(this.parentForm.controls)) this.parentForm.removeControl(name);
    this.details.clear();
    this.snapshots.clear();
    this.deletedIds.clear();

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
    return metaDu(this.resource, name);
  }

  metaDetail(name: string): ChampMeta {
    return metaDu(this.detailResource, name);
  }

  control(form: ApjFormRecord, name: string): AbstractControl<unknown> | null {
    return form.controls[name] ?? null;
  }

  champVisible(champ: ChampVue, values: Readonly<Record<string, unknown>>): boolean {
    return champ.visible !== false && (!champ.visibleSi || conditionChampVraie(champ.visibleSi, values));
  }

  erreurs(form: ApjFormRecord, name: string): string[] {
    const control = form.controls[name];
    if (!control || (!control.touched && !control.dirty)) return [];
    return erreursChamp(this.metaForForm(form, name), control);
  }

  obligatoire(meta: ChampMeta, vue: ChampVue): boolean {
    return vue.required ?? meta.validations?.some((rule) => rule.type === 'required') ?? false;
  }

  libelleInitial(
    fieldName: string | undefined,
    values: Readonly<Record<string, unknown>>,
  ): string {
    const value = fieldName ? values[fieldName] : null;
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  changer(form: ApjFormRecord, name: string, value: unknown): void {
    const control = form.controls[name];
    if (!control) throw new Error(`Contrôle de formulaire inconnu : ${name}`);
    control.setValue(value);
    control.markAsDirty();
    control.markAsTouched();
    if (control.errors?.['server']) {
      const errors = { ...control.errors };
      delete errors['server'];
      control.setErrors(Object.keys(errors).length ? errors : null);
    }
  }

  ajouterLigne(): void {
    if (!this.peutAjouter) throw new RangeError('Le nombre maximum de lignes est atteint.');
    const ligne = this.creerForm(this.detailResource, this.page.detailFields);
    this.enregistrerCleLigne(ligne);
    this.details.push(ligne);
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
    if (!this.peutSupprimer) throw new RangeError('Le nombre minimum de lignes est atteint.');
    const id = this.details.at(index).getRawValue()['id'];
    if (typeof id === 'string' && id) this.deletedIds.add(id);
    this.details.removeAt(index);
  }

  enregistrer(): void {
    this.parentForm.markAllAsTouched();
    for (const ligne of this.details.controls) ligne.markAllAsTouched();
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
    this.snapshots.clear();
    this.deletedIds.clear();
    for (const detail of response.details) {
      const ligne = this.creerForm(this.detailResource, this.page.detailFields, detail);
      this.enregistrerCleLigne(ligne);
      const id = ligne.getRawValue()['id'];
      if (typeof id === 'string' && id) {
        this.snapshots.set(id, empreinte(ligne.getRawValue()));
      }
      this.details.push(ligne);
    }
    while (this.details.length < (this.resource.masterDetail?.minRows ?? 0)) {
      this.ajouterLigne();
    }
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
    for (const name of Object.keys(form.controls)) form.removeControl(name);
    for (const champ of champs) {
      const meta = metaDu(resource, champ.name);
      const initial = Object.hasOwn(values, champ.name)
        ? values[champ.name]
        : valeurInitialeChamp(meta);
      form.addControl(
        champ.name,
        new FormControl<unknown>(
          { value: initial, disabled: !!champ.disabled || !!champ.readonly },
          { validators: validateursChamp(meta, champ) },
        ),
      );
    }
  }

  private construirePayload(): PayloadMaitreDetail {
    const lignesAjoutees: LigneDetail[] = [];
    const lignesModifiees: LigneDetail[] = [];
    for (const ligne of this.details.controls) {
      const current = ligne.getRawValue();
      const values = { ...current };
      delete values[this.resource.masterDetail!.parentLinkField];
      const id = current['id'];
      if (typeof id !== 'string' || !id) {
        delete values['id'];
        lignesAjoutees.push(values);
      } else if (this.snapshots.get(id) !== empreinte(current)) {
        delete values['id'];
        lignesModifiees.push({ ...values, id });
      }
    }
    return {
      parent: this.parentForm.getRawValue(),
      lignesAjoutees,
      lignesModifiees,
      lignesSupprimees: [...this.deletedIds],
    };
  }

  private metaForForm(form: ApjFormRecord, name: string): ChampMeta {
    return form === this.parentForm ? this.metaParent(name) : this.metaDetail(name);
  }
}

function metaDu(resource: ApjResourceDefinition, name: string): ChampMeta {
  const meta = resource.fields.find((champ) => champ.name === name);
  if (!meta) throw new Error(`Champ "${name}" absent de "${resource.name}".`);
  return meta;
}

function empreinte(values: Readonly<Record<string, unknown>>): string {
  return JSON.stringify(
    Object.keys(values)
      .sort()
      .map((key) => [key, values[key]]),
  );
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
