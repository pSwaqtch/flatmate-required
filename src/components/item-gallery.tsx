"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff, MapPin } from "lucide-react";
import { ListingsMap } from "@/components/listings-map";
import { safeImageUrl } from "@/lib/image-url";

interface ItemGalleryProps {
  images: string[];
  title: string;
  mapListingId?: string;
}

type GalleryItem =
  | { kind: "image"; src: string }
  | { kind: "map" };

export function ItemGallery({ images, title, mapListingId }: ItemGalleryProps) {
  const normalized = images.map((image) => safeImageUrl(image, "")).filter(Boolean);
  const items: GalleryItem[] = [
    ...normalized.map((src) => ({ kind: "image", src }) as const),
    ...(mapListingId ? [{ kind: "map" as const }] : []),
  ];
  const [activeIndex, setActiveIndex] = useState(0);
  const activeItem = items[activeIndex] || items[0];

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-100">
        <div className="aspect-[4/3] sm:aspect-[16/11] lg:aspect-[16/10]">
          {activeItem?.kind === "image" ? (
            <Image
              src={activeItem.src}
              alt={title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 900px"
              className="object-cover"
              priority={activeIndex === 0}
            />
          ) : activeItem?.kind === "map" ? (
            <div className="relative h-full w-full">
              <ListingsMap focusListingId={mapListingId} embedded />
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
              <ImageOff className="h-8 w-8 text-slate-400" />
            </div>
          )}
        </div>
      </div>

      {items.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {items.slice(0, 5).map((item, index) => (
            <button
              key={`${item.kind}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`relative overflow-hidden rounded-2xl border transition-all ${
                activeIndex === index
                  ? "border-slate-950 ring-1 ring-slate-950"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="aspect-square">
                {item.kind === "image" ? (
                  <Image src={item.src} alt={`${title} photo ${index + 1}`} fill sizes="96px" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-50 text-slate-600">
                    <div className="flex flex-col items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">Map</span>
                    </div>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
