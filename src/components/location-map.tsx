"use client";

import { MapPin, ExternalLink } from "lucide-react";

interface LocationMapProps {
  locationLink: string;
  locationArea?: string;
  locationLandmark?: string;
}

function parseCoords(url: string): [number, number] | null {
  try {
    const u = new URL(url);
    const q = u.searchParams.get("q");
    if (q) {
      const [lat, lng] = q.split(",").map(Number);
      if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
    }
  } catch {}
  return null;
}

export function LocationMap({ locationLink, locationArea, locationLandmark }: LocationMapProps) {
  const coords = parseCoords(locationLink);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!coords || !apiKey) return null;

  const [lat, lng] = coords;
  const label = [locationArea, locationLandmark].filter(Boolean).join(", ");
  const embedUrl = `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${lat},${lng}&zoom=16`;

  return (
    <div className="space-y-3">
      <div className="relative rounded-2xl overflow-hidden border border-border shadow-sm" style={{ height: 280 }}>
        <iframe
          src={embedUrl}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title={label || "Location"}
        />
      </div>
      <a
        href={locationLink}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <MapPin className="h-4 w-4" />
        Open in Google Maps
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
