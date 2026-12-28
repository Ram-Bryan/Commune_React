import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import * as L from 'leaflet';
import { APJ_RESOURCE_REGISTRY, ApjMetaService } from '../../core/apj/services';
import { APJ_RESOURCES } from '../../app.config';
import { METADATA_BACKEND_FIXTURE } from '../../core/apj/apj-metadata.fixture';
import { ApjMapComponent, MapPoint } from './apj-map.component';
import { CartePageComponent } from './carte-page.component';

describe('CartePageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CartePageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: APJ_RESOURCE_REGISTRY,
          useValue: APJ_RESOURCES,
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('charge les trois ressources paginées, conserve les zones sans points et sécurise les coordonnées', () => {
    const metadata = TestBed.inject(ApjMetaService);
    metadata.charger().subscribe();
    http
      .expectOne((request) => request.method === 'GET' && request.url === '/api/v1/apj/metadata')
      .flush(METADATA_BACKEND_FIXTURE);
    const fixture = TestBed.createComponent(CartePageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    expect(fixture.nativeElement.querySelector('a[href="/apj/communes/nouvelle"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[href="/apj/fokontany/nouvelle"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[href="/apj/logements/nouvelle"]')).toBeTruthy();

    const communes = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/communes' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200',
    );
    const fokontany = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/fokontany' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200',
    );
    const logements = http.expectOne(
      (request) =>
        request.url === '/api/v1/apj/logements' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '200',
    );

    communes.flush({
      rows: [
        {
          id: 'COM1',
          nom: 'Commune 1',
          points: [{ longitude: 47.5, latitude: -18.9 }],
        },
        { id: 'COM2', nom: 'Commune 2' },
      ],
      page: 1,
      pageSize: 200,
      total: 2,
    });
    fokontany.flush({
      rows: [
        {
          id: 'FOK1',
          idcommune: 'COM1',
          nom: 'Fokontany 1',
          points: [{ longitude: 47.51, latitude: -18.91 }],
        },
        { id: 'FOK2', idcommune: 'COM1', nom: 'Fokontany 2', points: [] },
      ],
      page: 1,
      pageSize: 200,
      total: 2,
    });
    logements.flush({
      rows: [
        {
          id: 'LOG1',
          idfokontany: 'FOK1',
          nom: 'Maison',
          longitude: 47.55,
          latitude: -18.85,
        },
        {
          id: 'LOG2',
          idfokontany: 'FOK2',
          nom: null,
          longitude: Number.NaN,
          latitude: -18.8,
        },
      ],
      page: 1,
      pageSize: 200,
      total: 2,
    });

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
    expect(component.polygons()).toHaveLength(2);
    expect(component.polygons().find((polygon) => polygon.id === 'COM2')?.points).toEqual([]);

    const commune1 = component.polygons().find((polygon) => polygon.id === 'COM1')!;
    component.selectionnerCommune(commune1);
    expect(component.fokontanyDeCommune('COM1').map((zone) => zone.id))
      .toEqual(['FOK1', 'FOK2']);
    expect(component.markers()).toHaveLength(1);
    expect(component.markers()[0].label).toBe('Maison');

    const fokontany2 = component.fokontanyDeCommune('COM1')[1];
    component.selectionnerFokontany(fokontany2);
    expect(component.markers()).toEqual([]);
    expect(component.coordonnees(component.logementsDeFokontany('FOK1')[0]))
      .toBe('47.5500, -18.8500');
    expect(component.coordonnees(component.logementsDeFokontany('FOK2')[0]))
      .toBe('Coordonnées non renseignées');
    fixture.destroy();
  });
});

