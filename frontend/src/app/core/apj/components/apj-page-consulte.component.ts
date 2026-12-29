import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { map } from 'rxjs';
import { apiProblemMessage } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
import { RouterLink } from '@angular/router';
import { ApjFicheComponent } from '../../affichage/apj-fiche.component';
import { FicheAffichage } from '../../affichage/affichage.models';
import { ActionMeta, PageConsulte, ResourceMeta } from '../models';
import { ApjMetaService, ApjPageState, ApjResourceService } from '../services';
import { actionsSelonCapacites, ficheAffichage, valeurAffichageChamp } from './apj-field-mapping';
import { ApjActionBarComponent } from './apj-action-bar.component';
import { ApjMapComponent, MapPoint, MapPolygon } from '../../../features/carte/apj-map.component';

@Component({
  selector: 'apj-page-consulte',
  standalone: true,
  imports: [ApjFicheComponent, ApjActionBarComponent, ApjMapComponent, RouterLink],
  template: `
    @if (state.error(); as error) {
      <p class="error" role="alert">{{ messageErreur(error) }}</p>
    }
    @if (state.value(); as row) {
      <header class="heading">
        <h1>{{ titre(row) }}</h1>
        @if (resource.capabilities?.update === true && page.editHref) {
          <a [routerLink]="hrefModification(row)">Modifier</a>
        }
      </header>
      <section class="page-card">
        <apj-fiche [champs]="champs(row)" />
        @if (afficherCarte(row)) {
          <section class="map-section" [attr.aria-label]="'Carte de ' + titre(row)">
            <apj-map
              [label]="'Carte de ' + titre(row)"
              [polygons]="polygonesCarte(row)"
              [markers]="marqueursCarte(row)"
              [marker]="marqueurPrincipalCarte(row)"
            />
          </section>
        }
        @for (liste of page.lists ?? []; track liste.title) {
          @let items = liste.items(row);
          <section class="detail-list" [attr.aria-label]="liste.title">
            <h2>{{ liste.title }}</h2>
            @if (items.length) {
              <ul>
                @for (item of items; track item.detail ?? item.label) {
                  <li>
                    <span>{{ item.label }}</span>
                    @if (item.detail) {
                      <small>{{ item.detail }}</small>
                    }
                  </li>
                }
              </ul>
            } @else {
              <p>{{ liste.emptyMessage }}</p>
            }
          </section>
        }
      </section>
      @if (resource.masterDetail) {
        <section class="page-card detail-list" [attr.aria-label]="detailTitre">
          <h2>{{ detailTitre }}</h2>
          @if (details().length) {
            <ul>
              @for (ligne of details(); track $index) {
                <li>
                  @for (champ of champsDetail(ligne); track champ.label) {
                    <span>{{ champ.label }} : {{ champ.value ?? '—' }}</span>
                  }
                </li>
              }
            </ul>
          } @else {
            <p>Aucun détail.</p>
          }
        </section>
      }
      <apj-action-bar
        [actions]="actions"
        [ligne]="row"
        [id]="id"
        (succes)="actionTerminee($event)"
      />
    }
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
      .heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 20px;
      }
      .heading h1 {
        margin: 0;
        font-family: var(--font-display);
        font-size: 1.75rem;
        line-height: 1.15;
      }
      .heading a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: var(--control-height);
        padding: 0 18px;
        border-radius: var(--radius-control);
        background: var(--primary);
        color: var(--primary-contrast);
        font-size: 0.9375rem;
        font-weight: 600;
        text-decoration: none;
        white-space: nowrap;
        transition: background-color 150ms ease;
      }
      .heading a:hover {
        background: var(--primary-hover);
        color: var(--primary-hover-contrast);
        text-decoration: none;
      }
      .page-card {
        margin: 16px 0;
        padding: 24px;
        border: 1px solid var(--separator);
        border-radius: var(--radius-card);
        background: var(--surface);
      }
      .detail-list {
        margin-top: 24px;
        padding-top: 4px;
        border-top: 1px solid var(--separator);
      }
      .detail-list h2 {
        margin: 20px 0 10px;
        font-size: 1.125rem;
      }
      .detail-list ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .detail-list li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 0;
        border-bottom: 1px solid var(--separator);
        font-size: 0.9375rem;
      }
      .detail-list small {
        color: var(--muted);
        font-size: 0.8125rem;
      }
      .detail-list p {
        color: var(--muted);
        font-size: 0.9375rem;
      }
      .map-section {
        margin-top: 20px;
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
        .heading { flex-wrap: wrap; }
        .page-card { padding: 16px; }
      }
    `,
  ],
})
export class ApjPageConsulteComponent<T extends object> implements OnChanges, OnDestroy {
  @Input({ required: true }) resource!: ResourceMeta<T>;
  @Input({ required: true }) id!: string;
  @Output() actionReussie = new EventEmitter<ActionMeta<T>>();
  readonly state = new ApjPageState<T>();
  readonly details = signal<readonly Record<string, unknown>[]>([]);
  private readonly router = inject(Router);
  private readonly metadata = inject(ApjMetaService);

  constructor(private readonly resources: ApjResourceService) {}

