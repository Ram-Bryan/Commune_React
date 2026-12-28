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
                  <button type="button" class="context-item" (click)="selectionnerCommune(commune)">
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
        gap: 10px;
        font-size: 12px;
        font-weight: 600;
      }
      .quick-links a,
      .record-links a,
      .section-heading > a {
        color: var(--forest);
        text-decoration: none;
      }
      .quick-links a:hover,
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
        font-size: 28px;
        line-height: 34px;
        letter-spacing: 0;
      }
      .page-card {
        width: 100%;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: var(--surface);
      }
      .subtitle {
        margin: 6px 0 0;
        color: var(--muted);
      }
      .error { color: var(--danger); }
      .secondary {
        min-height: 38px;
        padding: 8px 14px;
        border: 1px solid var(--forest);
        border-radius: 4px;
        background: var(--forest);
        color: var(--primary-contrast);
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
        font-family: var(--font-display);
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
        font-family: var(--font-family);
        font-size: 11px;
      }
      .logement-list li {
        display: grid;
        gap: 6px;
        padding: 9px 10px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface-low);
        font-size: 12px;
      }
      .logement-item {
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
      }
      .logement-item > div {
        display: grid;
        gap: 3px;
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
        .heading-actions { justify-items: start; }
        .context-panel { padding: 16px; }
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
