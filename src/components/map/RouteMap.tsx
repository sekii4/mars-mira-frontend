import { useEffect, useImperativeHandle, useRef, useState, useCallback, type Ref } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Checkpoint, RoutePoint, Stage } from '@/api/route';
import type { GroupMemberLocation } from '@/api/location';
import type { CheckpointVisit } from '@/api/checkpoint';
import type { LatLng } from '@/hooks/useGeolocation';
import { Button } from '@/components/ui/button';
import { Layers, RotateCcw } from 'lucide-react';
import { LAYER_LABEL, NEXT_LAYER, TILE_LAYERS, type MapLayer } from './mapLayers';

/** Metode koje roditelj može pozvati (npr. dugmad u prikazu preko cijelog ekrana). */
export interface RouteMapHandle {
  /** Centrira mapu na vlastitu lokaciju; vraća false ako lokacija još nije poznata. */
  locate: () => boolean;
  fitRoute: () => void;
  focus: (lat: number, long: number, zoom?: number) => void;
}

interface RouteMapProps {
  stages?: Stage[];
  checkpoints: Checkpoint[];
  points: RoutePoint[];
  selectedStageDay: number | null; // null = all
  selectedCheckpointId: number | null;
  onSelectCheckpoint?: (checkpoint: Checkpoint) => void;
  className?: string;
  // Live praćenje tokom marša
  ownLocation?: LatLng | null;
  groupLocations?: GroupMemberLocation[];
  visits?: CheckpointVisit[];
  /** 'fullscreen': bez okvira, legende i vlastitih kontrola (koristi ih roditelj preko ref-a). */
  variant?: 'card' | 'fullscreen';
  /** Ako je zadan, sloj karte kontroliše roditelj. */
  layer?: MapLayer;
  /** Mapa prati vlastitu lokaciju dok korisnik ne pomjeri mapu rukom. */
  followOwnLocation?: boolean;
  onUserPan?: () => void;
  ref?: Ref<RouteMapHandle>;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string);

const STAGE_COLORS: Record<number, string> = {
  1: '#10B981', // Emerald 500 (Dan 1)
  2: '#0D9488', // Teal 600 (Dan 2)
  3: '#047857', // Emerald 700 (Dan 3)
};

