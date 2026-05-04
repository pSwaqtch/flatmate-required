"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Loader2, ExternalLink, CheckCircle2, LocateFixed } from "lucide-react";
import { Input } from "@/components/ui/input";
import { loadGoogleMaps } from "@/lib/google-maps";

const DEFAULT_CENTER = { lat: 23.1219, lng: 72.6573 };
type MapsWindow = Window & typeof globalThis & { google: typeof google };

interface LocationPickerProps {
  value: string;
  onChange: (url: string) => void;
  hasError?: boolean;
}

function mapsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

function parseCoords(url: string): { lat: number; lng: number } | null {
  try {
    const u = new URL(url);
    const q = u.searchParams.get("q");
    if (q) {
      const [lat, lng] = q.split(",").map(Number);
      if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
    }
  } catch {
    // ignore invalid URLs
  }
  return null;
}

export function LocationPicker({ value, onChange, hasError = false }: LocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerInstanceRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let mounted = true;

    loadGoogleMaps()
      .then(() => {
        if (!mounted || !mapRef.current) return;
        const g = window as MapsWindow;

        const coords = parseCoords(valueRef.current) || DEFAULT_CENTER;
        const map = new g.google.maps.Map(mapRef.current, {
          center: coords,
          zoom: valueRef.current ? 17 : 15,
          mapId: "DEMO_MAP_ID",
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
        });

        const marker = new g.google.maps.marker.AdvancedMarkerElement({ map });
        mapInstanceRef.current = map;
        markerInstanceRef.current = marker;

        if (coords) {
          marker.position = coords;
          map.setCenter(coords);
        }

        map.addListener("click", (e: google.maps.MapMouseEvent) => {
          if (!e.latLng) return;
          const pos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
          marker.position = pos;
          map.setCenter(pos);
          map.setZoom(17);
          onChangeRef.current(mapsUrl(pos.lat, pos.lng));
        });

        setReady(true);
      })
      .catch(console.error);

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const coords = parseCoords(valueRef.current);
    if (!coords || !mapInstanceRef.current || !markerInstanceRef.current) return;
    markerInstanceRef.current.position = coords;
    mapInstanceRef.current.setCenter(coords);
  }, []);

  const locateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const pos = { lat: coords.latitude, lng: coords.longitude };
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setCenter(pos);
          mapInstanceRef.current.setZoom(17);
        }
        if (markerInstanceRef.current) markerInstanceRef.current.position = pos;
        onChangeRef.current(mapsUrl(pos.lat, pos.lng));
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <MapPin
            className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
              hasError ? "text-red-400" : "text-slate-400"
            }`}
          />
          <Input
            value={value}
            onChange={(e) => onChangeRef.current(e.target.value)}
            placeholder="Paste Google Maps link or click the map"
            aria-invalid={hasError}
            className={`h-11 rounded-2xl bg-white pl-10 text-sm ${
              hasError ? "border-red-200 ring-1 ring-red-100" : "border-slate-200"
            }`}
          />
        </div>
        <button
          type="button"
          onClick={locateMe}
          className={`inline-flex h-11 items-center justify-center rounded-2xl border bg-white px-4 text-sm font-medium transition-colors hover:bg-slate-50 ${
            hasError ? "border-red-200 text-red-700" : "border-slate-200 text-slate-700"
          }`}
        >
          {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          <span className="ml-2 hidden sm:inline">Use current location</span>
        </button>
      </div>

      <div
        className={`relative overflow-hidden rounded-2xl bg-slate-100 ${
          hasError ? "border border-red-200 ring-1 ring-red-100" : "border border-slate-200"
        }`}
        style={{ height: 320 }}
      >
        <div ref={mapRef} className="h-full w-full" />
        {!ready && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/70 backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-slate-700" />
            <p className="text-xs font-medium text-slate-500">Loading map…</p>
          </div>
        )}
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <MapPin className="h-3.5 w-3.5" />
        Click the map to set a pin or paste a Google Maps link.
      </p>

      {value && (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-slate-950" />
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700 hover:underline"
          >
            {value}
          </a>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        </div>
      )}
    </div>
  );
}
