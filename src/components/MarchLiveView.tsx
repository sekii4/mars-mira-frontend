import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getMyGroup } from '@/api/groups';
import { RouteMap } from '@/components/map/RouteMap';
import { LAYER_LABEL, NEXT_LAYER } from '@/components/map/mapLayers';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  Layers,
  List,
  Loader2,
  MapPinCheck,
  Square,
  Users,
  X,
} from 'lucide-react';
import type { Checkpoint, CheckpointVisit } from '@/types/checkpoint';
import type { GeoFix } from '@/types/geo';
import type { Group } from '@/types/group';
import type { GroupMemberLocation } from '@/types/location';
import type { MapLayer, RouteMapHandle } from '@/types/map';
import type { RoutePoint, Stage } from '@/types/route';

// Prikaz mape preko cijelog ekrana na mobitelu dok je marš u toku.

/** Ručni check-in je ponuđen tek kad je učesnik ovoliko blizu punkta. */
const CHECK_IN_RADIUS_M = 300;

interface MarchLiveViewProps {
  stages: Stage[];
  checkpoints: Checkpoint[];
  points: RoutePoint[];
  visits: CheckpointVisit[];
  ownFix: GeoFix | null;
  gpsError: string | null;
  groupLocations: GroupMemberLocation[];
  startAt: string | null;
  distanceMeters: number;
  notice: string | null;
  checkingInId: number | null;
  onCheckIn: (cid: number) => void;
  onFinish: () => Promise<void>;
  onExit: () => void;
}

const distanceM = (a: { lat: number; long: number }, b: { lat: number; long: number }) => {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.long - a.long);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