export const RouteMap = ({
  stages = [],
  checkpoints,
  points,
  selectedStageDay,
  selectedCheckpointId,
  onSelectCheckpoint,
  className = 'h-full w-full',
  ownLocation = null,
  groupLocations = [],
  visits = [],
  variant = 'card',
  layer,
  followOwnLocation = false,
  onUserPan,
  ref,
}: RouteMapProps) => {
  const isFullscreen = variant === 'fullscreen';
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const polylinesLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markersMapRef = useRef<Map<number, L.Marker>>(new Map());
  const liveLayerRef = useRef<L.LayerGroup | null>(null);
  const baseTileLayerRef = useRef<L.TileLayer | null>(null);

  const [internalLayer, setInternalLayer] = useState<MapLayer>('osm');
  const mapType = layer ?? internalLayer;
  const hasInitialFitRef = useRef(false);
  const hasZoomedToOwnRef = useRef(false);
  const onUserPanRef = useRef(onUserPan);
  const isFullscreenRef = useRef(isFullscreen);
  useEffect(() => {
    onUserPanRef.current = onUserPan;
  });

  // Helper to create branded DivIcon for each checkpoint type
  const createMarkerIcon = (cp: Checkpoint, isSelected: boolean, isVisited = false) => {
    let bgClass = 'bg-emerald-600 text-white border-white';
    let label = '📍';

    if (cp.type === 'start') {
      bgClass = 'bg-emerald-500 text-white border-white ring-4 ring-emerald-200';
      label = '🏁';
    } else if (cp.type === 'camp') {
      bgClass = 'bg-indigo-600 text-white border-white ring-4 ring-indigo-200';
      label = '⛺';
    } else if (cp.type === 'aid') {
      bgClass = 'bg-rose-500 text-white border-white ring-4 ring-rose-200';
      label = '✚';
    } else if (cp.type === 'water') {
      bgClass = 'bg-sky-500 text-white border-white ring-4 ring-sky-200';
      label = '💧';
    } else if (cp.type === 'finish') {
      bgClass = 'bg-emerald-800 text-amber-300 border-amber-300 ring-4 ring-amber-200/80';
      label = '⭐';
    }

    const scaleClass = isSelected ? 'scale-125 z-50 shadow-xl' : 'hover:scale-110 shadow-md';

    return L.divIcon({
      className: 'custom-leaflet-marker',
      html: `
        <div class="relative flex items-center justify-center cursor-pointer transition-transform duration-200 ${scaleClass}">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${bgClass}">
            <span>${label}</span>
          </div>
          ${
            isVisited
              ? '<span class="absolute -top-1.5 -left-1.5 w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[9px] font-black border border-white shadow-sm ring-1 ring-emerald-300">✓</span>'
              : ''
          }
          ${
            isSelected
              ? '<span class="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full animate-ping"></span>'
              : ''
          }
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -18],
    });
  };

  // 1. Initialize Map and ResizeObserver
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Centered around Eastern Bosnia route corridor (between Nezuk and Srebrenica)
    const map = L.map(mapContainerRef.current, {
      center: [44.318, 19.135],
      zoom: 11,
      zoomControl: false,
      scrollWheelZoom: true,
      preferCanvas: true,
    });

    // Na cijelom ekranu (mobitel) zumira se prstima, dugmad za zoom samo smetaju.
    if (!isFullscreenRef.current) {
      L.control.zoom({ position: 'bottomright' }).addTo(map);
    }

    // Korisnik je sam pomjerio mapu: prestani pratiti lokaciju.
    map.on('dragstart', () => onUserPanRef.current?.());

    polylinesLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    liveLayerRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    // Nova instanca mape (i u StrictMode-u, gdje se mapa pravi dvaput) mora ponovo dobiti početni prikaz.
    hasInitialFitRef.current = false;
    hasZoomedToOwnRef.current = false;

    // Invalidate size on container resize to guarantee zero gray blocks
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ debounceMoveend: true });
    });
    resizeObserver.observe(mapContainerRef.current);

    // Initial size invalidations to ensure proper tiling as flex/grid finishes reflow
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // 2. Sloj karte: pločica se pravi iznova jer slojevi imaju različite atribucije i poddomene.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    baseTileLayerRef.current?.remove();
    const { url, options } = TILE_LAYERS[mapType];
    const tileLayer = L.tileLayer(url, options).addTo(map);
    tileLayer.bringToBack();
    baseTileLayerRef.current = tileLayer;
  }, [mapType]);

  // 3. Render Route Polylines and Checkpoint Markers
  // (Notice: does NOT call fitBounds on every re-render, preserving user manual zoom!)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !polylinesLayerRef.current || !markersLayerRef.current) return;

    polylinesLayerRef.current.clearLayers();
    markersLayerRef.current.clearLayers();
    markersMapRef.current.clear();

    const bounds = L.latLngBounds([]);

    // Draw route polylines grouped by stage
    const pointsByStage: Record<number, L.LatLngExpression[]> = { 1: [], 2: [], 3: [] };

    points.forEach((pt) => {
      const stage = pt.stage_day || 1;
      if (!pointsByStage[stage]) pointsByStage[stage] = [];
      const latLng: [number, number] = [pt.lat, pt.long];
      pointsByStage[stage].push(latLng);

      if (!selectedStageDay || selectedStageDay === stage) {
        bounds.extend(latLng);
      }
    });

    [1, 2, 3].forEach((stage) => {
      const stagePts = pointsByStage[stage];
      if (!stagePts || stagePts.length === 0) return;

      const isCurrent = !selectedStageDay || selectedStageDay === stage;
      const color = STAGE_COLORS[stage] || '#10B981';

      const polyline = L.polyline(stagePts, {
        color: isCurrent ? color : '#94A3B8',
        weight: isCurrent ? 5 : 2.5,
        opacity: isCurrent ? 0.9 : 0.4,
        dashArray: isCurrent ? undefined : '4, 8',
        lineCap: 'round',
        lineJoin: 'round',
      });

      polyline.addTo(polylinesLayerRef.current!);
    });

    // Draw checkpoint markers
    checkpoints.forEach((cp) => {
      const isVisibleStage = !selectedStageDay || selectedStageDay === cp.stage_day;
      if (!isVisibleStage) return;

      const visit = visits.find((v) => v.checkpoint_id === cp.cid);
      const isVisited = Boolean(visit);
      const isSelected = selectedCheckpointId === cp.cid;

      const marker = L.marker([cp.lat, cp.long], {
        icon: createMarkerIcon(cp, isSelected, isVisited),
        zIndexOffset: isSelected ? 1000 : 0,
      });

      const typeBadge =
        cp.type === 'start'
          ? '<span style="background:#ECFDF5;color:#065F46;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">START</span>'
          : cp.type === 'camp'
          ? '<span style="background:#EEF2FF;color:#3730A3;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">KAMP / PRENOĆIŠTE</span>'
          : cp.type === 'aid'
          ? '<span style="background:#FFF1F2;color:#9F1239;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">PRVA POMOĆ</span>'
          : cp.type === 'water'
          ? '<span style="background:#F0F9FF;color:#0369A1;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">OKREPA & VODA</span>'
          : '<span style="background:#FEF3C7;color:#92400E;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">CILJ</span>';

      const visitBadge = isVisited && visit
        ? `<div style="margin-top: 8px; padding: 4px 8px; background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 8px; color: #065F46; font-size: 11px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;"><span>✓</span> Prošao: ${new Date(visit.reached_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>`
        : `<div style="margin-top: 8px; padding: 4px 8px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; color: #64748B; font-size: 11px; font-weight: 600; display: inline-block;">Status: Predstoji</div>`;

      const popupContent = `
        <div style="font-family: inherit; min-width: 210px; padding: 4px;">
          <div style="margin-bottom: 6px; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            ${typeBadge}
            <span style="font-size: 11px; font-weight: 600; color: #64748B;">Etapa ${cp.stage_day}. dan</span>
          </div>
          <h4 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 800; color: #0F172A;">${cp.name}</h4>
          <p style="margin: 0 0 4px 0; font-size: 12px; color: #475569; line-height: 1.4;">${cp.description}</p>
          ${visitBadge}
        </div>
      `;

      marker.bindPopup(popupContent);

      marker.on('click', () => {
        onSelectCheckpoint?.(cp);
      });

      marker.addTo(markersLayerRef.current!);
      markersMapRef.current.set(cp.cid, marker);
      bounds.extend([cp.lat, cp.long]);
    });

    // Fit bounds ONLY ON INITIAL LOAD of points.
    // Na cijelom ekranu bez animacije: kad animacija završi, Leaflet vrati njen zum
    // i poništi zum na vlastitu lokaciju koji dođe u međuvremenu.
    if (!hasInitialFitRef.current && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14, animate: !isFullscreenRef.current });
      hasInitialFitRef.current = true;
    }
  }, [points, checkpoints, selectedStageDay, selectedCheckpointId, visits, onSelectCheckpoint]);

  // 4. Viewport adjustment when user explicitly switches Stage Filter
  useEffect(() => {
    const map = mapInstanceRef.current;
    // Na cijelom ekranu nema filtera etapa; ovo bi samo poništilo zum na vlastitu lokaciju.
    if (!map || !hasInitialFitRef.current || isFullscreenRef.current) return;

    const bounds = L.latLngBounds([]);
    points.forEach((pt) => {
      if (!selectedStageDay || selectedStageDay === pt.stage_day) {
        bounds.extend([pt.lat, pt.long]);
      }
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [selectedStageDay, points]);

  // 5. Smooth flyTo focus when a checkpoint is selected (without snapping to full bounds)
  useEffect(() => {
    if (!selectedCheckpointId || !mapInstanceRef.current) return;
    const marker = markersMapRef.current.get(selectedCheckpointId);
    if (marker) {
      const latLng = marker.getLatLng();
      mapInstanceRef.current.flyTo(latLng, 14, { duration: 1.0 });
      marker.openPopup();
    }
  }, [selectedCheckpointId]);

  // 6. Live markers: own location + group locations
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !liveLayerRef.current) return;

    liveLayerRef.current.clearLayers();

    if (ownLocation) {
      const ownIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div class="relative flex items-center justify-center">
            <span class="absolute w-5 h-5 bg-sky-400/50 rounded-full animate-ping"></span>
            <div class="relative w-4 h-4 rounded-full bg-sky-600 border-2 border-white shadow-md"></div>
          </div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      L.marker([ownLocation.latitude, ownLocation.longitude], {
        icon: ownIcon,
        zIndexOffset: 2000,
      })
        .bindPopup('<div style="font-size:12px;font-weight:700;">Vaša lokacija</div>')
        .addTo(liveLayerRef.current);
    }

    groupLocations.forEach((member) => {
      const initials = `${member.first_name?.[0] ?? ''}${member.last_name?.[0] ?? ''}`.toUpperCase();
      const firstName = escapeHtml(member.first_name ?? '');
      const memberIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div class="relative flex flex-col items-center" style="transform: translateY(-14px);">
            <span class="mb-1 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 shadow-sm whitespace-nowrap">${firstName}</span>
            <div class="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white bg-emerald-900/90 border-2 border-emerald-300 shadow-md">
              ${escapeHtml(initials)}
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const recordedAt = new Date(member.recorded_at).toLocaleTimeString('bs-BA', {
        hour: '2-digit',
        minute: '2-digit',
      });

      L.marker([member.latitude, member.longitude], {
        icon: memberIcon,
        zIndexOffset: 1500,
      })
        .bindPopup(
          `<div style="font-size:12px;"><strong>${escapeHtml(`${member.first_name} ${member.last_name}`)}</strong><br/>Ažurirano: ${recordedAt}</div>`
        )
        .addTo(liveLayerRef.current!);
    });
  }, [ownLocation, groupLocations]);

  // 7. Praćenje vlastite lokacije (prikaz preko cijelog ekrana)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !followOwnLocation || !ownLocation) return;
    const latLng: [number, number] = [ownLocation.latitude, ownLocation.longitude];
    if (!hasZoomedToOwnRef.current) {
      // Bez animacije: Leaflet ignoriše novi zum dok traje neka druga animacija (npr. fitBounds).
      map.setView(latLng, Math.max(map.getZoom(), 15), { animate: false });
      hasZoomedToOwnRef.current = true;
    } else {
      map.panTo(latLng, { animate: true });
    }
  }, [followOwnLocation, ownLocation]);

  const handleResetView = useCallback(() => {
    if (!mapInstanceRef.current) return;
    const bounds = L.latLngBounds([]);
    points.forEach((pt) => {
      if (!selectedStageDay || selectedStageDay === pt.stage_day) {
        bounds.extend([pt.lat, pt.long]);
      }
    });
    if (bounds.isValid()) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [points, selectedStageDay]);

  useImperativeHandle(ref, () => ({
    locate: () => {
      const map = mapInstanceRef.current;
      if (!map || !ownLocation) return false;
      map.flyTo([ownLocation.latitude, ownLocation.longitude], Math.max(map.getZoom(), 16), { duration: 0.6 });
      return true;
    },
    fitRoute: () => handleResetView(),
    focus: (lat, long, zoom = 16) => {
      mapInstanceRef.current?.flyTo([lat, long], zoom, { duration: 0.6 });
    },
  }));

  return (
    <div
      className={`map-dark-ui isolate relative ${className} overflow-hidden bg-neutral-950 ${
        isFullscreen ? 'route-map-fullscreen' : 'rounded-3xl border border-neutral-800 shadow-md'
      }`}
    >
      {/* Map DOM Container */}
      <div ref={mapContainerRef} className="h-full w-full z-0" />

      {!isFullscreen && (<>
      {/* Floating Map Controls */}
      <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setInternalLayer((prev) => NEXT_LAYER[prev])}
          className="rounded-full border-white/15 bg-neutral-900/80 backdrop-blur-md shadow-lg hover:bg-neutral-800/90 text-white hover:text-white text-xs font-semibold gap-1.5 h-9 px-3 cursor-pointer"
          title="Promijeni sloj karte"
        >
          <Layers className="h-3.5 w-3.5 text-emerald-400" />
          <span>{LAYER_LABEL[NEXT_LAYER[mapType]]}</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleResetView}
          className="rounded-full border-white/15 bg-neutral-900/80 backdrop-blur-md shadow-lg hover:bg-neutral-800/90 text-white hover:text-white text-xs font-semibold gap-1.5 h-9 px-3 cursor-pointer"
          title="Centriraj rutu"
        >
          <RotateCcw className="h-3.5 w-3.5 text-emerald-400" />
          <span>Centriraj</span>
        </Button>
      </div>

      {/* Map Legend */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-neutral-900/80 backdrop-blur-md rounded-2xl border border-white/10 p-3 shadow-xl hidden sm:flex flex-col gap-2 text-xs text-white">
        <div className="font-bold text-white/90 text-[11px] uppercase tracking-wider">Legenda rute</div>
        <div className="flex items-center gap-3">
          {stages.length > 0 ? (
            stages.map((st) => (
              <div key={st.rid} className="flex items-center gap-1.5">
                <span
                  className="w-3 h-1.5 rounded-full"
                  style={{ backgroundColor: STAGE_COLORS[st.stage_day] || '#10B981' }}
                />
                <span className="text-white/75 font-medium">
                  {st.stage_day}. dan (~{Math.round(st.distance)} km)
                </span>
              </div>
            ))
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full bg-emerald-500" />
                <span className="text-white/75">1. dan (~35 km)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full bg-teal-600" />
                <span className="text-white/75">2. dan (~35 km)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full bg-emerald-800" />
                <span className="text-white/75">3. dan (~30 km)</span>
              </div>
            </>
          )}
        </div>
      </div>
      </>)}
    </div>
  );
};