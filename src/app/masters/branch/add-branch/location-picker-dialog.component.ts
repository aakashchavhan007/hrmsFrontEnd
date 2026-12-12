import { Component, Inject, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

export interface LocationPickerResult {
  locationUrl: string;
  latitude: number;
  longitude: number;
  address?: string;
  areaName?: string;
  pincode?: string;
  city?: string;
  state?: string;
  district?: string;
}

@Component({
  selector: 'app-location-picker-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatTooltipModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="location-dialog-container">
      <div class="dialog-header d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
        <div class="d-flex align-items-center gap-2">
          <mat-icon class="text-primary">location_on</mat-icon>
          <h5 class="mb-0 fw-bold">Select Branch Location (Google Maps)</h5>
        </div>
        <button mat-icon-button (click)="close()" matTooltip="Close">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="dialog-body p-3">
        <!-- Search Bar & Current Location Button -->
        <div class="row g-2 mb-2 align-items-center">
          <div class="col-12 col-md-8 position-relative">
            <div class="input-group">
              <span class="input-group-text bg-white border-end-0">
                <mat-icon class="text-muted" style="font-size: 20px; width: 20px; height: 20px;">search</mat-icon>
              </span>
              <input
                type="text"
                class="form-control border-start-0"
                placeholder="Search any place, hospital, area, city, or address..."
                [(ngModel)]="searchQuery"
                (keyup.enter)="searchPlaces()"
                (input)="onSearchInput()"
              />
              <button class="btn btn-primary" type="button" (click)="searchPlaces()" [disabled]="isSearching">
                <span *ngIf="!isSearching">Search</span>
                <span *ngIf="isSearching" class="spinner-border spinner-border-sm"></span>
              </button>
            </div>

            <!-- Search Suggestions Dropdown -->
            <div class="search-suggestions shadow-sm border rounded bg-white" *ngIf="suggestions.length > 0">
              <div
                class="suggestion-item p-2 border-bottom"
                *ngFor="let item of suggestions"
                (click)="selectSuggestion(item)"
              >
                <div class="fw-semibold text-dark text-truncate">{{ item.display_name.split(',')[0] }}</div>
                <small class="text-muted text-truncate d-block">{{ item.display_name }}</small>
              </div>
            </div>
          </div>

          <div class="col-12 col-md-4">
            <button
              type="button"
              class="btn btn-outline-primary w-100 d-flex align-items-center justify-content-center gap-1"
              (click)="locateUser()"
              [disabled]="isLocating"
            >
              <mat-icon [class.spin-icon]="isLocating" style="font-size: 18px; width: 18px; height: 18px;">my_location</mat-icon>
              <span>{{ isLocating ? 'Locating...' : 'Use Current Live Location' }}</span>
            </button>
          </div>
        </div>

        <!-- Map Container -->
        <div class="map-wrapper rounded border position-relative">
          <div #mapContainer id="mapContainer" class="map-element"></div>
          <div class="map-overlay-hint">
            <small><i class="fa fa-info-circle me-1"></i> Click anywhere on the map or drag the red pin to select location</small>
          </div>
        </div>

        <!-- Selected Location Details Box -->
        <div class="selected-details-card mt-3 p-2 bg-light border rounded">
          <div class="row g-2 align-items-center">
            <div class="col-md-7">
              <div class="d-flex align-items-start gap-2">
                <mat-icon class="text-danger mt-1" style="font-size: 20px; width: 20px; height: 20px;">place</mat-icon>
                <div>
                  <div class="fw-bold text-dark fs-6" *ngIf="currentAddress">
                    {{ currentAddress }}
                  </div>
                  <div class="text-muted small" *ngIf="!currentAddress">
                    No location selected yet. Click on the map or search.
                  </div>
                  <div class="text-muted small mt-1 font-monospace" *ngIf="currentLat && currentLng">
                    Coordinates: <strong>{{ currentLat | number:'1.6-6' }}, {{ currentLng | number:'1.6-6' }}</strong>
                    <span class="badge bg-secondary ms-2" *ngIf="currentPincode">PIN: {{ currentPincode }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="col-md-5">
              <div class="input-group input-group-sm">
                <span class="input-group-text bg-white small">Google Maps URL</span>
                <input type="text" class="form-control form-control-sm bg-white" [value]="googleMapsUrl" readonly />
                <a [href]="googleMapsUrl" target="_blank" class="btn btn-outline-secondary btn-sm" [class.disabled]="!googleMapsUrl" matTooltip="Preview in Google Maps">
                  <mat-icon style="font-size: 16px; width: 16px; height: 16px;">open_in_new</mat-icon>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="dialog-footer d-flex justify-content-end gap-2 px-3 py-2 border-top bg-light">
        <button mat-button type="button" (click)="close()">Cancel</button>
        <button
          mat-raised-button
          color="primary"
          type="button"
          (click)="applyLocation()"
          [disabled]="!currentLat || !currentLng"
        >
          <mat-icon>check</mat-icon>
          Apply This Location
        </button>
      </div>
    </div>
  `,
  styles: [`
    .location-dialog-container {
      width: 100%;
      max-width: 850px;
      margin: 0 auto;
      font-family: inherit;
    }
    .map-wrapper {
      position: relative;
      height: 380px;
      overflow: hidden;
      background-color: #f0f0f0;
    }
    .map-element {
      width: 100%;
      height: 100%;
    }
    .map-overlay-hint {
      position: absolute;
      bottom: 8px;
      left: 8px;
      background: rgba(255, 255, 255, 0.9);
      padding: 3px 8px;
      border-radius: 4px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.2);
      z-index: 1000;
      pointer-events: none;
      font-size: 12px;
      color: #333;
    }
    .search-suggestions {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      max-height: 220px;
      overflow-y: auto;
      z-index: 1050;
    }
    .suggestion-item {
      cursor: pointer;
      transition: background-color 0.15s;
      &:hover {
        background-color: #e8f0fe;
      }
    }
    .spin-icon {
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `]
})
export class LocationPickerDialogComponent implements OnInit, OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef;

  searchQuery: string = '';
  suggestions: any[] = [];
  isSearching: boolean = false;
  isLocating: boolean = false;

  currentLat: number = 18.5204;
  currentLng: number = 73.8567;
  currentAddress: string = '';
  currentArea: string = '';
  currentPincode: string = '';
  currentCity: string = '';
  currentState: string = '';
  currentDistrict: string = '';

  get googleMapsUrl(): string {
    if (this.currentLat && this.currentLng) {
      return `https://www.google.com/maps?q=${this.currentLat.toFixed(6)},${this.currentLng.toFixed(6)}`;
    }
    return '';
  }

  private map: any = null;
  private marker: any = null;
  private searchDebounceTimer: any = null;

  constructor(
    public dialogRef: MatDialogRef<LocationPickerDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { initialLocation?: string; initialAddress?: string }
  ) {}

  ngOnInit(): void {
    this.ensureLeafletLoaded().then(() => {
      this.initMap();
    });
  }

  ngOnDestroy(): void {
    if (this.map) {
      try {
        this.map.remove();
      } catch (e) {}
    }
  }

  private ensureLeafletLoaded(): Promise<void> {
    return new Promise((resolve) => {
      if ((window as any).L) {
        resolve();
        return;
      }

      // Load CSS
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      // Load JS
      if (!document.getElementById('leaflet-js')) {
        const script = document.createElement('script');
        script.id = 'leaflet-js';
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.onload = () => resolve();
        script.onerror = () => resolve();
        document.head.appendChild(script);
      } else {
        const checkInterval = setInterval(() => {
          if ((window as any).L) {
            clearInterval(checkInterval);
            resolve();
          }
        }, 100);
      }
    });
  }

  private initMap(): void {
    const L = (window as any).L;
    if (!L || !this.mapContainer?.nativeElement) return;

    let initialLat = 18.5204;
    let initialLng = 73.8567;
    let initialZoom = 13;

    // Parse initial location if provided
    if (this.data?.initialLocation) {
      const match = this.data.initialLocation.match(/q=([-+]?[0-9]*\.?[0-9]+),\s*([-+]?[0-9]*\.?[0-9]+)/) ||
                    this.data.initialLocation.match(/([-+]?[0-9]*\.?[0-9]+),\s*([-+]?[0-9]*\.?[0-9]+)/);
      if (match) {
        initialLat = parseFloat(match[1]);
        initialLng = parseFloat(match[2]);
        initialZoom = 16;
      }
    }

    this.currentLat = initialLat;
    this.currentLng = initialLng;

    this.map = L.map(this.mapContainer.nativeElement).setView([initialLat, initialLng], initialZoom);

    // OpenStreetMap Tile Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    // Custom Icon or Default Marker
    this.marker = L.marker([initialLat, initialLng], { draggable: true }).addTo(this.map);

    // Marker drag end
    this.marker.on('dragend', (e: any) => {
      const pos = e.target.getLatLng();
      this.updatePosition(pos.lat, pos.lng, true);
    });

    // Map click
    this.map.on('click', (e: any) => {
      this.marker.setLatLng(e.latlng);
      this.updatePosition(e.latlng.lat, e.latlng.lng, true);
    });

    // Fix map rendering when dialog opens
    setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize();
      }
    }, 250);

    // Initial reverse geocode
    this.updatePosition(initialLat, initialLng, true);
  }

  private updatePosition(lat: number, lng: number, reverseGeocode: boolean = true): void {
    this.currentLat = lat;
    this.currentLng = lng;

    if (reverseGeocode) {
      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.address) {
            this.currentAddress = data.display_name || '';
            const addr = data.address;
            this.currentPincode = addr.postcode || '';
            this.currentArea = addr.suburb || addr.neighbourhood || addr.city_district || addr.locality || '';
            this.currentCity = addr.city || addr.town || addr.village || addr.county || '';
            this.currentState = addr.state || '';
            this.currentDistrict = addr.state_district || addr.county || '';
          }
        })
        .catch(err => {
          console.warn('Reverse geocode error:', err);
        });
    }
  }

  locateUser(): void {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    this.isLocating = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.isLocating = false;
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        if (this.map && this.marker) {
          this.map.setView([lat, lng], 16);
          this.marker.setLatLng([lat, lng]);
        }
        this.updatePosition(lat, lng, true);
      },
      (err) => {
        this.isLocating = false;
        alert('Could not retrieve current location: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  onSearchInput(): void {
    clearTimeout(this.searchDebounceTimer);
    if (!this.searchQuery || this.searchQuery.trim().length < 3) {
      this.suggestions = [];
      return;
    }

    this.searchDebounceTimer = setTimeout(() => {
      this.searchPlaces(true);
    }, 400);
  }

  searchPlaces(isSuggestion: boolean = false): void {
    if (!this.searchQuery || this.searchQuery.trim().length < 2) return;

    this.isSearching = true;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(this.searchQuery.trim())}&limit=5&countrycodes=in`;

    fetch(url)
      .then(res => res.json())
      .then(results => {
        this.isSearching = false;
        if (isSuggestion) {
          this.suggestions = results || [];
        } else if (results && results.length > 0) {
          this.selectSuggestion(results[0]);
        } else {
          alert('No places found for "' + this.searchQuery + '". Try another search term.');
        }
      })
      .catch(err => {
        this.isSearching = false;
        console.error('Search error:', err);
      });
  }

  selectSuggestion(item: any): void {
    this.suggestions = [];
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);

    if (this.map && this.marker) {
      this.map.setView([lat, lng], 16);
      this.marker.setLatLng([lat, lng]);
    }
    this.updatePosition(lat, lng, true);
  }

  applyLocation(): void {
    const result: LocationPickerResult = {
      locationUrl: this.googleMapsUrl,
      latitude: this.currentLat,
      longitude: this.currentLng,
      address: this.currentAddress,
      areaName: this.currentArea,
      pincode: this.currentPincode,
      city: this.currentCity,
      state: this.currentState,
      district: this.currentDistrict
    };
    this.dialogRef.close(result);
  }

  close(): void {
    this.dialogRef.close();
  }
}
