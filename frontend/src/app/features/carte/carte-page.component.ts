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
      <h1>Carte</h1>
    </header>
    <section class="page-card">
      @if (loading()) {
        <p role="status">Chargement de la carte…</p>
      } @else if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      } @else {
        @if (communeSelectionnee(); as commune) {
          <button type="button" class="secondary" (click)="afficherToutes()">
            Toutes les communes
          </button>
          <p class="selection">Fokontany de {{ commune.label }}</p>
        }
        <apj-map
          [label]="'Carte des communes, fokontany et logements'"
          [polygons]="polygons()"
          [markers]="markers()"
          (polygonClick)="selectionnerCommune($event)"
        />
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        padding: 28px 28px 46px;
        color: var(--ink, #191c19);
        background: var(--paper, #f8faf4);
      }
      .heading {
        margin: 0 0 16px;
      }
      h1 {
        margin: 0;
        font-size: 32px;
        line-height: 1.2;
        letter-spacing: 0;
      }
      .page-card {
        width: min(900px, 100%);
        padding: 18px 22px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 7px;
        background: var(--surface, #fff);
      }
      p {
        margin: 0;
      }
      .selection { margin: 12px 0; font-weight: 700; }
      .error { color: #991b1b; }
      button {
        margin-bottom: 10px;
        padding: 0.55rem 0.85rem;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 5px;
        background: #fff;
        color: var(--ink, #191c19);
        cursor: pointer;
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
    this.communeSelectionnee.set(polygon);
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