  ngOnChanges(): void {
    this.details.set([]);
    this.state.reinitialiser();
    if (this.resource && this.id) {
      this.charger();
    }
  }

  ngOnDestroy(): void {
    this.state.annuler();
  }

  private charger(): void {
    if (this.resource.masterDetail) {
      this.state.executer(
        this.resources.obtenirMaitreDetail(this.resource, this.id).pipe(
          map((reponse) => {
            this.details.set(reponse.details);
            return reponse.parent as T;
          }),
        ),
      );
      return;
    }
    this.details.set([]);
    this.state.executer(this.resources.obtenir(this.resource, this.id));
  }

  get detailTitre(): string {
    const relation = this.resource.masterDetail;
    if (!relation) return 'Détails';
    return (
      this.resource.pages.insertMultiple?.detailTitle
      ?? this.metadata.trouver(relation.detailResource)?.label
      ?? 'Détails'
    );
  }

  champsDetail(ligne: Record<string, unknown>): FicheAffichage[] {
    const relation = this.resource.masterDetail;
    if (!relation) return [];
    const meta = this.metadata.trouver<Record<string, unknown>>(relation.detailResource);
    if (!meta) return [];
    const resultat: FicheAffichage[] = [];
    for (const champ of meta.fields) {
      if (
        champ.type === 'hidden'
        || champ.name === 'id'
        || champ.name === relation.parentLinkField
      ) {
        continue;
      }
      resultat.push({
        label: champ.label,
        value: valeurAffichageChamp(champ, ligne),
      });
    }
    return resultat;
  }

  titre(row: T): string {
    const title = this.page.title;
    return typeof title === 'function' ? title(row) : title;
  }

  afficherCarte(row: T): boolean {
    return ['communes', 'fokontany', 'logements', 'personnes'].includes(this.resource.name);
  }

  polygonesCarte(row: T): readonly MapPolygon[] {
    if (!['communes', 'fokontany'].includes(this.resource.name)) return [];
    const points = this.pointsCarte(row);
    if (points.length < 3) return [];
    const nom = Reflect.get(row as object, 'nom');
    return [{
      id: typeof Reflect.get(row as object, 'id') === 'string'
        ? String(Reflect.get(row as object, 'id'))
        : 'geometrie',
      label: typeof nom === 'string' ? nom : 'Zone',
      points,
    }];
  }

  marqueursCarte(row: T): readonly MapPoint[] {
    if (!['logements', 'personnes'].includes(this.resource.name)) return [];
    const point = this.marqueurPrincipalCarte(row);
    return point ? [point] : [];
  }

  marqueurPrincipalCarte(row: T): MapPoint | null {
    const longitude = this.nombreCarte(row, 'longitude');
    const latitude = this.nombreCarte(row, 'latitude');
    if (longitude === null || latitude === null) {
      const points = this.pointsCarte(row);
      if (points.length) return points[0];
      return null;
    }
    if (longitude === 0 && latitude === 0) return null;
    return this.pointValide(longitude, latitude) ? { longitude, latitude } : null;
  }

  private pointsCarte(row: T): MapPoint[] {
    const points = Reflect.get(row as object, 'points');
    if (!Array.isArray(points)) return [];
    return points
      .filter((point): point is Record<string, unknown> => typeof point === 'object' && point !== null)
      .map((point) => ({
        longitude: this.nombreCarteValeur(point['longitude']),
        latitude: this.nombreCarteValeur(point['latitude']),
      }))
      .filter((point): point is MapPoint =>
        point.longitude !== null
        && point.latitude !== null
        && this.pointValide(point.longitude, point.latitude),
      )
      .map((point) => ({ longitude: point.longitude!, latitude: point.latitude! }));
  }

  private nombreCarte(row: T, name: string): number | null {
    const value = Reflect.get(row as object, name);
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  private nombreCarteValeur(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  private pointValide(longitude: number, latitude: number): boolean {
    return longitude >= -180
      && longitude <= 180
      && latitude >= -90
      && latitude <= 90
      && !(longitude === 0 && latitude === 0);
  }

  champs(row: T) {
    return ficheAffichage(this.resource, row, this.page.fields);
  }

  hrefModification(row: T): string {
    const href = this.page.editHref;
    if (!href) throw new Error('URL de modification absente.');
    return typeof href === 'function' ? href(row) : href;
  }

  messageErreur(problem: ApiProblem): string {
    return apiProblemMessage(problem);
  }

  actionTerminee(action: ActionMeta<T>): void {
    if (action.method === 'DELETE' && this.page.returnHref) {
      void this.router.navigateByUrl(this.page.returnHref);
      return;
    }
    if (action.method === 'DELETE') {
      this.actionReussie.emit(action);
      return;
    }
    this.actionReussie.emit(action);
    this.charger();
  }

  get page(): PageConsulte<T> {
    const definition = this.resource.pages.consulte;
    if (!definition) {
      throw new Error(`Page de consultation absente pour "${this.resource.name}".`);
    }
    return definition;
  }

  get actions(): readonly ActionMeta<T>[] {
    return actionsSelonCapacites(this.resource, this.page.actions);
  }
}
