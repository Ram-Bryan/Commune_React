import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild, signal } from '@angular/core';
import { Subscription, catchError, of } from 'rxjs';
import { ApiProblem } from '../../api/api.models';
import { apiProblemMessage } from '../../api/api-error';
import { ChampVue, ResourceMeta } from '../models';
import { ApjMetaService, ApjPageState, ApjResourceService } from '../services';
import { formulaireValeurs } from './apj-field-mapping';
import { ApjFormulaireComponent } from './apj-formulaire.component';
import { ApjMapComponent, MapPoint, MapPolygon } from '../../../features/carte/apj-map.component';

const EMPTY_SERVER_ERRORS: Readonly<Record<string, readonly string[]>> = {};
const POINTS_VIDES: readonly MapPoint[] = [];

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
            [polygons]="polygonesContexte()"
            [marker]="markerLogement"
            [markerEditable]="true"
            [fitPolygonsOnly]="true"
            (markerChange)="changerPosition($event)"
          />
        </section>
      }
      @if (editeurPolygone) {
        <section class="map-section" aria-label="Limite géographique">
          <div class="map-heading">
            <h2>Limite géographique</h2>
            <button type="button" class="secondary" (click)="effacerPoints()">
              Effacer la limite
            </button>
          </div>
          <apj-map
            [label]="'Dessiner la limite géographique'"
            [polygons]="polygonesContexte()"
            [polygonEditable]="true"
            [polygonPoints]="pointsEditeur"
            [fitPolygonsOnly]="resource.name === 'fokontany'"
            (polygonChange)="changerPoints($event)"
          />
          <p class="map-help">
            Cliquez sur la carte pour ajouter un sommet, glissez un sommet pour le déplacer,
            cliquez sur un sommet pour le supprimer.
          </p>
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
        padding: var(--page-pad-y) var(--page-pad-x) 48px;
        color: var(--ink);
        background: var(--paper);
      }
      [role='status'] {
        margin: 0 0 16px;
        color: var(--muted);
        font-size: 0.9375rem;
      }
      .heading {
        display: flex;
        align-items: flex-end;
        margin: 0 0 20px;
      }
      h1 {
        margin: 0;
        font-family: var(--font-display);
        font-size: 1.75rem;
        line-height: 1.15;
        letter-spacing: -0.02em;
      }
      .page-card {
        margin: 0;
        width: min(900px, 100%);
        padding: 24px;
        border: 1px solid var(--separator);
        border-radius: var(--radius-card);
        background: var(--surface);
      }
      .map-section {
        margin-top: 24px;
        max-width: 900px;
      }
      .map-section h2 {
        margin: 0 0 12px;
        font-size: 1.25rem;
      }
      .map-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .map-heading h2 {
        margin: 0;
      }
      .map-help {
        margin: 8px 0 0;
        color: var(--muted);
        font-size: 0.8125rem;
        line-height: 1.45;
      }
      .secondary {
        min-height: var(--control-height);
        padding: 0 16px;
        border: 1px solid var(--outline);
        border-radius: var(--radius-row);
        background: var(--surface);
        color: var(--ink);
        font: inherit;
        font-size: 0.875rem;
        font-weight: 600;
        cursor: pointer;
      }
      .secondary:hover {
        background: var(--surface-low);
      }
      .error {
        margin: 0 0 16px;
        padding: 14px 16px;
        border: 1px solid var(--danger-border);
        border-radius: var(--radius-control);
        background: var(--danger-surface);
        color: var(--danger-ink);
        font-size: 0.9375rem;
      }
      @media (max-width: 640px) {
        :host { padding: 20px 16px 32px; }
        .page-card { padding: 16px; }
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
  readonly polygonesContexte = signal<readonly MapPolygon[]>([]);
  private valeursFormulaire: Record<string, unknown> = {};
  private champsMemo: readonly ChampVue[] | null = null;
  private ressourceChampsMemo: ResourceMeta<T> | null = null;
  private modeEditionMemo = false;
  private subscriptionReference?: Subscription;
  private subscriptionCommunes?: Subscription;
  private referenceChargee: string | null = null;

  constructor(
    private readonly resources: ApjResourceService,
    private readonly metadata: ApjMetaService,
  ) {}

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

  get editeurPolygone(): boolean {
    return this.resource.name === 'communes' || this.resource.name === 'fokontany';
  }

  get pointsEditeur(): readonly MapPoint[] {
    if (!this.editeurPolygone) return POINTS_VIDES;
    const points = this.valeursFormulaire['points'];
    return Array.isArray(points) ? (points as readonly MapPoint[]) : POINTS_VIDES;
  }

  valeursChange(valeurs: Readonly<Record<string, unknown>>): void {
    this.valeursFormulaire = { ...valeurs };
    this.actualiserReference();
  }

  changerPosition(point: MapPoint): void {
    this.formulaire?.changer('longitude', point.longitude);
    this.formulaire?.changer('latitude', point.latitude);
  }

  changerPoints(points: readonly MapPoint[]): void {
    this.formulaire?.changer('points', points);
  }

  effacerPoints(): void {
    this.changerPoints([]);
  }

  ngOnChanges(): void {
    this.state.reinitialiser();
    this.valeursFormulaire = {};
    this.annulerReferences();
    if (this.resource?.name === 'communes') {
      this.chargerToutesLesCommunes();
    }
    if (this.resource && this.id) {
      this.state.executer(
        this.resources.obtenir(this.resource, this.id),
        (row) => {
          this.valeursFormulaire = formulaireValeurs(row, this.champs);
          this.actualiserReference();
        },
      );
    }
  }

  ngOnDestroy(): void {
    this.annulerReferences();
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

  private annulerReferences(): void {
    this.subscriptionReference?.unsubscribe();
    this.subscriptionReference = undefined;
    this.subscriptionCommunes?.unsubscribe();
    this.subscriptionCommunes = undefined;
    this.referenceChargee = null;
    this.polygonesContexte.set([]);
  }

  private actualiserReference(): void {
    let nomRessource: string;
    let cle: string;
    if (this.resource?.name === 'logements') {
      const id = this.identifiantTexte(this.valeursFormulaire['idfokontany']);
      nomRessource = 'fokontany';
      cle = id ? `${nomRessource}:${id}` : '';
    } else if (this.resource?.name === 'fokontany') {
      const id = this.identifiantTexte(this.valeursFormulaire['idcommune']);
      nomRessource = 'communes';
      cle = id ? `${nomRessource}:${id}` : '';
    } else {
      return;
    }

    if (!cle) {
      this.subscriptionReference?.unsubscribe();
      this.subscriptionReference = undefined;
      this.referenceChargee = null;
      this.polygonesContexte.set([]);
      return;
    }
    if (this.referenceChargee === cle) return;

    this.referenceChargee = cle;
    this.subscriptionReference?.unsubscribe();
    this.polygonesContexte.set([]);
    const meta = this.metadata.trouver(nomRessource);
    if (!meta) return;
    const id = cle.slice(nomRessource.length + 1);
    this.subscriptionReference = this.resources.obtenir(meta, id).pipe(
      catchError(() => of(null)),
    ).subscribe((row) => {
      if (this.referenceChargee !== cle || !row) return;
      this.polygonesContexte.set([this.polygoneDepuis(row, nomRessource)]);
    });
  }

  private chargerToutesLesCommunes(): void {
    this.subscriptionCommunes?.unsubscribe();
    const meta = this.metadata.trouver('communes');
    if (!meta) return;
    this.subscriptionCommunes = this.resources.rechercherTout(meta).pipe(
      catchError(() => of([])),
    ).subscribe((communes) => {
      this.polygonesContexte.set(
        communes.map((commune) => this.polygoneDepuis(commune, 'communes')),
      );
    });
  }

  private polygoneDepuis(row: object, ressource: string): MapPolygon {
    const id = Reflect.get(row, 'id');
    const nom = Reflect.get(row, 'nom');
    const points = Reflect.get(row, 'points');
    return {
      id: this.identifiantTexte(id) || ressource,
      label: typeof nom === 'string' && nom.trim() ? nom : ressource,
      points: Array.isArray(points) ? points as readonly MapPoint[] : POINTS_VIDES,
    };
  }

  private identifiantTexte(valeur: unknown): string {
    return typeof valeur === 'string' ? valeur.trim() : '';
  }
}
