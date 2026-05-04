"use client";

import { useState, useEffect, useRef } from "react";
import { MapPin, Loader2, ExternalLink, CheckCircle2, LocateFixed } from "lucide-react";
import { loadGoogleMaps } from "@/lib/google-maps";

const DEFAULT_CENTER = { lat: 23.1219, lng: 72.6573 };
type MapsWindow = Window & typeof globalThis & { google: typeof google };

interface AddressDetails {
  area?: string;
  landmark?: string;
}

interface LocationPickerProps {
  value: string;
  onChange: (url: string) => void;
  onAddressChange?: (details: AddressDetails) => void;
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
  } catch { /* ignore */ }
  return null;
}

export function LocationPicker({ value, onChange, onAddressChange }: LocationPickerProps) {
  const pickerRowRef = useRef<HTMLDivElement>(null);
  const mapRowRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerInstanceRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const onChangeRef = useRef(onChange);
  const onAddressChangeRef = useRef(onAddressChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    onAddressChangeRef.current = onAddressChange;
  }, [onAddressChange]);

  const initialCoords = (value && parseCoords(value)) || DEFAULT_CENTER;

  useEffect(() => {
    let mapEl: google.maps.Map | null = null;
    let markerEl: google.maps.marker.AdvancedMarkerElement | null = null;
    let autocompleteEl: google.maps.places.PlaceAutocompleteElement | null = null;

    loadGoogleMaps().then(() => {
      if (!pickerRowRef.current || !mapRowRef.current) return;
      const g = window as MapsWindow;

      // New PlaceAutocompleteElement (replaces deprecated Autocomplete)
      autocompleteEl = new g.google.maps.places.PlaceAutocompleteElement({} as any);
      (autocompleteEl as any).componentRestrictions = { country: "in" };
      autocompleteEl.style.cssText = "display:block;width:100%;";
      pickerRowRef.current.appendChild(autocompleteEl);

      // Map
      mapEl = new g.google.maps.Map(mapRowRef.current, {
        center: initialCoords,
        zoom: value ? 17 : 15,
        mapId: "DEMO_MAP_ID",
        streetViewControl: false,
        mapTypeControl: false,
      });

      mapInstanceRef.current = mapEl;

      // Marker
      markerEl = new g.google.maps.marker.AdvancedMarkerElement({ map: mapEl });
      markerInstanceRef.current = markerEl;
      if (value) {
        const coords = parseCoords(value);
        if (coords) {
          markerEl!.position = coords;
          mapEl!.setCenter(coords);
        }
      }

      // Autocomplete place selection
      autocompleteEl.addEventListener("gmp-select", async (e: google.maps.places.PlacePredictionSelectEvent) => {
        const place = e.placePrediction.toPlace();
        await place.fetchFields({
          fields: ["location", "viewport", "addressComponents", "displayName", "types"],
        });

        if (place.location && markerEl && mapEl) {
          const latLng = { lat: place.location.lat(), lng: place.location.lng() };
          markerEl.position = latLng;
          if (place.viewport) {
            mapEl.fitBounds(place.viewport);
          } else {
            mapEl.setCenter(latLng);
            mapEl.setZoom(17);
          }
          const { lat, lng } = latLng;
          onChangeRef.current(mapsUrl(lat, lng));

          if (onAddressChangeRef.current) {
            const comps = place.addressComponents;
            const get = (type: string) =>
              comps?.find((c) => c.types?.includes(type))?.longText ?? "";
            const area = get("sublocality_level_1") || get("sublocality") || get("neighborhood") || get("locality") || "";
            const isEstablishment = (place.types as string[] | undefined)?.some((t) =>
              ["establishment", "point_of_interest", "premise", "university", "school"].includes(t)
            ) ?? false;
            onAddressChangeRef.current({ area, landmark: isEstablishment ? (place.displayName ?? "") : "" });
          }
        }
      });

      // Map click to drop pin
      mapEl.addListener("click", (e: google.maps.MapMouseEvent) => {
        if (!e.latLng) return;
        markerEl!.position = e.latLng;
        onChangeRef.current(mapsUrl(e.latLng.lat(), e.latLng.lng()));
      });

      setReady(true);
    }).catch(console.error);

    // No manual cleanup — React unmounts the container divs, taking injected children with them
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        const pos = { lat, lng };
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setCenter(pos);
          mapInstanceRef.current.setZoom(17);
        }
        if (markerInstanceRef.current) markerInstanceRef.current.position = pos;
        onChangeRef.current(mapsUrl(lat, lng));
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 }
    );
  };

  return (
    <div className="space-y-3">
      {/* Search + locate row */}
      <div className="flex gap-2 items-center">
        <div ref={pickerRowRef} className="flex-1" />
        <button
          type="button"
          onClick={locateMe}
          title="Use my current location"
          className="h-10 px-3 rounded-xl border border-input bg-background hover:bg-accent transition-colors flex items-center justify-center shrink-0"
        >
          {locating
            ? <Loader2 className="h-4 w-4 animate-spin text-primary" />
            : <LocateFixed className="h-4 w-4 text-primary" />
          }
        </button>
      </div>

      {/* Map */}
      <div
        className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100"
        style={{ height: 320 }}
      >
        {/* Unmanaged div — Google Maps injects here, React never renders children into it */}
        <div ref={mapRowRef} style={{ width: "100%", height: "100%" }} />
        {!ready && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            <p className="text-xs text-slate-500 font-medium">Loading map…</p>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400 flex items-center gap-1.5">
        <MapPin className="h-3 w-3 shrink-0" />
        Search, use current location, or click the map to drop a pin.
      </p>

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
