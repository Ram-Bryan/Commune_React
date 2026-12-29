import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import * as L from 'leaflet';

export interface MapPoint {
  longitude: number;
  latitude: number;
  label?: string;
  id?: string;
}

export interface MapPolygon {
  id: string;
  label: string;
  points: readonly MapPoint[];
}

export function pointGeoValide(longitude: number, latitude: number): boolean {
  return Number.isFinite(longitude)
    && Number.isFinite(latitude)
    && !(longitude === 0 && latitude === 0)
    && longitude >= -180
    && longitude <= 180
    && latitude >= -90
    && latitude <= 90;
}

@Component({
  selector: 'apj-map',
  standalone: true,
  template: `
    <div
      #mapElement
      class="leaflet-map"
      role="region"
      [attr.aria-label]="label"
    ></div>
  `,
  styles: [
    `
      :host { display: block; }
      .leaflet-map {
        width: 100%;
        height: 420px;
        border: 1px solid var(--line);
        border-radius: var(--radius-control);
        background: var(--surface-low);
      }
      @media (max-width: 760px) {
        .leaflet-map { height: 320px; }
      }
    `,
  ],
})
export class ApjMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapElement', { static: true }) mapElement!: ElementRef<HTMLDivElement>;
  @Input() label = 'Carte géographique';
  @Input() polygons: readonly MapPolygon[] = [];
  @Input() markers: readonly MapPoint[] = [];
  @Input() marker: MapPoint | null = null;
  @Input() markerEditable = false;
  @Input() polygonEditable = false;
  @Input() polygonPoints: readonly MapPoint[] = [];
  /** Cadre la carte sur les polygones de référence plutôt que sur le marqueur ou le dessin. */
  @Input() fitPolygonsOnly = false;
  @Output() polygonClick = new EventEmitter<MapPolygon>();
  @Output() markerChange = new EventEmitter<MapPoint>();
  @Output() polygonChange = new EventEmitter<MapPoint[]>();

  private map: L.Map | null = null;
  private markerLayer: L.Marker | null = null;
  private layers: L.Layer[] = [];
  private editionLayers: L.Layer[] = [];
  private sommets: MapPoint[] = [];

  ngAfterViewInit(): void {
    this.map = L.map(this.mapElement.nativeElement, {
      attributionControl: true,
    }).setView([-18.9, 47.5], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(this.map);
    this.map.on('click', (event: L.LeafletMouseEvent) => {
      if (this.polygonEditable) {
        this.ajouterSommet({ longitude: event.latlng.lng, latitude: event.latlng.lat });
        return;
      }
      if (!this.markerEditable) return;
      const point = { longitude: event.latlng.lng, latitude: event.latlng.lat };
      this.positionnerMarqueur(point);
      this.markerChange.emit(point);
    });
    this.actualiser();
  }

  ngOnChanges(changes: SimpleChanges): void {
    let actualiser = false;
    if (changes['polygonPoints'] || changes['polygonEditable']) {
      const normalises = this.normaliserSommets(this.polygonPoints);
      if (!this.memesSommets(normalises, this.sommets)) {
        this.sommets = normalises;
        actualiser = true;
      } else if (changes['polygonEditable']) {
        actualiser = true;
      }
    }
    if (!this.map) return;
    if (
      actualiser
      || changes['polygons']
      || changes['markers']
      || changes['marker']
      || changes['fitPolygonsOnly']
    ) {
      this.actualiser();
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
    this.map = null;
    this.layers = [];
    this.editionLayers = [];
    this.markerLayer = null;
    this.sommets = [];
  }

  private actualiser(): void {
    if (!this.map) return;
    if (this.markerLayer) {
      this.map.removeLayer(this.markerLayer);
      this.markerLayer = null;
    }
    for (const layer of this.layers) this.map.removeLayer(layer);
    this.layers = [];
    const styles = getComputedStyle(this.mapElement.nativeElement);
    const primary = styles.getPropertyValue('--primary').trim();
    const accent = styles.getPropertyValue('--accent').trim();

    for (const polygon of this.polygons) {
      const coordinates = this.coordinates(polygon.points);
      if (coordinates.length < 3) continue;
      const layer = L.polygon(coordinates, {
        color: primary,
        weight: 2,
        fillColor: primary,
        fillOpacity: 0.25,
      }).bindTooltip(polygon.label);
      layer.on('click', () => this.polygonClick.emit(polygon));
      layer.addTo(this.map);
      this.layers.push(layer);
    }

    for (const point of this.markers) {
      const position = this.position(point);
      if (!position) continue;
      const layer = L.circleMarker(position, {
        radius: 7,
        color: primary,
        fillColor: accent,
        fillOpacity: 1,
        weight: 2,
      });
      if (point.label) layer.bindTooltip(point.label);
      layer.addTo(this.map);
      this.layers.push(layer);
    }

    if (this.marker) this.positionnerMarqueur(this.marker);
    this.dessinerEditionPolygone();
    const bounds = this.mapBounds();
    if (bounds) this.map.fitBounds(bounds, { padding: [20, 20], maxZoom: 17 });
  }

  private dessinerEditionPolygone(): void {
    if (!this.map) return;
    for (const layer of this.editionLayers) this.map.removeLayer(layer);
    this.editionLayers = [];
    if (!this.polygonEditable) return;

    const positions = this.coordinates(this.sommets);
    if (positions.length >= 3) {
      const polygone = L.polygon(positions, {
        color: '#1f6f5c',
        weight: 2,
        fillColor: '#1f6f5c',
        fillOpacity: 0.15,
        interactive: false,
      }).addTo(this.map);
      this.editionLayers.push(polygone);
    } else if (positions.length === 2) {
      const ligne = L.polyline(positions, {
        color: '#1f6f5c',
        weight: 2,
        interactive: false,
      }).addTo(this.map);
      this.editionLayers.push(ligne);
    }

    const icone = L.divIcon({
      className: 'apj-sommet',
      html: '<span style="display:block;width:14px;height:14px;margin:1px;border-radius:50%;background:#1f6f5c;border:2px solid #ffffff;box-sizing:border-box;"></span>',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    for (let index = 0; index < this.sommets.length; index++) {
      const position = this.position(this.sommets[index]);
      if (!position) continue;
      const rang = index;
      const marqueur = L.marker(position, {
        draggable: true,
        keyboard: true,
        icon: icone,
        bubblingMouseEvents: false,
      }).addTo(this.map);
      marqueur.on('click', (event: L.LeafletMouseEvent) => {
        if (event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
        this.supprimerSommet(rang);
      });
      marqueur.on('dragend', () => {
        const latlng = marqueur.getLatLng();
        this.remplacerSommet(rang, { longitude: latlng.lng, latitude: latlng.lat });
      });
      this.editionLayers.push(marqueur);
    }
  }

  private ajouterSommet(point: MapPoint): void {
    if (!this.polygonEditable || !pointGeoValide(point.longitude, point.latitude)) return;
    this.sommets = [
      ...this.sommets,
      { longitude: point.longitude, latitude: point.latitude },
    ];
    this.dessinerEditionPolygone();
    this.emettrePolygone();
  }

  private supprimerSommet(index: number): void {
    if (index < 0 || index >= this.sommets.length) return;
    this.sommets = this.sommets.filter((_, position) => position !== index);
    this.dessinerEditionPolygone();
    this.emettrePolygone();
  }

  private remplacerSommet(index: number, point: MapPoint): void {
    if (index < 0 || index >= this.sommets.length) return;
    if (!pointGeoValide(point.longitude, point.latitude)) return;
    this.sommets = this.sommets.map((courant, position) =>
      position === index
        ? { longitude: point.longitude, latitude: point.latitude }
        : courant,
    );
    this.dessinerEditionPolygone();
    this.emettrePolygone();
  }

  private emettrePolygone(): void {
    const points: MapPoint[] = this.sommets.map((point) => ({
      longitude: point.longitude,
      latitude: point.latitude,
    }));
    if (points.length) points.push({ ...points[0] });
    this.polygonChange.emit(points);
  }

  private normaliserSommets(points: readonly MapPoint[] | null | undefined): MapPoint[] {
    if (!points || !Array.isArray(points)) return [];
    const resultat: MapPoint[] = [];
    for (const point of points) {
      if (!point || typeof point !== 'object') continue;
      const longitude = Number(point.longitude);
      const latitude = Number(point.latitude);
      if (!pointGeoValide(longitude, latitude)) continue;
      resultat.push({ longitude, latitude });
    }
    if (resultat.length > 1) {
      const premier = resultat[0];
      const dernier = resultat[resultat.length - 1];
      if (premier.longitude === dernier.longitude && premier.latitude === dernier.latitude) {
        resultat.pop();
      }
    }
    return resultat;
  }

  private memesSommets(gauche: readonly MapPoint[], droite: readonly MapPoint[]): boolean {
    if (gauche.length !== droite.length) return false;
    for (let i = 0; i < gauche.length; i++) {
      if (
        gauche[i].longitude !== droite[i].longitude
        || gauche[i].latitude !== droite[i].latitude
      ) {
        return false;
      }
    }
    return true;
  }

  private positionnerMarqueur(point: MapPoint): void {
    if (!this.map) return;
    const position = this.position(point);
    if (!position) return;
    if (this.markerLayer) this.markerLayer.setLatLng(position);
    else {
      this.markerLayer = L.marker(position, {
        draggable: this.markerEditable,
        keyboard: true,
        icon: L.icon({
          iconUrl: '/leaflet/marker-icon.png',
          iconRetinaUrl: '/leaflet/marker-icon-2x.png',
          shadowUrl: '/leaflet/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41],
        }),
      }).addTo(this.map);
      if (this.markerEditable) {
        this.markerLayer.on('moveend', () => {
          const latlng = this.markerLayer?.getLatLng();
          if (!latlng) return;
          this.markerChange.emit({
            longitude: latlng.lng,
            latitude: latlng.lat,
          });
        });
      }
    }
  }

  private position(point: MapPoint): L.LatLng | null {
    if (!pointGeoValide(point.longitude, point.latitude)) return null;
    return L.latLng(point.latitude, point.longitude);
  }

  private coordinates(points: readonly MapPoint[]): L.LatLngExpression[] {
    const result: L.LatLngExpression[] = [];
    for (const point of points) {
      const position = this.position(point);
      if (position) result.push(position);
    }
    return result;
  }

  private mapBounds(): L.LatLngBounds | null {
    const polygonBounds = L.latLngBounds([]);
    for (const polygon of this.polygons) {
      if (this.coordinates(polygon.points).length < 3) continue;
      for (const point of polygon.points) {
        const position = this.position(point);
        if (position) polygonBounds.extend(position);
      }
    }
    if (this.fitPolygonsOnly && polygonBounds.isValid()) {
      return polygonBounds;
    }

    const bounds = L.latLngBounds([]);
    if (polygonBounds.isValid()) {
      bounds.extend(polygonBounds.getSouthWest());
      bounds.extend(polygonBounds.getNorthEast());
    }
    for (const point of this.markers) {
      const position = this.position(point);
      if (position) bounds.extend(position);
    }
    if (this.marker) {
      const position = this.position(this.marker);
      if (position) bounds.extend(position);
    }
    if (this.polygonEditable) {
      for (const point of this.sommets) {
        const position = this.position(point);
        if (position) bounds.extend(position);
      }
    }
    return bounds.isValid() ? bounds : null;
  }
}
