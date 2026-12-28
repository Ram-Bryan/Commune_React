import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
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
        border-radius: 6px;
        background: var(--surface-low);
      }
      @media (max-width: 760px) {
        .leaflet-map { height: 320px; }
      }
    `,
  ],
})
export class ApjMapComponent implements AfterViewInit, OnChanges {
  @ViewChild('mapElement', { static: true }) mapElement!: ElementRef<HTMLDivElement>;
  @Input() label = 'Carte géographique';
  @Input() polygons: readonly MapPolygon[] = [];
  @Input() markers: readonly MapPoint[] = [];
  @Input() marker: MapPoint | null = null;
  @Input() markerEditable = false;
  @Output() polygonClick = new EventEmitter<MapPolygon>();
  @Output() markerChange = new EventEmitter<MapPoint>();

  private map: L.Map | null = null;
  private markerLayer: L.Marker | null = null;
  private layers: L.Layer[] = [];

  ngAfterViewInit(): void {
    this.map = L.map(this.mapElement.nativeElement, {
      attributionControl: true,
    }).setView([-18.9, 47.5], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(this.map);
    this.map.on('click', (event: L.LeafletMouseEvent) => {
      if (!this.markerEditable) return;
      const point = { longitude: event.latlng.lng, latitude: event.latlng.lat };
      this.positionnerMarqueur(point);
      this.markerChange.emit(point);
    });
    this.actualiser();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.map && (
      changes['polygons'] || changes['markers'] || changes['marker']
    )) {
      this.actualiser();
    }
  }

  private actualiser(): void {
    if (!this.map) return;
    for (const layer of this.layers) this.map.removeLayer(layer);
    this.layers = [];
    this.markerLayer = null;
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
    const bounds = this.mapBounds();
    if (bounds) this.map.fitBounds(bounds, { padding: [20, 20], maxZoom: 15 });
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
    const bounds = L.latLngBounds([]);
    for (const polygon of this.polygons) {
      for (const point of polygon.points) {
        const position = this.position(point);
        if (position) bounds.extend(position);
      }
    }
    for (const point of this.markers) {
      const position = this.position(point);
      if (position) bounds.extend(position);
    }
    if (this.marker) {
      const position = this.position(this.marker);
      if (position) bounds.extend(position);
    }
    return bounds.isValid() ? bounds : null;
  }
}
