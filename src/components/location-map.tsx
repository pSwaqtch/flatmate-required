"use client";

import { useState, useEffect, useRef } from "react";
import { MapPin, Loader2, ExternalLink } from "lucide-react";

interface LocationMapProps {
  locationLink: string; // Google Maps URL like https://www.google.com/maps?q=lat,lng
  locationArea?: string;
  locationLandmark?: string;
}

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

export function LocationMap({ locationLink, locationArea, locationLandmark }: LocationMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);

  const coords = parseGoogleMapsUrl(locationLink);

  useEffect(() => {
    if (!coords || !mapContainerRef.current) return;
    if ((mapContainerRef.current as any)._leaflet_id) return;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    import("leaflet").then((leaflet) => {
      const L = leaflet.default;

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(mapContainerRef.current!, {
        zoomControl: true,
        scrollWheelZoom: false, // prevent accidental zoom on page scroll
        dragging: true,
      }).setView(coords!, 16);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      // Custom red pin with popup
      const marker = L.marker(coords!).addTo(map);
      if (locationArea) {
        marker.bindPopup(
          `<b>${locationArea}</b>${locationLandmark ? `<br/>${locationLandmark}` : ""}`,
          { closeButton: false }
        ).openPopup();
      }

      mapRef.current = map;
      setMapReady(true);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!coords) return null;

  return (
    <div className="space-y-3">
      {/* Map */}
      <div
        className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm"
        style={{ height: 280 }}
      >
        <div ref={mapContainerRef} style={{ height: "100%", width: "100%" }} />
        {!mapReady && (
          <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
          </div>
        )}
      </div>

      {/* Open in Google Maps link */}
      <a
        href={locationLink}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline"
      >
        <MapPin className="h-4 w-4" />
        Open in Google Maps
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
