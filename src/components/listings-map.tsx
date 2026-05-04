/// <reference types="@types/google.maps" />
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";

interface Pin {
  id: string;
  title: string;
  location_area: string;
  location_landmark?: string;
  rent_share_per_person?: number;
  total_rent?: number;
  gender_preference: string;
  latitude: number;
  longitude: number;
  photos: string[];
}

const GENDER_LABEL: Record<string, string> = {
  male: "👦 Boys",
  female: "👧 Girls",
  any: "Co-ed",
};

const AHMEDABAD_CENTER = { lat: 23.0225, lng: 72.5714 };

function rentLabel(pin: Pin) {
  const r = pin.rent_share_per_person || pin.total_rent;
  return r ? `₹${r.toLocaleString("en-IN")}/mo` : null;
}

export function ListingsMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const markers = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [pins, setPins] = useState<Pin[]>([]);
  const [selected, setSelected] = useState<Pin | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/listings/map-pins")
      .then((r) => r.json())
      .then((data: Pin[]) => setPins(data))
      .catch(() => setPins([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey || mapInstance.current) return;

    const scriptId = "gmap-listings";
    if (!document.getElementById(scriptId)) {
      const s = document.createElement("script");
      s.id = scriptId;
      s.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=marker&v=beta`;
      s.async = true;
      document.head.appendChild(s);
      s.onload = initMap;
    } else if ((window as any).google?.maps) {
      initMap();
    } else {
      document.getElementById(scriptId)!.addEventListener("load", initMap);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapInstance.current && pins.length > 0) addMarkers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins]);

  function initMap() {
    if (!mapRef.current) return;
    mapInstance.current = new google.maps.Map(mapRef.current, {
      center: AHMEDABAD_CENTER,
      zoom: 12,
      mapId: "DEMO_MAP_ID",
      disableDefaultUI: false,
      streetViewControl: false,
      mapTypeControl: false,
      fullscreenControl: false,
    });
    if (pins.length > 0) addMarkers();
  }

  function addMarkers() {
    markers.current.forEach((m) => (m.map = null));
    markers.current = [];

    const map = mapInstance.current!;
    const bounds = new google.maps.LatLngBounds();

    pins.forEach((pin) => {
      const pos = { lat: pin.latitude, lng: pin.longitude };

      const dot = document.createElement("div");
      dot.className = "map-pin-dot";
      dot.innerHTML = `
        <div style="
          background: hsl(var(--primary));
          color: white;
          border-radius: 999px;
          padding: 4px 8px;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
          box-shadow: 0 2px 6px rgba(0,0,0,0.25);
          border: 2px solid white;
          cursor: pointer;
        ">
          ${rentLabel(pin) ?? pin.location_area.split(",")[0]}
        </div>
      `;

      const marker = new google.maps.marker.AdvancedMarkerElement({
        map,
        position: pos,
        content: dot,
        title: pin.title,
      });

      marker.addListener("click", () => setSelected(pin));
      markers.current.push(marker);
      bounds.extend(pos);
    });

    if (pins.length > 1) map.fitBounds(bounds, 60);
    else if (pins.length === 1) map.setCenter(bounds.getCenter());
  }

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-border shadow-sm" style={{ height: 420 }}>
      <div ref={mapRef} className="w-full h-full" />

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/60 backdrop-blur-sm">
          <MapPin className="h-6 w-6 text-primary animate-pulse" />
        </div>
      )}

      {!loading && pins.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/60 gap-2">
          <MapPin className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No listings with location data yet</p>
        </div>
      )}

      {/* Info card on pin click */}
      {selected && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-72 bg-white rounded-xl shadow-xl border border-border p-3 z-10">
          <button
            onClick={() => setSelected(null)}
            className="absolute top-2 right-2 text-muted-foreground hover:text-foreground text-lg leading-none"
          >
            ×
          </button>
          <p className="font-semibold text-sm pr-5 leading-snug">{selected.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{selected.location_area}</p>
          <div className="flex items-center gap-2 mt-2">
            {rentLabel(selected) && (
              <span className="text-xs font-bold text-primary">{rentLabel(selected)}</span>
            )}
            <span className="text-xs text-muted-foreground">{GENDER_LABEL[selected.gender_preference]}</span>
          </div>
          <Link
            href={`/listings/${selected.id}`}
            className="mt-2 block w-full text-center text-xs font-semibold bg-primary text-white rounded-lg py-1.5 hover:bg-primary/90 transition-colors"
          >
            View listing
          </Link>
        </div>
      )}

      {/* Pin count badge */}
      {pins.length > 0 && (
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm border border-border rounded-full px-3 py-1 text-xs font-semibold text-foreground shadow-sm">
          {pins.length} listing{pins.length !== 1 ? "s" : ""} on map
        </div>
      )}
    </div>
  );
}
