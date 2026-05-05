"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageOff, MapPinned } from "lucide-react";
import { ListingsMap } from "@/components/listings-map";
import { getMapThumbnailSrc } from "@/lib/gallery-preview";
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
  const showArrows = items.length > 1;

  const goToPrevious = () => {
    setActiveIndex((current) => (current - 1 + items.length) % items.length);
  };

  const goToNext = () => {
    setActiveIndex((current) => (current + 1) % items.length);
  };

  return (
    <div className="relative">
      {items.length > 1 && (
        <div className="absolute bottom-3 left-3 right-3 z-10 rounded-3xl bg-white/80 p-2 shadow-2xl ring-1 ring-black/5 backdrop-blur-md">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {items.slice(0, 5).map((item, index) => (
            <button
              key={`${item.kind}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`relative overflow-hidden rounded-2xl border shadow-sm transition-all ${
                activeIndex === index
                  ? "border-slate-950 ring-1 ring-slate-950"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="aspect-[4/3] lg:aspect-[8/3]">
                {item.kind === "image" ? (
                  <Image src={item.src} alt={`${title} photo ${index + 1}`} fill sizes="96px" className="object-cover" />
                ) : (
                  <div className="relative h-full w-full overflow-hidden">
                    <Image
                      src={getMapThumbnailSrc()}
                      alt={`${title} map preview`}
                      fill
                      sizes="96px"
                      className="object-cover"
                      unoptimized
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/15 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-700 shadow-sm backdrop-blur">
                      <MapPinned className="h-3 w-3" />
                      <span>Map</span>
                    </div>
                  </div>
                )}
              </div>
            </button>
          ))}
          </div>
        </div>
      )}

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

        {showArrows ? (
          <>
            <button
              type="button"
              onClick={goToPrevious}
              aria-label="Previous gallery item"
              className="absolute left-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-700 shadow-lg backdrop-blur transition-colors hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next gallery item"
              className="absolute right-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-700 shadow-lg backdrop-blur transition-colors hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
