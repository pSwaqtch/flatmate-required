"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { MapPin, Search, Loader2, ExternalLink, CheckCircle2 } from "lucide-react";

// Nirma University coordinates as default centre
const DEFAULT_CENTER: [number, number] = [23.1219, 72.6573];

interface LocationPickerProps {
  value: string; // current Google Maps URL
  onChange: (url: string) => void;
}

/** Parse lat/lng from a stored Google Maps URL (https://www.google.com/maps?q=lat,lng) */
function parseGoogleMapsUrl(url: string): [number, number] | null {
  try {
    const u = new URL(url);
    const q = u.searchParams.get("q");
    if (q) {
      const [lat, lng] = q.split(",").map(Number);
      if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
    }
  } catch {/* ignore */}
  return null;
}

export function LocationPicker({ value, onChange }: LocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);

  const [mapReady, setMapReady] = useState(false);
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Place / move pin at coords and fire onChange
  const placePinAt = useCallback((coords: [number, number]) => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;

    if (markerRef.current) {
      markerRef.current.setLatLng(coords);
    } else {
      markerRef.current = L.marker(coords, { draggable: true }).addTo(map);
      markerRef.current.on("dragend", (e: any) => {
        const { lat, lng } = e.target.getLatLng();
        const url = `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
        onChange(url);
      });
    }

    const url = `https://www.google.com/maps?q=${coords[0].toFixed(6)},${coords[1].toFixed(6)}`;
    onChange(url);
    map.setView(coords, 16);
  }, [onChange]);

  // Init Leaflet map (runs once in browser)
  useEffect(() => {
    if (mapRef.current || !mapContainerRef.current) return;

    // Dynamically load leaflet CSS + JS
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    import("leaflet").then((leaflet) => {
      const L = leaflet.default;
      leafletRef.current = L;

      // Fix default marker icons (webpack asset issue)
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      // Guard against double-init in React Strict Mode
      if ((mapContainerRef.current as any)._leaflet_id) return;

      // Initial centre: use existing URL or default to Nirma
      const initialCenter = (value && parseGoogleMapsUrl(value)) || DEFAULT_CENTER;
      const map = L.map(mapContainerRef.current!).setView(initialCenter, 15);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      // If we already have a saved location, place a pin
      if (value) {
        const coords = parseGoogleMapsUrl(value);
        if (coords) {
          markerRef.current = L.marker(coords, { draggable: true }).addTo(map);
          markerRef.current.on("dragend", (e: any) => {
            const { lat, lng } = e.target.getLatLng();
            onChange(`https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`);
          });
        }
      }

      // Click-to-drop-pin
      map.on("click", (e: any) => {
        placePinAt([e.latlng.lat, e.latlng.lng]);
      });

      mapRef.current = map;
      setMapReady(true);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nominatim autocomplete (restricted to India)
  const handleSearchChange = (q: string) => {
    setSearch(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!q.trim()) { setSuggestions([]); return; }

    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5&countrycodes=in`,
          { headers: { "Accept-Language": "en" } }
        );
        const data = await res.json();
        setSuggestions(data);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  };

  const selectSuggestion = (item: any) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    setSuggestions([]);
    setSearch(item.display_name.split(",").slice(0, 3).join(", "));
    placePinAt([lat, lng]);
  };

  return (
    <div className="space-y-3">
      {/* Search box */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search for your flat's location..."
          className="h-12 pl-10 pr-10 rounded-xl"
          autoComplete="off"
        />
        {searching && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-slate-400" />
        )}

        {/* Suggestions dropdown */}
        {suggestions.length > 0 && (
          <div className="absolute z-[9999] top-full mt-1 w-full bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
            {suggestions.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => selectSuggestion(s)}
                className="w-full text-left px-4 py-3 text-sm hover:bg-slate-50 border-b border-slate-50 last:border-none flex items-start gap-2 transition-colors"
              >
                <MapPin className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                <span className="line-clamp-2 text-slate-700">{s.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map */}
      <div
        className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm"
        style={{ height: 320 }}
      >
        <div ref={mapContainerRef} style={{ height: "100%", width: "100%" }} />
        {!mapReady && (
          <div className="absolute inset-0 bg-slate-100 flex flex-col items-center justify-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            <p className="text-xs text-slate-500 font-medium">Loading map…</p>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400 flex items-center gap-1.5">
        <MapPin className="h-3 w-3 shrink-0" />
        Search above, or click anywhere on the map to drop a pin. Drag the pin to fine-tune.
      </p>

      {/* Generated link preview */}
      {value && (
        <div className="p-3 bg-green-50 rounded-xl border border-green-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-green-700 font-medium truncate hover:underline flex-1"
          >
            {value}
          </a>
          <ExternalLink className="h-3.5 w-3.5 text-green-500 shrink-0" />
        </div>
      )}
    </div>
  );
}