const formatElapsed = (ms: number) => {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const formatMeters = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

const minutesAgo = (iso: string, now: number) => {
  const min = Math.round((now - new Date(iso).getTime()) / 60000);
  return min <= 0 ? 'upravo' : `prije ${min} min`;
};

export const MarchLiveView = ({
  stages,
  checkpoints,
  points,
  visits,
  ownFix,
  gpsError,
  groupLocations,
  startAt,
  distanceMeters,
  notice,
  checkingInId,
  onCheckIn,
  onFinish,
  onExit,
}: MarchLiveViewProps) => {
  const mapRef = useRef<RouteMapHandle>(null);
  const [layer, setLayer] = useState<MapLayer>('osm');
  const [layerToast, setLayerToast] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(true);
  const [sheet, setSheet] = useState<'none' | 'members' | 'finish'>('none');
  const [isFinishing, setIsFinishing] = useState(false);
  const [group, setGroup] = useState<Group | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    getMyGroup()
      .then((res) => setGroup(res.group))
      .catch(() => setGroup(null));
  }, []);

  // Sat za "Vrijeme" i "prije X min"
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  // Dok je prikaz otvoren, stranica ispod se ne skrola.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (!layerToast) return;
    const id = setTimeout(() => setLayerToast(null), 1500);
    return () => clearTimeout(id);
  }, [layerToast]);

  const nearest = useMemo(() => {
    if (!ownFix) return null;
    const here = { lat: ownFix.latitude, long: ownFix.longitude };
    const visited = new Set(visits.map((v) => v.checkpoint_id));
    let best: { cp: Checkpoint; meters: number } | null = null;
    for (const cp of checkpoints) {
      if (visited.has(cp.cid)) continue;
      const meters = distanceM(here, cp);
      if (!best || meters < best.meters) best = { cp, meters };
    }
    return best;
  }, [ownFix, checkpoints, visits]);

  const canCheckIn = Boolean(nearest && nearest.meters <= CHECK_IN_RADIUS_M);
  const elapsedMs = startAt ? now - new Date(startAt).getTime() : 0;
  const speedKmh = ownFix?.speed != null && ownFix.speed >= 0 ? ownFix.speed * 3.6 : null;

  const cycleLayer = () => {
    const next = NEXT_LAYER[layer];
    setLayer(next);
    setLayerToast(LAYER_LABEL[next]);
  };

  const handleLocate = () => {
    setIsFollowing(true);
    mapRef.current?.locate();
  };

  const handleFinish = async () => {
    setIsFinishing(true);
    try {
      await onFinish();
    } finally {
      setIsFinishing(false);
    }
  };

  const groupPill = group
    ? `${group.name} · ${groupLocations.length} ${groupLocations.length === 1 ? 'član' : 'članova'} na maršu`
    : 'Putujete sami';

  return (
    <div className="fixed inset-0 z-1100 bg-neutral-950 text-white" role="dialog" aria-label="Marš u toku">
      <RouteMap
        ref={mapRef}
        variant="fullscreen"
        layer={layer}
        stages={stages}
        checkpoints={checkpoints}
        points={points}
        selectedStageDay={null}
        selectedCheckpointId={null}
        ownLocation={ownFix}
        groupLocations={groupLocations}
        visits={visits}
        followOwnLocation={isFollowing}
        onUserPan={() => setIsFollowing(false)}
        className="absolute inset-0 h-full w-full"
      />

      {/* Gornja traka */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-1000 flex items-start justify-between gap-3 px-4 pt-[max(env(safe-area-inset-top),1rem)]">
        <div className="w-11" />
        <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-full bg-neutral-900/80 px-4 py-2 text-sm font-semibold shadow-lg backdrop-blur-md">
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
          <span className="truncate">{groupPill}</span>
        </div>
        <button
          type="button"
          onClick={cycleLayer}
          aria-label={`Sloj karte: ${LAYER_LABEL[layer]}. Promijeni`}
          className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-neutral-900/80 shadow-lg backdrop-blur-md active:scale-95"
        >
          <Layers className="h-5 w-5" />
        </button>
      </div>

      {/* Obavještenja */}
      <div className="pointer-events-none absolute inset-x-0 top-20 z-1000 flex flex-col items-center gap-2 px-4">
        {layerToast && (
          <div className="rounded-full bg-neutral-900/85 px-4 py-1.5 text-xs font-semibold backdrop-blur-md">{layerToast}</div>
        )}
        {notice && (
          <div className="flex items-center gap-2 rounded-2xl bg-emerald-600/95 px-4 py-2 text-sm font-semibold shadow-lg">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {gpsError && (
          <div className="flex items-center gap-2 rounded-2xl bg-rose-600/95 px-4 py-2 text-sm font-semibold shadow-lg">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{gpsError}</span>
          </div>
        )}
      </div>

      {/* Desna dugmad */}
      <div className="absolute right-4 bottom-[calc(max(env(safe-area-inset-bottom),1rem)+15rem)] z-1000 flex flex-col gap-3">
        {group && (
          <button
            type="button"
            onClick={() => setSheet(sheet === 'members' ? 'none' : 'members')}
            aria-label="Članovi grupe"
            className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-neutral-900/80 shadow-lg backdrop-blur-md active:scale-95"
          >
            <Users className="h-5 w-5" />
            {groupLocations.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[11px] font-bold">
                {groupLocations.length}
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={handleLocate}
          aria-label="Centriraj na moju lokaciju"
          aria-pressed={isFollowing}
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-full border shadow-lg backdrop-blur-md active:scale-95',
            isFollowing ? 'border-emerald-400 bg-emerald-600/90' : 'border-white/15 bg-neutral-900/80'
          )}
        >
          <Crosshair className="h-5 w-5" />
        </button>
      </div>

      {/* Donji dio: kontrole + statistika */}
      <div className="absolute inset-x-0 bottom-0 z-1000 space-y-4 px-4 pb-[max(env(safe-area-inset-bottom),1rem)]">
        <div className="flex items-end justify-around">
          <ControlButton label="Detalji" onClick={onExit}>
            <List className="h-6 w-6" />
          </ControlButton>

          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              disabled={!canCheckIn || checkingInId !== null}
              onClick={() => nearest && onCheckIn(nearest.cp.cid)}
              aria-label={nearest ? `Zabilježi prolazak: ${nearest.cp.name}` : 'Zabilježi prolazak kroz punkt'}
              className="flex h-18 w-18 items-center justify-center rounded-full bg-orange-500 shadow-xl shadow-orange-500/30 transition active:scale-95 disabled:bg-neutral-700 disabled:shadow-none"
            >
              {checkingInId !== null ? <Loader2 className="h-7 w-7 animate-spin" /> : <MapPinCheck className="h-8 w-8" />}
            </button>
            <span className="max-w-44 truncate text-center text-xs font-semibold text-white/90">
              {nearest ? (canCheckIn ? nearest.cp.name : `${nearest.cp.name} · ${formatMeters(nearest.meters)}`) : 'Punkt'}
            </span>
          </div>

          <ControlButton label="Kraj" onClick={() => setSheet('finish')}>
            <Square className="h-5 w-5 fill-rose-500 text-rose-500" />
          </ControlButton>
        </div>

        <div className="grid grid-cols-4 rounded-2xl border border-white/10 bg-neutral-900/85 px-2 py-3 text-center shadow-xl backdrop-blur-md">
          <Stat value={formatElapsed(elapsedMs)} label="Vrijeme" />
          <Stat value={(distanceMeters / 1000).toFixed(2)} unit="km" label="Distanca" />
          <Stat value={ownFix?.altitude != null ? String(Math.round(ownFix.altitude)) : '—'} unit={ownFix?.altitude != null ? 'm' : undefined} label="Visina" />
          <Stat value={speedKmh != null ? speedKmh.toFixed(speedKmh < 10 ? 1 : 0) : '—'} unit={speedKmh != null ? 'km/h' : undefined} label="Brzina" />
        </div>
      </div>

      {/* Donji listovi */}
      {sheet !== 'none' && (
        <div className="absolute inset-0 z-1001 flex items-end bg-black/40" onClick={() => setSheet('none')}>
          <div
            className="w-full rounded-t-3xl bg-neutral-900 px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />

            {sheet === 'members' && (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-bold">{group?.name ?? 'Grupa'}</h2>
                  <button type="button" onClick={() => setSheet('none')} aria-label="Zatvori" className="rounded-full p-1.5 hover:bg-white/10">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {groupLocations.length === 0 ? (
                  <p className="pb-2 text-sm text-white/70">
                    Niko iz grupe trenutno ne dijeli lokaciju. Članovi se pojave na mapi kad pokrenu marš.
                  </p>
                ) : (
                  <ul className="max-h-72 space-y-1 overflow-y-auto">
                    {groupLocations.map((m) => (
                      <li key={m.uid}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsFollowing(false);
                            mapRef.current?.focus(m.latitude, m.longitude);
                            setSheet('none');
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-white/5"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-emerald-300 bg-emerald-900 text-xs font-bold">
                            {`${m.first_name?.[0] ?? ''}${m.last_name?.[0] ?? ''}`.toUpperCase()}
                          </span>
                          <span className="flex-1">
                            <span className="block text-sm font-semibold">{m.first_name} {m.last_name}</span>
                            <span className="block text-xs text-white/60">{minutesAgo(m.recorded_at, now)}</span>
                          </span>
                          {ownFix && (
                            <span className="text-xs font-semibold text-emerald-300">
                              {formatMeters(distanceM({ lat: ownFix.latitude, long: ownFix.longitude }, { lat: m.latitude, long: m.longitude }))}
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {sheet === 'finish' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold">Završiti marš?</h2>
                  <p className="mt-1 text-sm text-white/70">
                    Praćenje lokacije se zaustavlja i marš se bilježi kao završen. Ovo se ne može poništiti.
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSheet('none')}
                    className="h-12 flex-1 rounded-full border border-white/20 font-semibold"
                  >
                    Nastavi marš
                  </button>
                  <button
                    type="button"
                    disabled={isFinishing}
                    onClick={() => void handleFinish()}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-rose-600 font-bold disabled:opacity-60"
                  >
                    {isFinishing && <Loader2 className="h-4 w-4 animate-spin" />}
                    Završi marš
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const ControlButton = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <div className="flex w-20 flex-col items-center gap-1.5">
    <button
      type="button"
      onClick={onClick}
      className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-neutral-900/80 shadow-lg backdrop-blur-md active:scale-95"
    >
      {children}
    </button>
    <span className="text-xs font-semibold text-white/90">{label}</span>
  </div>
);

const Stat = ({ value, unit, label }: { value: string; unit?: string; label: string }) => (
  <div className="min-w-0">
    <div className="truncate text-lg font-bold leading-tight">
      {value}
      {unit && <span className="ml-0.5 text-xs font-medium text-white/70">{unit}</span>}
    </div>
    <div className="text-[11px] text-white/60">{label}</div>
  </div>
);