describe('ApjMapComponent', () => {
  interface MapInterne {
    map: L.Map | null;
    sommets: MapPoint[];
    editionLayers: L.Layer[];
  }

  it('préremplit les sommets éditables et retire le doublon de fermeture', () => {
    const fixture = TestBed.createComponent(ApjMapComponent);
    fixture.componentRef.setInput('polygonEditable', true);
    fixture.componentRef.setInput('polygonPoints', [
      { longitude: 47.5, latitude: -18.9 },
      { longitude: 47.6, latitude: -18.9 },
      { longitude: 47.6, latitude: -18.8 },
      { longitude: 47.5, latitude: -18.9 },
    ]);
    fixture.detectChanges();

    const instance = fixture.componentInstance as unknown as MapInterne;
    expect(instance.sommets).toEqual([
      { longitude: 47.5, latitude: -18.9 },
      { longitude: 47.6, latitude: -18.9 },
      { longitude: 47.6, latitude: -18.8 },
    ]);
    expect(instance.editionLayers.length).toBeGreaterThanOrEqual(4);
    fixture.destroy();
  });

  it('ajoute, déplace et supprime des sommets en émettant un anneau fermé', () => {
    const fixture = TestBed.createComponent(ApjMapComponent);
    fixture.componentRef.setInput('polygonEditable', true);
    fixture.detectChanges();

    const instance = fixture.componentInstance as unknown as MapInterne;
    const emissions: MapPoint[][] = [];
    fixture.componentInstance.polygonChange.subscribe((points) => emissions.push(points));
    const cliquer = (longitude: number, latitude: number) => {
      instance.map!.fire('click', { latlng: L.latLng(latitude, longitude) });
    };

    cliquer(47.5, -18.9);
    cliquer(47.6, -18.9);
    cliquer(0, 0);
    cliquer(47.6, -18.8);
    expect(emissions.at(-1)).toEqual([
      { longitude: 47.5, latitude: -18.9 },
      { longitude: 47.6, latitude: -18.9 },
      { longitude: 47.6, latitude: -18.8 },
      { longitude: 47.5, latitude: -18.9 },
    ]);

    const marqueur = instance.editionLayers.find(
      (layer): layer is L.Marker => layer instanceof L.Marker,
    );
    expect(marqueur).toBeTruthy();
    marqueur!.setLatLng(L.latLng(-18.7, 47.7));
    marqueur!.fire('dragend');
    expect(emissions.at(-1)).toEqual([
      { longitude: 47.7, latitude: -18.7 },
      { longitude: 47.6, latitude: -18.9 },
      { longitude: 47.6, latitude: -18.8 },
      { longitude: 47.7, latitude: -18.7 },
    ]);

    const marqueurSuivant = instance.editionLayers.find(
      (layer): layer is L.Marker => layer instanceof L.Marker,
    );
    marqueurSuivant!.fire('click');
    expect(emissions.at(-1)).toEqual([
      { longitude: 47.6, latitude: -18.9 },
      { longitude: 47.6, latitude: -18.8 },
      { longitude: 47.6, latitude: -18.9 },
    ]);
    fixture.destroy();
  });

  it('cadre la carte sur les polygones de référence sans être distrait par le marqueur', () => {
    const fixture = TestBed.createComponent(ApjMapComponent);
    fixture.componentRef.setInput('fitPolygonsOnly', true);
    fixture.componentRef.setInput('polygons', [
      {
        id: 'COM1',
        label: 'Commune 1',
        points: [
          { longitude: 47.5, latitude: -18.9 },
          { longitude: 47.6, latitude: -18.9 },
          { longitude: 47.6, latitude: -18.8 },
          { longitude: 47.5, latitude: -18.9 },
        ],
      },
    ]);
    fixture.componentRef.setInput('marker', { longitude: 50, latitude: -20 });
    fixture.detectChanges();

    const instance = fixture.componentInstance as unknown as { map: L.Map | null };
    const fitBounds = vi.spyOn(instance.map!, 'fitBounds');
    fixture.componentRef.setInput('polygons', [
      {
        id: 'COM2',
        label: 'Commune 2',
        points: [
          { longitude: 47.1, latitude: -19.2 },
          { longitude: 47.2, latitude: -19.2 },
          { longitude: 47.2, latitude: -19.1 },
          { longitude: 47.1, latitude: -19.2 },
        ],
      },
    ]);
    fixture.detectChanges();

    expect(fitBounds).toHaveBeenCalledTimes(1);
    const bounds = fitBounds.mock.calls[0][0] as L.LatLngBounds;
    expect(bounds.getWest()).toBeCloseTo(47.1);
    expect(bounds.getEast()).toBeCloseTo(47.2);
    expect(bounds.getSouth()).toBeCloseTo(-19.2);
    expect(bounds.getNorth()).toBeCloseTo(-19.1);
    fixture.destroy();
  });

  it('détruit la carte Leaflet lors de la destruction du composant', () => {
    const fixture = TestBed.createComponent(ApjMapComponent);
    fixture.componentRef.setInput('polygons', [
      {
        id: 'COM1',
        label: 'Commune 1',
        points: [
          { longitude: 47.5, latitude: -18.9 },
          { longitude: 47.6, latitude: -18.9 },
          { longitude: 47.6, latitude: -18.8 },
        ],
      },
    ]);
    fixture.componentRef.setInput('markers', [
      { longitude: 47.55, latitude: -18.85, label: 'Maison' },
    ]);
    fixture.detectChanges();

    const instance = fixture.componentInstance as unknown as {
      map: { remove(): void } | null;
    };
    const map = instance.map;
    expect(map).toBeTruthy();
    const remove = vi.spyOn(map!, 'remove');
    fixture.destroy();
    expect(remove).toHaveBeenCalledTimes(1);
    expect(instance.map).toBeNull();
  });
});
