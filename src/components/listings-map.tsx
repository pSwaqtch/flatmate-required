/// <reference types="@types/google.maps" />
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MapPin, Users } from "lucide-react";
import { loadGoogleMaps } from "@/lib/google-maps";

interface Pin {
  id: string;
  title: string;
  location_area: string;
  location_landmark?: string;
  room_type?: string;
  size?: string;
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

const ROOM_LABEL: Record<string, string> = {
  private: "Private room",
  shared: "Shared room",
  entire_flat: "Entire flat",
};

const AHMEDABAD_CENTER = { lat: 23.0225, lng: 72.5714 };

function rentLabel(pin: Pin) {
  const r = Number(pin.rent_share_per_person || pin.total_rent);
  return r ? `₹${r.toLocaleString("en-IN")}/mo` : null;
}

export function ListingsMap({
  focusListingId,
  embedded = false,
  showNavigation = false,
}: { focusListingId?: string; embedded?: boolean; showNavigation?: boolean } = {}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const markers = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const pinsRef = useRef<Pin[]>([]);
  const [pins, setPins] = useState<Pin[]>([]);
  const [selected, setSelected] = useState<Pin | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const focusMapOnPin = useCallback((pos: google.maps.LatLngLiteral) => {
    const map = mapInstance.current;
    if (!map) return;
    map.setZoom(16);
    map.setCenter(pos);
    if (showNavigation && !embedded) {
      map.panBy(0, 120);
    }
  }, [embedded, showNavigation]);

  useEffect(() => {
    pinsRef.current = pins;
  }, [pins]);

  const visiblePins =
    embedded && focusListingId ? pins.filter((pin) => pin.id === focusListingId) : pins;

  const addMarkers = useCallback(() => {
    const g = window as Window & { google: typeof google };
    if (!g.google?.maps) return;
    markers.current.forEach((m) => (m.map = null));
    markers.current = [];

    const map = mapInstance.current;
    if (!map) return;

    const currentPins = embedded && focusListingId
      ? pinsRef.current.filter((pin) => pin.id === focusListingId)
      : pinsRef.current;
    const bounds = new g.google.maps.LatLngBounds();

    currentPins.forEach((pin, index) => {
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
        gmpClickable: true,
      });

      const showPinCard = () => {
        setSelected(pin);
        setSelectedIndex(index);
      };

      const zoomToPin = () => {
        showPinCard();
      };

      if (showNavigation) {
        marker.addEventListener("gmp-click", () => {
          zoomToPin();
          focusMapOnPin(pos);
        });
        marker.addEventListener("mouseenter", showPinCard);
        marker.addEventListener("focus", showPinCard);
      } else {
        marker.addEventListener("gmp-click", showPinCard);
      }
      markers.current.push(marker);
      bounds.extend(pos);
    });

    if (currentPins.length > 1) {
      map.fitBounds(bounds, 60);
    } else if (currentPins.length === 1) {
      map.setCenter(bounds.getCenter());
      map.setZoom(16);
    }
  }, [embedded, focusListingId, focusMapOnPin, showNavigation]);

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
    addMarkers();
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
    if (mapInstance.current && visiblePins.length > 0) addMarkers();
  }, [addMarkers, visiblePins.length]);

  useEffect(() => {
    if (!focusListingId) return;
    const pin = pins.find((entry) => entry.id === focusListingId);
    if (!pin) return;
    const frame = requestAnimationFrame(() => {
      if (mapInstance.current) {
        focusMapOnPin({ lat: Number(pin.latitude), lng: Number(pin.longitude) });
      }
    });
    return () => cancelAnimationFrame(frame);
    }, [focusListingId, focusMapOnPin, pins]);

  return (
    <div
      className={
        embedded
          ? "relative h-full w-full overflow-hidden"
          : "relative w-full overflow-hidden rounded-2xl border border-border shadow-sm"
      }
      style={{ height: "100%", minHeight: embedded ? "100%" : 520 }}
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
      {selected && embedded && focusListingId && (
        <div className="absolute bottom-4 left-1/2 z-10 w-[min(92vw,24rem)] -translate-x-1/2 rounded-[1.5rem] border border-slate-200 bg-white/95 p-4 shadow-2xl backdrop-blur-sm">
          <button
            onClick={() => setSelected(null)}
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950"
            aria-label="Close listing details"
          >
            ×
          </button>
          <p className="pr-10 text-base font-semibold leading-snug text-slate-950">{selected.title}</p>
          <p className="mt-1 text-sm text-slate-500">
            {selected.location_area}
            {selected.location_landmark ? <span className="text-slate-300"> • </span> : null}
            {selected.location_landmark}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {rentLabel(selected) && (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-900">
                {rentLabel(selected)}
              </span>
            )}
            {selected.size ? (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                {selected.size.toUpperCase()}
              </span>
            ) : null}
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
              {ROOM_LABEL[selected.room_type || ""] || selected.room_type || "Room"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
              <Users className="h-3.5 w-3.5" />
              {GENDER_LABEL[selected.gender_preference]}
            </span>
          </div>
        </div>
      )}

      {selected && !embedded && !focusListingId && (
        <div className="absolute bottom-4 left-1/2 z-10 w-[min(92vw,24rem)] -translate-x-1/2 rounded-[1.5rem] border border-slate-200 bg-white/95 p-4 shadow-2xl backdrop-blur-sm">
          <button
            onClick={() => setSelected(null)}
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950"
            aria-label="Close listing details"
          >
            ×
          </button>
          <p className="pr-10 text-base font-semibold leading-snug text-slate-950">{selected.title}</p>
          <p className="mt-1 text-sm text-slate-500">{selected.location_area}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            {rentLabel(selected) && (
              <span className="text-sm font-semibold tracking-tight text-slate-950">{rentLabel(selected)}</span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
              <Users className="h-3.5 w-3.5" />
              {GENDER_LABEL[selected.gender_preference]}
            </span>
          </div>
          <Link
            href={`/listings/${selected.id}`}
            className="mt-4 block w-full rounded-full bg-slate-950 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            View
          </Link>
          {showNavigation && pins.length > 1 ? (
            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = (selectedIndex - 1 + pins.length) % pins.length;
                  setSelectedIndex(next);
                  setSelected(pins[next]);
                  if (showNavigation && !embedded) {
                    focusMapOnPin({ lat: Number(pins[next].latitude), lng: Number(pins[next].longitude) });
                  }
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
                aria-label="Previous listing"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <p className="min-w-0 flex-1 truncate text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                {selectedIndex + 1} of {pins.length}
              </p>
              <button
                type="button"
                onClick={() => {
                  const next = (selectedIndex + 1) % pins.length;
                  setSelectedIndex(next);
                  setSelected(pins[next]);
                  if (showNavigation && !embedded) {
                    focusMapOnPin({ lat: Number(pins[next].latitude), lng: Number(pins[next].longitude) });
                  }
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
                aria-label="Next listing"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
      )}

      {showNavigation && !embedded && selected ? (
        <span className="sr-only">{selected.title}</span>
      ) : null}

      {/* Pin count badge */}
      {visiblePins.length > 1 && (
        <div className="absolute left-3 top-3 rounded-full border border-border bg-white/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur-sm">
          {visiblePins.length} listing{visiblePins.length !== 1 ? "s" : ""} on map
        </div>
      )}
    </div>
  );
}
