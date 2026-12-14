import { useEffect, useRef, useState } from 'react';
import type { GeoFix } from '@/hooks/useGeolocation';

// Pređena distanca iz GPS očitanja tokom marša.
// Čuva se u localStorage po vremenu starta, da se ne izgubi pri osvježavanju stranice.

const MAX_ACCURACY_M = 50; // lošija očitanja (npr. u šumi bez signala) se preskaču
const MIN_STEP_M = 5; // šum GPS-a dok osoba stoji ne smije rasti distancu
const MAX_SPEED_MS = 12; // skok veći od ~43 km/h je greška u očitanju, ne hodanje

const haversineM = (a: GeoFix, b: GeoFix) => {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

const storageKey = (startAt: string) => `marsmira:track-distance:${startAt}`;

const readStored = (startAt: string | null) => {
  if (!startAt) return 0;
  const value = Number(localStorage.getItem(storageKey(startAt)));
  return Number.isFinite(value) ? value : 0;
};

/** Vraća pređenu distancu u metrima. */
export const useTrackDistance = (fix: GeoFix | null, startAt: string | null): number => {
  const [state, setState] = useState(() => ({ startAt, meters: readStored(startAt) }));
  const lastFixRef = useRef<GeoFix | null>(null);

  // Novi start (ili prvo učitavanje statusa) - preuzmi spremljenu vrijednost za taj start.
  if (state.startAt !== startAt) {
    setState({ startAt, meters: readStored(startAt) });
  }

  useEffect(() => {
    if (!fix || !startAt || fix.accuracy > MAX_ACCURACY_M) return;
    const last = lastFixRef.current;
    if (!last) {
      lastFixRef.current = fix;
      return;
    }
    const step = haversineM(last, fix);
    const seconds = Math.max(1, (fix.timestamp - last.timestamp) / 1000);
    if (step < MIN_STEP_M) return;
    lastFixRef.current = fix;
    if (step / seconds > MAX_SPEED_MS) return;

    setState((prev) => {
      const meters = prev.meters + step;
      localStorage.setItem(storageKey(startAt), String(Math.round(meters)));
      return { startAt, meters };
    });
  }, [fix, startAt]);

  return state.meters;
};
