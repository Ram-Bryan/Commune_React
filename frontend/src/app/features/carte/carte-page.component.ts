import { Component, inject, OnInit, signal } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, timeout } from 'rxjs';
import { ApjMetaService, ApjResourceService } from '../../core/apj/services';
import { CommuneDto, FokontanyDto, LogementDto } from '../commune/models';
import { ApjMapComponent, MapPoint, MapPolygon } from './apj-map.component';
import { PageResult } from '../../core/affichage/affichage.models';
import { apiProblemMessage } from '../../core/api/api-error';
import { ApiProblem } from '../../core/api/api.models';

@Component({
  selector: 'commune-carte-page',
  standalone: true,
  imports: [ApjMapComponent],
  template: `
    <header class="heading">
      <div>
        <h1>Carte des communes, fokontany et logements</h1>
        <p class="subtitle">Sélectionnez une commune pour consulter ses fokontany et logements.</p>
      </div>
      @if (communeSelectionnee()) {
        <button type="button" class="secondary" (click)="afficherToutes()">
          Toutes les communes
        </button>
      }
    </header>
    @if (loading()) {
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
            <h2>{{ commune.label }}</h2>
            <p class="context-summary">
              {{ fokontanyDeCommune(commune.id).length }} fokontany affichés ·
              {{ logementsDeCommune(commune.id).length }} logements chargés
            </p>
            <section class="context-section">
              <h3>Fokontany</h3>
              <ul class="context-list">
                @for (fokontany of fokontanyDeCommune(commune.id); track fokontany.id) {
                  <li>
                    <button
                      type="button"
                      class="context-item"
                      [class.selected]="fokontanySelectionne()?.id === fokontany.id"
                      (click)="selectionnerFokontany(fokontany)"
                    >
                      <span>{{ fokontany.label }}</span>
                      <small>{{ logementsDeFokontany(fokontany.id).length }} log.</small>
                    </button>
                  </li>
                } @empty {
                  <li class="empty">Aucun fokontany disponible pour cette commune.</li>
                }
              </ul>
            </section>
            @if (fokontanySelectionne(); as fokontany) {
              <section class="context-section">
                <h3>Logements — {{ fokontany.label }}</h3>
                <ul class="logement-list">
                  @for (logement of logementsDeFokontany(fokontany.id); track logement.id) {
                    <li>
                      <strong>{{ logement.nom || 'Logement ' + logement.id }}</strong>
                      <small>{{ coordonnees(logement) }}</small>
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
                <li>
                  <button type="button" class="context-item" (click)="selectionnerCommune(commune)">
                    <span>{{ commune.label }}</span>
                    <small>{{ logementsDeCommune(commune.id).length }} log.</small>
                  </button>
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
        padding: 28px 24px 46px;
        color: var(--ink);
        background: var(--paper);
      }
      .heading {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin: 0 0 20px;
      }
      h1 {
        margin: 0;
        font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
        font-size: 28px;
        line-height: 34px;
        letter-spacing: 0;
      }
      .page-card {
        width: 100%;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: var(--surface, #fff);
      }
      .subtitle {
        margin: 6px 0 0;
        color: var(--muted);
      }
      .error { color: #991b1b; }
      .secondary {
        min-height: 38px;
        padding: 8px 14px;
        border: 1px solid var(--forest);
        border-radius: 4px;
        background: var(--forest);
        color: #fff;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .map-layout {
        display: grid;
        grid-template-columns: minmax(0, 1.8fr) minmax(260px, 0.9fr);
        align-items: stretch;
        gap: 24px;
      }
      .map-frame,
      .context-panel {
        min-width: 0;
        border: 1px solid var(--line);
        border-radius: 6px;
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
        padding: 8px 16px;
        border-top: 1px solid var(--line);
        color: var(--muted);
        font-size: 11px;
      }
      .context-panel {
        padding: 22px 24px;
      }
      .eyebrow {
        margin: 0 0 4px;
        color: var(--muted);
        font-size: 11px;
      }
      h2 {
        margin: 0;
        font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
        font-size: 22px;
        line-height: 28px;
      }
      .context-summary {
        margin: 6px 0 18px;
        color: var(--muted);
        font-size: 12px;
      }
      .context-section {
        margin-top: 18px;
        padding-top: 16px;
        border-top: 1px solid var(--line);
      }
      h3 {
        margin: 0 0 8px;
        font-size: 14px;
      }
      .context-list,
      .logement-list {
        display: grid;
        gap: 4px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .context-item {
        width: 100%;
        min-height: 38px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface);
        color: var(--ink);
        text-align: left;
        cursor: pointer;
      }
      .context-item:hover,
      .context-item.selected {
        border-color: var(--forest);
        background: var(--surface-low);
        color: var(--forest);
      }
      .context-item small,
      .logement-list small {
        color: var(--muted);
        font-family: "IBM Plex Mono", monospace;
        font-size: 11px;
      }
      .logement-list li {
        display: grid;
        gap: 3px;
        padding: 9px 10px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface-low);
        font-size: 12px;
      }
      .empty {
        padding: 10px;
        color: var(--muted);
        font-size: 12px;
      }
      @media (max-width: 900px) {
        .map-layout {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 640px) {
        :host { padding: 20px 16px 32px; }
        .heading { flex-direction: column; }
        .context-panel { padding: 16px; }
      }
    `,
  ],
})
export class CartePageComponent implements OnInit {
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

