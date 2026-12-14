// Pretraga mjesta po nazivu preko OpenStreetMap Nominatim servisa (besplatan, bez API ključa).
// Namjerno koristi običan fetch, a ne apiClient, da se JWT token ne šalje trećoj strani.
// Pravila servisa: najviše 1 zahtjev u sekundi i bez automatskog dovršavanja dok se kuca,
// zato se pretraga pokreće tek na Enter / klik na "Traži".
//
// Pretraga je ograničena na područje trase: Nominatim dobije pravougaonik oko trase,
// a rezultati se dodatno filtriraju po udaljenosti od same linije trase.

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

interface NominatimItem {
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
}

/** Koliko daleko od linije trase mjesto smije biti da se prikaže. */
// 4 km: centri naselja uz trasu (Kravica, Konjević Polje, Bratunac) su 3-3.5 km od linije trase,
// a gradovi koje trasa ne dodiruje (Zvornik, Srebrenica) su dalje od 5 km.
export const MAX_DISTANCE_FROM_ROUTE_KM = 4;

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

// Udaljenost tačke od segmenta trase. Na ovim razmacima (par km) ravna projekcija je dovoljno tačna.
const distanceToSegmentKm = (p: LatLong, a: LatLong, b: LatLong): number => {
  const cosLat = Math.cos(toRad(p.lat));
  const project = (q: LatLong) => ({
    x: toRad(q.long) * cosLat * EARTH_RADIUS_KM,
    y: toRad(q.lat) * EARTH_RADIUS_KM,
  });
  const P = project(p);
  const A = project(a);
  const B = project(b);
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((P.x - A.x) * dx + (P.y - A.y) * dy) / lenSq));
  return Math.hypot(P.x - (A.x + t * dx), P.y - (A.y + t * dy));
};

/** Najmanja udaljenost (km) od tačke do linije trase. Tačke trase moraju biti poredane. */
export const distanceToRouteKm = (p: LatLong, route: LatLong[]): number => {
  if (route.length === 0) return Infinity;
  if (route.length === 1) return distanceToSegmentKm(p, route[0], route[0]);
  let min = Infinity;
  for (let i = 1; i < route.length; i += 1) {
    min = Math.min(min, distanceToSegmentKm(p, route[i - 1], route[i]));
  }
  return min;
};

const routeViewbox = (route: LatLong[], paddingKm: number) => {
  const lats = route.map((p) => p.lat);
  const longs = route.map((p) => p.long);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const padLat = paddingKm / 111;
  const padLong = paddingKm / (111 * Math.cos(toRad((minLat + maxLat) / 2)));
  // Nominatim viewbox: lijevo,gore,desno,dolje (long,lat,long,lat)
  return [
    Math.min(...longs) - padLong,
    maxLat + padLat,
    Math.max(...longs) + padLong,
    minLat - padLat,
  ].map((n) => n.toFixed(5)).join(',');
};

// OSM u BiH često ima samo ćirilični naziv; prikazujemo latinicu da se ne dupliraju isti nazivi.
const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k',
  л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u',
  ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š',
};

const toLatin = (text: string) =>
  text.replace(/[\u0400-\u04FF]/g, (ch) => {
    const lower = ch.toLowerCase();
    const latin = CYRILLIC_TO_LATIN[lower];
    if (latin === undefined) return ch;
    if (ch === lower) return latin;
    return latin.charAt(0).toUpperCase() + latin.slice(1);
  });

/** Isto ime na manje od ovoliko km smatra se istim mjestom (npr. naselje i istoimena ulica). */
const DUPLICATE_RADIUS_KM = 1;

export const searchPlacesAlongRoute = async (query: string, route: LatLong[]): Promise<PlaceResult[]> => {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('q', query);
  // Više sirovih rezultata, jer dio otpada u filtriranju po udaljenosti od trase.
  url.searchParams.set('limit', '20');
  url.searchParams.set('countrycodes', 'ba');
  url.searchParams.set('accept-language', 'bs');
  if (route.length > 0) {
    url.searchParams.set('viewbox', routeViewbox(route, MAX_DISTANCE_FROM_ROUTE_KM));
    url.searchParams.set('bounded', '1');
  }

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error('Pretraga mjesta trenutno nije dostupna.');
  }

  const items = (await response.json()) as NominatimItem[];

  const candidates = items
    .map((item) => {
      const place = { lat: Number(item.lat), long: Number(item.lon) };
      return {
        name: toLatin(item.name || item.display_name.split(',')[0].trim()),
        displayName: toLatin(item.display_name),
        ...place,
        distanceKm: distanceToRouteKm(place, route),
      };
    })
    .filter((place) => route.length === 0 || place.distanceKm <= MAX_DISTANCE_FROM_ROUTE_KM)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  // Zadrži samo najbliži od istoimenih rezultata koji su blizu jedan drugom.
  const kept: PlaceResult[] = [];
  for (const place of candidates) {
    const isDuplicate = kept.some(
      (k) =>
        k.name.toLowerCase() === place.name.toLowerCase() &&
        distanceToRouteKm(place, [k]) < DUPLICATE_RADIUS_KM
    );
    if (!isDuplicate) kept.push(place);
  }
  return kept.slice(0, 8);
};
