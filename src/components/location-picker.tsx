"use client";

import { useState, useEffect, useRef } from "react";
import { MapPin, Loader2, ExternalLink, CheckCircle2, LocateFixed } from "lucide-react";

const DEFAULT_CENTER = { lat: 23.1219, lng: 72.6573 };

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
  const pickerRowRef = useRef<HTMLDivElement>(null);  // search input injected here
  const mapRowRef = useRef<HTMLDivElement>(null);     // map injected here
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const onChangeRef = useRef(onChange);
  const onAddressChangeRef = useRef(onAddressChange);
  onChangeRef.current = onChange;
  onAddressChangeRef.current = onAddressChange;

  const initialCoords = (value && parseCoords(value)) || DEFAULT_CENTER;

  useEffect(() => {
    let loaderEl: any, pickerEl: any, mapEl: any, markerEl: any;

    import("@googlemaps/extended-component-library/api_loader.js")
      .then(() => import("@googlemaps/extended-component-library/place_picker.js"))
      .then(() => {
        if (!pickerRowRef.current || !mapRowRef.current) return;

        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

        // API loader (hidden, global)
        loaderEl = document.createElement("gmpx-api-loader");
        loaderEl.setAttribute("key", apiKey);
        loaderEl.setAttribute("solution-channel", "GMP_GE_mapsandplacesautocomplete_v2");
        document.head.appendChild(loaderEl);

        // Place picker
        pickerEl = document.createElement("gmpx-place-picker");
        pickerEl.setAttribute("placeholder", "Search for your flat's location…");
        pickerEl.setAttribute("country", "in");
        pickerEl.style.cssText = "display:block;width:100%;height:48px;";
        pickerRowRef.current.appendChild(pickerEl);

        // Map + marker
        mapEl = document.createElement("gmp-map");
        mapEl.setAttribute("center", `${initialCoords.lat},${initialCoords.lng}`);
        mapEl.setAttribute("zoom", value ? "17" : "15");
        mapEl.setAttribute("map-id", "DEMO_MAP_ID");
        mapEl.style.cssText = "width:100%;height:100%;display:block;";

        markerEl = document.createElement("gmp-advanced-marker");
        mapEl.appendChild(markerEl);
        mapRowRef.current.appendChild(mapEl);

        return Promise.all([
          customElements.whenDefined("gmp-map"),
          customElements.whenDefined("gmp-advanced-marker"),
          customElements.whenDefined("gmpx-place-picker"),
        ]);
      })
      .then(() => {
        if (!mapEl || !markerEl || !pickerEl) return;

        // Restore saved pin
        if (value) {
          const coords = parseCoords(value);
          if (coords) {
            markerEl.position = coords;
            mapEl.center = coords;
            mapEl.zoom = 17;
          }
        }

        pickerEl.addEventListener("gmpx-placechange", () => {
          const place = pickerEl.value;
          if (!place?.location) return;

          if (place.viewport) {
            mapEl.innerMap?.fitBounds(place.viewport);
          } else {
            mapEl.center = place.location;
            mapEl.zoom = 17;
          }

          markerEl.position = place.location;
          const lat = typeof place.location.lat === "function" ? place.location.lat() : place.location.lat;
          const lng = typeof place.location.lng === "function" ? place.location.lng() : place.location.lng;
          onChangeRef.current(mapsUrl(lat, lng));

          if (onAddressChangeRef.current) {
            const comps = place.addressComponents as any[] | undefined;
            const get = (type: string) =>
              comps?.find((c: any) => c.types?.includes(type))?.longText ?? "";
            const area = get("sublocality_level_1") || get("sublocality") || get("neighborhood") || get("locality") || "";
            const isEstablishment = (place.types as string[] | undefined)?.some((t) =>
              ["establishment", "point_of_interest", "premise", "university", "school"].includes(t)
            ) ?? false;
            onAddressChangeRef.current({ area, landmark: isEstablishment ? (place.displayName ?? "") : "" });
          }
        });

        mapEl.addEventListener("gmp-click", (e: any) => {
          if (!e.detail?.latLng) return;
          const { lat, lng } = e.detail.latLng;
          markerEl.position = { lat, lng };
          onChangeRef.current(mapsUrl(lat, lng));
        });

        setReady(true);
      })
      .catch(console.error);

    return () => {
      loaderEl?.remove();
      pickerEl?.remove();
      mapEl?.remove();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locateMe = () => {
    if (!navigator.geolocation || !mapRowRef.current) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        const mapEl = mapRowRef.current!.querySelector("gmp-map") as any;
        const markerEl = mapRowRef.current!.querySelector("gmp-advanced-marker") as any;
        if (mapEl && markerEl) {
          markerEl.position = { lat, lng };
          mapEl.center = { lat, lng };
          mapEl.zoom = 17;
          onChangeRef.current(mapsUrl(lat, lng));
        }
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 }
    );
  };

  return (
    <div className="space-y-3">
      {/* Search row */}
      <div className="flex gap-2 items-center">
        <div ref={pickerRowRef} className="flex-1" />
        <button
          type="button"
          onClick={locateMe}
          title="Use my current location"
          className="h-12 px-3 rounded-xl border border-input bg-background hover:bg-accent transition-colors flex items-center justify-center shrink-0"
        >
          {locating
            ? <Loader2 className="h-4 w-4 animate-spin text-primary" />
            : <LocateFixed className="h-4 w-4 text-primary" />
          }
        </button>
      </div>

      {/* Map row — fixed height so gmp-map has room */}
      <div
        ref={mapRowRef}
        className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100"
        style={{ height: 320 }}
      >
        {!ready && (
          <div className="h-full flex flex-col items-center justify-center gap-2">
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
