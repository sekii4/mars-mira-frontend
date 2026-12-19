// Prikaz mape (slojevi, fokus, upravljanje mapom).

// Samo OpenStreetMap pločice: standardna mapa i OpenTopoMap (teren, napravljen od OSM podataka).
export type MapLayer = 'osm' | 'topo';

export interface MapPosition {
  lat: number;
  long: number;
}

export interface MapFocus extends MapPosition {
  zoom?: number;
}

/** Metode koje roditelj može pozvati (npr. dugmad u prikazu preko cijelog ekrana). */
export interface RouteMapHandle {
  /** Centrira mapu na vlastitu lokaciju; vraća false ako lokacija još nije poznata. */
  locate: () => boolean;
  fitRoute: () => void;
  focus: (lat: number, long: number, zoom?: number) => void;
}