  ngOnInit(): void {
    const communes = this.metadata.obtenir<CommuneDto>('communes');
    const fokontany = this.metadata.obtenir<FokontanyDto>('fokontany');
    const logements = this.metadata.obtenir<LogementDto>('logements');

    forkJoin({
      communesPage: this.requete<PageResult<CommuneDto>>(
        this.resources.rechercher<CommuneDto>(communes, {}, 1, 100),
      ),
      fokontanyPage: this.requete<PageResult<FokontanyDto>>(
        this.resources.rechercher<FokontanyDto>(fokontany, {}, 1, 100),
      ),
      logementsPage: this.requete<PageResult<LogementDto>>(
        this.resources.rechercher<LogementDto>(logements, {}, 1, 100),
      ),
    }).subscribe({
      next: ({ communesPage, fokontanyPage, logementsPage }) => {
        this.communes = communesPage.value.rows;
        this.fokontany = fokontanyPage.value.rows;
        this.logements = logementsPage.value.rows;
        const erreurs = [
          communesPage.error,
          fokontanyPage.error,
          logementsPage.error,
        ].filter((message): message is string => Boolean(message));
        this.error.set(erreurs.length
          ? `Chargement géographique partiel : ${erreurs.join(' | ')}`
          : '');
        this.afficherToutes();
        this.loading.set(false);
      },
      error: (problem: unknown) => {
        this.error.set(problem instanceof Error
          ? problem.message
          : typeof problem === 'object' && problem !== null
            ? apiProblemMessage(problem as ApiProblem)
            : 'Impossible de charger les données géographiques.');
        this.loading.set(false);
      },
    });
  }

  private requete<
    T extends PageResult<CommuneDto> | PageResult<FokontanyDto> | PageResult<LogementDto>,
  >(
    observable: Observable<T>,
  ) {
    return observable.pipe(
      timeout(15000),
      map((value) => ({ value, error: null as string | null })),
      catchError((problem: unknown) => {
        const message = typeof problem === 'object' && problem !== null
          ? apiProblemMessage(problem as ApiProblem)
          : 'La requête géographique a expiré.';
        return of({
          value: {
            rows: [],
            page: 1,
            pageSize: 100,
            total: 0,
          } as unknown as T,
          error: message,
        });
      }),
    );
  }

  afficherToutes(): void {
    this.communeSelectionnee.set(null);
    this.fokontanySelectionne.set(null);
    this.polygons.set(this.communes.map((commune) => ({
      id: commune.id,
      label: commune.nom,
      points: (commune.points ?? [])
        .filter((point) => this.pointValide(point.longitude, point.latitude))
        .map((point) => ({
          longitude: point.longitude,
          latitude: point.latitude,
        })),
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
      points: (fokontany.points ?? [])
        .filter((point) => this.pointValide(point.longitude, point.latitude))
        .map((point) => ({
          longitude: point.longitude,
          latitude: point.latitude,
        })),
    })));
    this.markers.set(this.logements
      .filter((logement) => idsFokontany.has(logement.idfokontany))
      .map((logement) => ({
        longitude: logement.longitude,
        latitude: logement.latitude,
        label: logement.nom ?? `Logement ${logement.id}`,
        id: logement.id,
      }))
      .filter((point) => this.pointValide(point.longitude, point.latitude)));
  }

  selectionnerFokontany(fokontany: MapPolygon): void {
    this.fokontanySelectionne.set(fokontany);
    this.markers.set(this.logements
      .filter((logement) => logement.idfokontany === fokontany.id)
      .map((logement) => ({
        longitude: logement.longitude,
        latitude: logement.latitude,
        label: logement.nom ?? `Logement ${logement.id}`,
        id: logement.id,
      }))
      .filter((point) => this.pointValide(point.longitude, point.latitude)));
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
    return `${logement.longitude.toFixed(4)}, ${logement.latitude.toFixed(4)}`;
  }

  private pointValide(longitude: number, latitude: number): boolean {
    return Number.isFinite(longitude)
      && Number.isFinite(latitude)
      && !(longitude === 0 && latitude === 0)
      && longitude >= -180
      && longitude <= 180
      && latitude >= -90
      && latitude <= 90;
  }
}
