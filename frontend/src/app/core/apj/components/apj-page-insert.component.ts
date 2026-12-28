import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild } from '@angular/core';
import { ApiProblem } from '../../api/api.models';
import { apiProblemMessage } from '../../api/api-error';
import { ChampVue, ResourceMeta } from '../models';
import { ApjPageState, ApjResourceService } from '../services';
import { formulaireValeurs } from './apj-field-mapping';
import { ApjFormulaireComponent } from './apj-formulaire.component';
import { ApjMapComponent, MapPoint } from '../../../features/carte/apj-map.component';

const EMPTY_SERVER_ERRORS: Readonly<Record<string, readonly string[]>> = {};

@Component({
  selector: 'apj-page-insert',
  standalone: true,
  imports: [ApjFormulaireComponent, ApjMapComponent],
  template: `
    @if (state.loading()) {
      <p role="status">Chargement ou enregistrement…</p>
    }
    @if (state.error(); as error) {
      <p class="error" role="alert">{{ messageErreur(error) }}</p>
    }
    <header class="heading">
      <h1>
        {{
          id
            ? (definition.editTitle ?? 'Modifier ' + resource.label.toLowerCase())
            : definition.title
        }}
      </h1>
    </header>
    <section class="page-card">
      <apj-formulaire
        #formulaire
        [resource]="resource"
        [champs]="champs"
        [valeurs]="valeurs"
        [serverErrors]="serverErrors"
        [envoiEnCours]="state.loading()"
        [libelleAction]="
          id ? 'Enregistrer les modifications' : (definition.submitLabel ?? 'Enregistrer')
        "
        (enregistrer)="enregistrer($event)"
        (annuler)="annuler.emit()"
        (valeursChange)="valeursChange($event)"
      />
      @if (resource.name === 'logements') {
        <section class="map-section" aria-label="Position du logement">
          <h2>Position géographique</h2>
          <apj-map
            [label]="'Sélectionner la position du logement'"
            [marker]="markerLogement"
            [markerEditable]="true"
            (markerChange)="changerPosition($event)"
          />
        </section>
      }
    </section>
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
      .heading {
        display: flex;
        align-items: flex-end;
        margin: 0 0 16px;
      }
      h1 {
        margin: 0;
        font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
        font-size: 28px;
        line-height: 34px;
        letter-spacing: 0;
      }
      .page-card {
        margin: 0;
        width: min(900px, 100%);
        padding: 18px 22px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--surface, #fff);
      }
      .map-section {
        margin-top: 18px;
        max-width: 900px;
      }
      .map-section h2 {
        margin: 0 0 10px;
        font-size: 18px;
      }
      .error {
        color: #991b1b;
      }
    `,
  ],
})
export class ApjPageInsertComponent<T extends object> implements OnChanges, OnDestroy {
  @Input({ required: true }) resource!: ResourceMeta<T>;
  @Input() id: string | null = null;
  @Output() sauvegarde = new EventEmitter<T>();
  @Output() annuler = new EventEmitter<void>();
  @ViewChild('formulaire') formulaire?: ApjFormulaireComponent<T>;

  readonly state = new ApjPageState<T>();
  private valeursFormulaire: Record<string, unknown> = {};
  private champsMemo: readonly ChampVue[] | null = null;
  private ressourceChampsMemo: ResourceMeta<T> | null = null;
  private modeEditionMemo = false;

  constructor(private readonly resources: ApjResourceService) {}

  get definition() {
    const definition = this.resource.pages.insert;
    if (!definition) {
      throw new Error(`Page de saisie absente pour "${this.resource.name}".`);
    }
    return definition;
  }

  get champs(): readonly ChampVue[] {
    const modeEdition = Boolean(this.id);
    if (
      !this.champsMemo ||
      this.ressourceChampsMemo !== this.resource ||
      this.modeEditionMemo !== modeEdition
    ) {
      this.ressourceChampsMemo = this.resource;
      this.modeEditionMemo = modeEdition;
      const formulaire =
        modeEdition && this.definition.editForm
          ? this.definition.editForm
          : this.definition.form;
      this.champsMemo = formulaire.sections?.length
        ? formulaire.sections.flatMap((section) => section.fields)
        : formulaire.fields;
    }
    return this.champsMemo;
  }

  get serverErrors(): Readonly<Record<string, readonly string[]>> {
    return this.state.error()?.errors ?? EMPTY_SERVER_ERRORS;
  }

  get valeurs(): Readonly<Record<string, unknown>> {
    return this.valeursFormulaire;
  }

  get markerLogement(): MapPoint | null {
    if (this.resource.name !== 'logements') return null;
    const longitude = Number(this.valeursFormulaire['longitude']);
    const latitude = Number(this.valeursFormulaire['latitude']);
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
    if (longitude === 0 && latitude === 0) return null;
    return { longitude, latitude };
  }

  valeursChange(valeurs: Readonly<Record<string, unknown>>): void {
    this.valeursFormulaire = { ...valeurs };
  }

  changerPosition(point: MapPoint): void {
    this.formulaire?.changer('longitude', point.longitude);
    this.formulaire?.changer('latitude', point.latitude);
  }

  ngOnChanges(): void {
    this.state.reinitialiser();
    this.valeursFormulaire = {};
    if (this.resource && this.id) {
      this.state.executer(
        this.resources.obtenir(this.resource, this.id),
        (row) => (this.valeursFormulaire = formulaireValeurs(row, this.champs)),
      );
    }
  }

  ngOnDestroy(): void {
    this.state.annuler();
  }

  enregistrer(values: Record<string, unknown>): void {
    this.valeursFormulaire = { ...values };
    const request = this.id
      ? this.resources.modifier(this.resource, this.id, values)
      : this.resources.creer(this.resource, values);
    this.state.executer(request, (result) => {
      this.valeursFormulaire = formulaireValeurs(result, this.champs);
      this.sauvegarde.emit(result);
    });
  }

  messageErreur(problem: ApiProblem): string {
    return apiProblemMessage(problem);
  }
}
