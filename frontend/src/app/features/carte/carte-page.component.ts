import { Component, OnDestroy, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, Subscription, catchError, forkJoin, map, of, timeout } from 'rxjs';
import { ApjMetaService, ApjResourceService } from '../../core/apj/services';
import { CommuneDto, FokontanyDto, GeoPointDto, LogementDto } from '../commune/models';
import { ApjMapComponent, MapPoint, MapPolygon, pointGeoValide } from './apj-map.component';
import { apiProblemMessage, toApiProblem } from '../../core/api/api-error';

@Component({
  selector: 'commune-carte-page',
  standalone: true,
  imports: [ApjMapComponent, RouterLink],
  template: `
    <header class="heading">
      <div>
        <h1>Carte des communes, fokontany et logements</h1>
        <p class="subtitle">Sélectionnez une commune pour consulter ses fokontany et logements.</p>
      </div>
      <div class="heading-actions">
        @if (communeSelectionnee()) {
          <button type="button" class="secondary" (click)="afficherToutes()">
            Toutes les communes
          </button>
        }
        <nav class="quick-links" aria-label="Créer une ressource géographique">
          <a routerLink="/apj/communes/nouvelle">Nouvelle commune</a>
          <a routerLink="/apj/fokontany/nouvelle">Nouveau fokontany</a>
          <a routerLink="/apj/logements/nouvelle">Nouveau logement</a>
        </nav>
      </div>
    </header>
    @if (loading()) {
      <p class="status" role="status">Chargement des données géographiques…</p>
    } @else if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
    } @else {
      <div class="map-layout">
        <section class="map-frame" aria-label="Carte interactive">
        <apj-map
          [label]="'Carte des communes, fokontany et logements'"
          [polygons]="polygons()"
          [markers]="markers()"
          (polygonClick)="selectionnerCommune($event)"
        />
          <footer>Consultation seule — dessin des polygones non disponible</footer>
        </section>
        <aside class="context-panel">
          @if (communeSelectionnee(); as commune) {
            <p class="eyebrow">Commune sélectionnée</p>
            <div class="section-heading">
              <h2>{{ commune.label }}</h2>
              <span class="record-links">
                <a [routerLink]="['/apj/communes', commune.id]">Consulter</a>
                <a [routerLink]="['/apj/communes', commune.id, 'modifier']">Modifier</a>
              </span>
            </div>
            <p class="context-summary">
              {{ fokontanyDeCommune(commune.id).length }} fokontany affichés ·
              {{ logementsDeCommune(commune.id).length }} logements chargés
            </p>
            <section class="context-section">
              <h3>Fokontany</h3>
              <ul class="context-list">
                @for (fokontany of fokontanyDeCommune(commune.id); track fokontany.id) {
                  <li class="context-row">
                    <button
                      type="button"
                      class="context-item"
                      [class.selected]="fokontanySelectionne()?.id === fokontany.id"
                      [attr.aria-pressed]="fokontanySelectionne()?.id === fokontany.id ? 'true' : 'false'"
                      (click)="selectionnerFokontany(fokontany)"
                    >
                      <span>{{ fokontany.label }}</span>
                      <small>{{ logementsDeFokontany(fokontany.id).length }} log.</small>
                    </button>
                    <span class="record-links">
                      <a [routerLink]="['/apj/fokontany', fokontany.id]">Consulter</a>
                      <a [routerLink]="['/apj/fokontany', fokontany.id, 'modifier']">Modifier</a>
                    </span>
                  </li>
                } @empty {
                  <li class="empty">Aucun fokontany disponible pour cette commune.</li>
                }
              </ul>
            </section>
            @if (fokontanySelectionne(); as fokontany) {
              <section class="context-section">
                <div class="section-heading">
                  <h3>Logements — {{ fokontany.label }}</h3>
                  <a routerLink="/apj/logements/nouvelle">Nouveau logement</a>
                </div>
                <ul class="logement-list">
                  @for (logement of logementsDeFokontany(fokontany.id); track logement.id) {
                    <li class="logement-item">
                      <div>
                        <strong>{{ logement.nom || 'Logement ' + logement.id }}</strong>
                        <small>{{ coordonnees(logement) }}</small>
                      </div>
                      <span class="record-links">
                        <a [routerLink]="['/apj/logements', logement.id]">Consulter</a>
                        <a [routerLink]="['/apj/logements', logement.id, 'modifier']">Modifier</a>
                      </span>
                    </li>
                  } @empty {
                    <li class="empty">Aucun logement chargé pour ce fokontany.</li>
                  }
                </ul>
              </section>
            }
          } @else {
            <p class="eyebrow">Vue générale</p>
            <h2>Communes</h2>
            <p class="context-summary">Sélectionnez une commune sur la carte ou dans la liste.</p>
            <ul class="context-list commune-list">
              @for (commune of polygons(); track commune.id) {
                <li class="context-row">
                  <button
                    type="button"
                    class="context-item"
                    [attr.aria-pressed]="communeSelectionnee()?.id === commune.id ? 'true' : 'false'"
                    (click)="selectionnerCommune(commune)"
                  >
                    <span>{{ commune.label }}</span>
                    <small>{{ logementsDeCommune(commune.id).length }} log.</small>
                  </button>
                  <span class="record-links">
                    <a [routerLink]="['/apj/communes', commune.id]">Consulter</a>
                    <a [routerLink]="['/apj/communes', commune.id, 'modifier']">Modifier</a>
                  </span>
                </li>
              } @empty {
                <li class="empty">Aucune commune disponible.</li>
              }
            </ul>
          }
        </aside>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        padding: var(--page-pad-y) var(--page-pad-x) 48px;
        color: var(--ink);
        background: var(--paper);
      }
      .heading {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin: 0 0 24px;
      }
      .heading-actions {
        display: grid;
        justify-items: end;
        gap: 10px;
      }
      .quick-links,
      .record-links {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        font-size: 0.8125rem;
        font-weight: 600;
      }
      .quick-links a {
        display: inline-flex;
        align-items: center;
        min-height: var(--control-height);
        padding: 0 12px;
        border: 1px solid var(--outline);
        border-radius: var(--radius-row);
        background: var(--surface);
        color: var(--link);
        text-decoration: none;
      }
      .quick-links a:hover {
        background: var(--surface-low);
        text-decoration: none;
      }
      .record-links a,
      .section-heading > a {
        display: inline-flex;
        align-items: center;
        min-height: var(--control-height);
        padding: 0 4px;
        color: var(--link);
        text-decoration: none;
      }
      .record-links a:hover,
      .section-heading > a:hover {
        text-decoration: underline;
      }
      .section-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .context-row {
        display: grid;
        gap: 6px;
      }
      h1 {
        margin: 0;
        font-family: var(--font-display);
        font-size: 1.75rem;
        line-height: 1.15;
        letter-spacing: -0.02em;
      }
      .subtitle {
        margin: 8px 0 0;
        color: var(--muted);
        font-size: 0.9375rem;
      }
      .status {
        margin: 0;
        color: var(--muted);
        font-size: 0.9375rem;
      }
      .error {
        margin: 0;
        padding: 14px 16px;
        border: 1px solid var(--danger-border);
        border-radius: var(--radius-control);
        background: var(--danger-surface);
        color: var(--danger-ink);
        font-size: 0.9375rem;
      }
      .secondary {
        min-height: var(--control-height);
        padding: 0 18px;
        border: 1px solid transparent;
        border-radius: var(--radius-control);
        background: var(--primary);
        color: var(--primary-contrast);
        font-size: 0.9375rem;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 150ms ease;
      }
      .secondary:hover {
        background: var(--primary-hover);
        color: var(--primary-hover-contrast);
      }
      .map-layout {
        display: grid;
        grid-template-columns: minmax(0, 1.8fr) minmax(280px, 0.9fr);
        align-items: stretch;
        gap: 24px;
      }
      .map-frame,
      .context-panel {
        min-width: 0;
        border: 1px solid var(--separator);
        border-radius: var(--radius-card);
        background: var(--surface);
      }
      .map-frame {
        overflow: hidden;
      }
      .map-frame apj-map {
        display: block;
        padding: 16px;
        background: var(--surface-low);
      }
      .map-frame footer {
        padding: 10px 16px;
        border-top: 1px solid var(--separator);
        color: var(--muted);
        font-size: 0.8125rem;
      }
      .context-panel {
        padding: 24px;
      }
      .eyebrow {
        margin: 0 0 6px;
        color: var(--muted);
        font-size: 0.75rem;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      h2 {
        margin: 0;
        font-family: var(--font-display);
        font-size: 1.375rem;
        line-height: 1.2;
      }
      .context-summary {
        margin: 8px 0 18px;
        color: var(--muted);
        font-size: 0.875rem;
      }
      .context-section {
        margin-top: 20px;
        padding-top: 16px;
        border-top: 1px solid var(--separator);
      }
      h3 {
        margin: 0 0 8px;
        font-size: 0.9375rem;
        font-weight: 600;
      }
      .context-list,
      .logement-list {
        display: grid;
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .context-item {
        width: 100%;
        min-height: var(--control-height);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        border: 1px solid var(--outline);
        border-radius: var(--radius-row);
        background: var(--surface);
        color: var(--ink);
        font-size: 0.875rem;
        text-align: left;
        cursor: pointer;
      }
      .context-item:hover {
        background: var(--surface-low);
      }
      .context-item.selected,
      .context-item[aria-pressed='true'] {
        border-color: var(--link);
        background: color-mix(in srgb, var(--link) 12%, var(--surface));
        color: var(--link);
        font-weight: 600;
        box-shadow: inset 3px 0 0 var(--link);
      }
      .context-item small,
      .logement-list small {
        color: var(--muted);
        font-family: var(--font-family);
        font-size: 0.8125rem;
        font-weight: 400;
      }
      .logement-list li {
        display: grid;
        gap: 6px;
        padding: 10px 12px;
        border: 1px solid var(--separator);
        border-radius: var(--radius-row);
        background: var(--surface-low);
        font-size: 0.875rem;
      }
      .logement-item {
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: 12px;
      }
      .logement-item > div {
        display: grid;
        gap: 3px;
      }
      .empty {
        padding: 12px;
        color: var(--muted);
        font-size: 0.875rem;
      }
      @media (max-width: 900px) {
        .map-layout {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 640px) {
        :host { padding: 20px 16px 32px; }
        .heading { flex-direction: column; }
        .heading-actions { justify-items: start; }
        .context-panel { padding: 20px 16px; }
      }
    `,
  ],
})
export class CartePageComponent implements OnInit, OnDestroy {
  private readonly metadata = inject(ApjMetaService);
  private readonly resources = inject(ApjResourceService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly polygons = signal<readonly MapPolygon[]>([]);
  readonly markers = signal<readonly MapPoint[]>([]);
  readonly communeSelectionnee = signal<MapPolygon | null>(null);
  readonly fokontanySelectionne = signal<MapPolygon | null>(null);

  private communes: readonly CommuneDto[] = [];
  private fokontany: readonly FokontanyDto[] = [];
  private logements: readonly LogementDto[] = [];
  private abonnement?: Subscription;

  ngOnInit(): void {
    const communes = this.metadata.obtenir<CommuneDto>('communes');
    const fokontany = this.metadata.obtenir<FokontanyDto>('fokontany');
    const logements = this.metadata.obtenir<LogementDto>('logements');

    this.abonnement = forkJoin({
      communes: this.requete(this.resources.rechercherTout<CommuneDto>(communes)),
      fokontany: this.requete(this.resources.rechercherTout<FokontanyDto>(fokontany)),
      logements: this.requete(this.resources.rechercherTout<LogementDto>(logements)),
    }).subscribe({
      next: ({ communes: communesChargees, fokontany: fokontanyCharges, logements: logementsCharges }) => {
        this.communes = communesChargees.value;
        this.fokontany = fokontanyCharges.value;
        this.logements = logementsCharges.value;
        const erreurs = [
          communesChargees.error,
          fokontanyCharges.error,
          logementsCharges.error,
        ].filter((message): message is string => Boolean(message));
        this.error.set(erreurs.length
          ? `Chargement géographique partiel : ${erreurs.join(' | ')}`
          : '');
        this.afficherToutes();
        this.loading.set(false);
      },
      error: (problem: unknown) => {
        this.error.set(apiProblemMessage(toApiProblem(problem)));
        this.loading.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.abonnement?.unsubscribe();
    this.abonnement = undefined;
  }

  private requete<T extends object>(
    observable: Observable<readonly T[]>,
  ): Observable<{ value: readonly T[]; error: string | null }> {
    return observable.pipe(
      timeout(15000),
      map((value) => ({ value, error: null as string | null })),
      catchError((problem: unknown) => {
        const message = problem instanceof Error && problem.name === 'TimeoutError'
          ? 'La requête géographique a expiré.'
          : apiProblemMessage(toApiProblem(problem));
        return of({ value: [] as readonly T[], error: message });
      }),
    );
  }

  afficherToutes(): void {
    this.communeSelectionnee.set(null);
    this.fokontanySelectionne.set(null);
    this.polygons.set(this.communes.map((commune) => ({
      id: commune.id,
      label: commune.nom,
      points: this.pointsValides(commune.points),
    })));
    this.markers.set([]);
  }

  selectionnerCommune(polygon: MapPolygon): void {
    if (this.communeSelectionnee() && this.fokontany.some((item) => item.id === polygon.id)) {
      this.selectionnerFokontany(polygon);
      return;
    }
    this.communeSelectionnee.set(polygon);
    this.fokontanySelectionne.set(null);
    const fokontanyCommune = this.fokontany.filter(
      (fokontany) => fokontany.idcommune === polygon.id,
    );
    const idsFokontany = new Set(fokontanyCommune.map((fokontany) => fokontany.id));
    this.polygons.set(fokontanyCommune.map((fokontany) => ({
      id: fokontany.id,
      label: fokontany.nom,
      points: this.pointsValides(fokontany.points),
    })));
    this.markers.set(this.marqueursLogements(
      this.logements.filter((logement) => idsFokontany.has(logement.idfokontany)),
    ));
  }

  selectionnerFokontany(fokontany: MapPolygon): void {
    this.fokontanySelectionne.set(fokontany);
    this.markers.set(this.marqueursLogements(
      this.logements.filter((logement) => logement.idfokontany === fokontany.id),
    ));
  }

  fokontanyDeCommune(idcommune: string): MapPolygon[] {
    return this.polygons().filter((polygon) =>
      this.fokontany.some((fokontany) => fokontany.id === polygon.id && fokontany.idcommune === idcommune),
    );
  }

  logementsDeCommune(idcommune: string): LogementDto[] {
    const ids = new Set(
      this.fokontany.filter((fokontany) => fokontany.idcommune === idcommune)
        .map((fokontany) => fokontany.id),
    );
    return this.logements.filter((logement) => ids.has(logement.idfokontany));
  }

  logementsDeFokontany(idfokontany: string): LogementDto[] {
    return this.logements.filter((logement) => logement.idfokontany === idfokontany);
  }

  coordonnees(logement: LogementDto): string {
    if (
      typeof logement.longitude !== 'number'
      || typeof logement.latitude !== 'number'
      || !this.pointValide(logement.longitude, logement.latitude)
    ) {
      return 'Coordonnées non renseignées';
    }
    return `${logement.longitude.toFixed(4)}, ${logement.latitude.toFixed(4)}`;
  }

  private marqueursLogements(logements: readonly LogementDto[]): MapPoint[] {
    const points: MapPoint[] = [];
    for (const logement of logements) {
      if (
        typeof logement.longitude !== 'number'
        || typeof logement.latitude !== 'number'
        || !this.pointValide(logement.longitude, logement.latitude)
      ) {
        continue;
      }
      points.push({
        longitude: logement.longitude,
        latitude: logement.latitude,
        label: logement.nom ?? `Logement ${logement.id}`,
        id: logement.id,
      });
    }
    return points;
  }

  private pointsValides(points: readonly GeoPointDto[] | undefined): MapPoint[] {
    if (!Array.isArray(points)) return [];
    const resultat: MapPoint[] = [];
    for (const point of points) {
      if (typeof point !== 'object' || point === null) continue;
      const longitude = point.longitude;
      const latitude = point.latitude;
      if (
        typeof longitude !== 'number'
        || typeof latitude !== 'number'
        || !this.pointValide(longitude, latitude)
      ) {
        continue;
      }
      resultat.push({ longitude, latitude });
    }
    return resultat;
  }

  private pointValide(longitude: number, latitude: number): boolean {
    return pointGeoValide(longitude, latitude);
  }
}
