/// <reference types="@types/google.maps" />
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { loadGoogleMaps } from "@/lib/google-maps";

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
  male: "Boys",
  female: "Girls",
  any: "Co-ed",
};

const AHMEDABAD_CENTER = { lat: 23.0225, lng: 72.5714 };

function rentLabel(pin: Pin) {
  const r = Number(pin.rent_share_per_person || pin.total_rent);
  return r ? `₹${r.toLocaleString("en-IN")}/mo` : null;
}

export function ListingsMap({ focusListingId, embedded = false }: { focusListingId?: string; embedded?: boolean } = {}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const markers = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const pinsRef = useRef<Pin[]>([]);
  const [pins, setPins] = useState<Pin[]>([]);
  const [selected, setSelected] = useState<Pin | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    pinsRef.current = pins;
  }, [pins]);

  const addMarkers = () => {
    const g = window as Window & { google: typeof google };
    if (!g.google?.maps) return;
    markers.current.forEach((m) => (m.map = null));
    markers.current = [];

    const map = mapInstance.current;
    if (!map) return;

    const currentPins = pinsRef.current;
    const bounds = new g.google.maps.LatLngBounds();

    currentPins.forEach((pin) => {
      const pos = { lat: Number(pin.latitude), lng: Number(pin.longitude) };

      const pinEl = new g.google.maps.marker.PinElement({
        background: "#e53935",
        borderColor: "#b71c1c",
        glyphColor: "white",
        scale: 1.0,
      });

      const marker = new g.google.maps.marker.AdvancedMarkerElement({
        map,
        position: pos,
        content: pinEl,
        title: pin.title,
      });

      marker.addEventListener("gmp-click", () => setSelected(pin));
      markers.current.push(marker);
      bounds.extend(pos);
    });

    if (currentPins.length > 1) map.fitBounds(bounds, 60);
    else if (currentPins.length === 1) map.setCenter(bounds.getCenter());
  };

  const initMap = () => {
    if (!mapRef.current) return;
    const g = window as Window & { google: typeof google };
    mapInstance.current = new g.google.maps.Map(mapRef.current, {
      center: AHMEDABAD_CENTER,
      zoom: 12,
      mapId: "DEMO_MAP_ID",
      disableDefaultUI: false,
      streetViewControl: false,
      mapTypeControl: false,
      fullscreenControl: false,
    });
    if (pins.length > 0) addMarkers();
  };

  useEffect(() => {
    fetch("/api/listings/map-pins")
      .then((r) => r.json())
      .then((data: Pin[]) => setPins(data))
      .catch(() => setPins([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (mapInstance.current) return;
    loadGoogleMaps().then(initMap);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapInstance.current && pins.length > 0) addMarkers();
  }, [pins]);

  useEffect(() => {
    if (!focusListingId) return;
    const pin = pins.find((entry) => entry.id === focusListingId);
    if (!pin) return;
    const frame = requestAnimationFrame(() => {
      setSelected(pin);
      if (mapInstance.current) {
        mapInstance.current.setZoom(15);
        mapInstance.current.setCenter({ lat: Number(pin.latitude), lng: Number(pin.longitude) });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [focusListingId, pins]);

  return (
    <div
      className={
        embedded
          ? "relative h-full w-full overflow-hidden"
          : "relative w-full overflow-hidden rounded-2xl border border-border shadow-sm"
      }
      style={{ height: "100%", minHeight: embedded ? "100%" : 400 }}
    >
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
        <div className="absolute bottom-4 left-1/2 z-10 w-72 -translate-x-1/2 rounded-xl border border-border bg-white p-3 shadow-xl">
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
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Users className="h-3 w-3" />
              {GENDER_LABEL[selected.gender_preference]}
            </span>
          </div>
          <Link
            href={`/listings/${selected.id}`}
            className="mt-2 block w-full rounded-lg bg-primary py-1.5 text-center text-xs font-semibold text-white transition-colors hover:bg-primary/90"
          >
            View listing
          </Link>
        </div>
      )}

      {/* Pin count badge */}
      {pins.length > 0 && (
        <div className="absolute left-3 top-3 rounded-full border border-border bg-white/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur-sm">
          {pins.length} listing{pins.length !== 1 ? "s" : ""} on map
        </div>
      )}
    </div>
  );
}
