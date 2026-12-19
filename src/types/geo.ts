// GPS pozicija i pretraga mjesta.

export interface LatLng {
  latitude: number;
  longitude: number;
}

/** GPS očitanje s dodatnim podacima za prikaz tokom marša. null kad uređaj ne daje vrijednost. */
export interface GeoFix extends LatLng {
  altitude: number | null; // metri
  speed: number | null; // m/s
  accuracy: number; // metri
  timestamp: number;
}

export interface UseGeolocationResult {
  position: GeoFix | null;
  error: string | null;
  isSupported: boolean;
}

export interface PlaceResult {
  name: string;
  displayName: string;
  lat: number;
  long: number;
  /** Udaljenost od najbliže tačke trase, u kilometrima. */
  distanceKm: number;
}

export interface LatLong {
  lat: number;
  long: number;
}

export interface NominatimItem {
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
}
