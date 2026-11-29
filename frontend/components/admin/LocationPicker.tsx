'use client';

import {useEffect, useRef} from 'react';
import type {CircleMarker, Map as LeafletMap} from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Bagtas, Tanza: where most rescues happen, so the map opens there when no spot is set.
export const DEFAULT_CENTER: [number, number] = [14.3944, 120.8531];

/** OpenStreetMap tiles: free, no API key, attribution required */
export const addTiles = (L: typeof import('leaflet'), m: LeafletMap) =>
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&copy; OpenStreetMap contributors'}).addTo(m);

type Props = {
  lat: number | null;
  lng: number | null;
  onPick: (lat: number, lng: number) => void;
};

export function LocationPicker({lat, lng, onPick}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const pin = useRef<CircleMarker | null>(null);
  const pickRef = useRef(onPick);
  useEffect(() => {
    pickRef.current = onPick;
  }, [onPick]);

  // Leaflet touches `window`, so load it only in the browser.
  useEffect(() => {
    let cancelled = false;
    import('leaflet').then(L => {
      if (cancelled || !el.current || map.current) return;
      const m = L.map(el.current).setView(lat !== null && lng !== null ? [lat, lng] : DEFAULT_CENTER, 15);
      addTiles(L, m);
      // circleMarker needs no icon images, which Leaflet's default marker loses under bundlers.
      pin.current = L.circleMarker(DEFAULT_CENTER, {radius: 9, color: '#c2410c', fillColor: '#f97316', fillOpacity: 0.9, weight: 3});
      if (lat !== null && lng !== null) pin.current.setLatLng([lat, lng]).addTo(m);
      m.on('click', e => pickRef.current(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)));
      map.current = m;
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- create the map once; the effect below syncs the pin
  }, []);

  // Keep the pin in step with the fields (typed in, or filled by "Use my current location").
  useEffect(() => {
    const m = map.current;
    const p = pin.current;
    if (!m || !p) return;
    if (lat === null || lng === null) {
      p.remove();
      return;
    }
    p.setLatLng([lat, lng]).addTo(m);
    if (!m.getBounds().contains([lat, lng])) m.panTo([lat, lng]);
  }, [lat, lng]);

  return <div ref={el} className="relative z-0 h-64 w-full overflow-hidden rounded-lg border border-ink/20" />;
}
