import type L from 'leaflet';

// Samo OpenStreetMap pločice: standardna mapa i OpenTopoMap (teren, napravljen od OSM podataka).
export type MapLayer = 'osm' | 'topo';

export const TILE_LAYERS: Record<MapLayer, { url: string; options: L.TileLayerOptions }> = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      maxNativeZoom: 19,
      subdomains: ['a', 'b', 'c'],
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  topo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      maxNativeZoom: 17, // iznad 17 OpenTopoMap nema pločice (sive površine)
      subdomains: ['a', 'b', 'c'],
      attribution: '&copy; OpenStreetMap contributors, &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    },
  },
};

export const NEXT_LAYER: Record<MapLayer, MapLayer> = { osm: 'topo', topo: 'osm' };
export const LAYER_LABEL: Record<MapLayer, string> = { osm: 'Standardna', topo: 'Teren (Topo)' };
