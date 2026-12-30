import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild, signal } from '@angular/core';
import { Subscription, catchError, of } from 'rxjs';
import { ApiProblem } from '../../api/api.models';
import { apiProblemMessage } from '../../api/api-error';
import { ChampMeta, ChampVue, ResourceMeta, conditionRespectee } from '../models';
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
      @if (verrouille()) {
        <p class="locked" role="alert">
          Ce document a été validé ou annulé : il ne peut plus être modifié.
        </p>
        <button type="button" class="secondary" (click)="annuler.emit()">Retour</button>
      } @else {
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
        [modeEdition]="modeEdition"
        (enregistrer)="enregistrer($event)"
        (annuler)="annuler.emit()"
        (valeursChange)="valeursChange($event)"
      />
      @if (aMarqueur) {
        <section class="map-section" aria-label="Position géographique">
          <h2>Position géographique</h2>
          <apj-map
            [label]="'Sélectionner la position'"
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
            [fitPolygonsOnly]="contexteParent"
            (polygonChange)="changerPoints($event)"
          />
          <p class="map-help">
            Cliquez sur la carte pour ajouter un sommet, glissez un sommet pour le déplacer,
            cliquez sur un sommet pour le supprimer.
          </p>
        </section>
      }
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
        font-family: var(--font-display);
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
        background: var(--surface);
      }
      .map-section {
        margin-top: 18px;
        max-width: 900px;
      }
      .map-section h2 {
        margin: 0 0 10px;
        font-size: 18px;
      }
      .map-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 10px;
      }
      .map-heading h2 {
        margin: 0;
      }
      .map-help {
        margin: 8px 0 0;
        color: var(--muted);
        font-size: 12px;
      }
      .secondary {
        min-height: 34px;
        padding: 6px 12px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface);
        color: var(--ink);
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .error {
        color: var(--danger);
      }
      .locked {
        margin: 0 0 14px;
        color: var(--danger);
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
  readonly verrouille = signal(false);
  readonly polygonesContexte = signal<readonly MapPolygon[]>([]);
  private valeursFormulaire: Record<string, unknown> = {};
  private champsMemo: readonly ChampVue[] | null = null;
  private ressourceChampsMemo: ResourceMeta<T> | null = null;
  private modeEditionMemo = false;
  private subscriptionReference?: Subscription;
  private subscriptionToutesReferences?: Subscription;
  private referenceChargee: string | null = null;

  constructor(
    private readonly resources: ApjResourceService,
    private readonly metadata: ApjMetaService,
  ) {}

  get modeEdition(): boolean {
    return Boolean(this.id);
  }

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

  get aMarqueur(): boolean {
    return this.champEcrivable('longitude') && this.champEcrivable('latitude');
  }

  get markerLogement(): MapPoint | null {
    if (!this.aMarqueur) return null;
    const longitude = Number(this.valeursFormulaire['longitude']);
    const latitude = Number(this.valeursFormulaire['latitude']);
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
    if (longitude === 0 && latitude === 0) return null;
    return { longitude, latitude };
  }

  get editeurPolygone(): boolean {
    const champ = this.champGeometrie();
    return champ?.type === 'geoPoints' && champ.writable === true;
  }

  get contexteParent(): boolean {
    return this.champParentGeo() !== undefined;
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
    this.verrouille.set(false);
    this.annulerReferences();
    if (this.editeurPolygone && !this.champParentGeo()) {
      this.chargerToutesLesReferences();
    }
    if (this.resource && this.id) {
      this.state.executer(
        this.resources.obtenir(this.resource, this.id),
        (row) => {
          this.valeursFormulaire = formulaireValeurs(row, this.champs);
          this.verrouille.set(this.estVerrouille(row));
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
    if (this.verrouille()) return;
    this.valeursFormulaire = { ...values };
    const request = this.id
      ? this.resources.modifier(this.resource, this.id, values)
      : this.resources.creer(this.resource, values);
    this.state.executer(request, (result) => {
      this.valeursFormulaire = formulaireValeurs(result, this.champs);
      this.sauvegarde.emit(result);
    });
  }

  private estVerrouille(row: object): boolean {
    const condition = this.resource.pages.consulte?.modifiableSi;
    return !conditionRespectee(
      condition,
      row as unknown as Readonly<Record<string, unknown>>,
    );
  }

  messageErreur(problem: ApiProblem): string {
    return apiProblemMessage(problem);
  }

  private annulerReferences(): void {
    this.subscriptionReference?.unsubscribe();
    this.subscriptionReference = undefined;
    this.subscriptionToutesReferences?.unsubscribe();
    this.subscriptionToutesReferences = undefined;
    this.referenceChargee = null;
    this.polygonesContexte.set([]);
  }

  private champEcrivable(nom: string): boolean {
    return this.resource.fields.some(
      (champ) => champ.name === nom && champ.writable === true,
    );
  }

  private champGeometrie(): ChampMeta | undefined {
    return this.resource.fields.find((champ) => champ.type === 'geoPoints');
  }

  private champParentGeo(): ChampMeta | undefined {
    if (!this.editeurPolygone && !this.aMarqueur) return undefined;
    for (const vue of this.champs) {
      const meta = this.resource.fields.find((champ) => champ.name === vue.name);
      if (!meta?.lookup) continue;
      const cible = this.metadata.trouver(meta.lookup.resource);
      if (cible?.fields.some((champ) => champ.type === 'geoPoints' && champ.readable === true)) {
        return meta;
      }
    }
    return undefined;
  }

  private actualiserReference(): void {
    if (!this.editeurPolygone && !this.aMarqueur) return;
    const champParent = this.champParentGeo();
    if (!champParent?.lookup) return;
    const nomRessource = champParent.lookup.resource;
    const id = this.identifiantTexte(this.valeursFormulaire[champParent.name]);
    const cle = id ? `${nomRessource}:${id}` : '';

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
    this.subscriptionReference = this.resources.obtenir(meta, id).pipe(
      catchError(() => of(null)),
    ).subscribe((row) => {
      if (this.referenceChargee !== cle || !row) return;
      this.polygonesContexte.set([this.polygoneDepuis(row, meta.label)]);
    });
  }

  private chargerToutesLesReferences(): void {
    this.subscriptionToutesReferences?.unsubscribe();
    const meta = this.metadata.trouver(this.resource.name);
    if (!meta) return;
    this.subscriptionToutesReferences = this.resources.rechercherTout(meta).pipe(
      catchError(() => of([])),
    ).subscribe((lignes) => {
      this.polygonesContexte.set(
        lignes.map((ligne) => this.polygoneDepuis(ligne, meta.label)),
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
