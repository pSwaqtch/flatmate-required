"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { safeImageUrl } from "@/lib/image-url";

interface ItemGalleryProps {
  images: string[];
  title: string;
}

export function ItemGallery({ images, title }: ItemGalleryProps) {
  const normalized = images.map((image) => safeImageUrl(image, "")).filter(Boolean);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = normalized[activeIndex] || normalized[0];

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-100">
        <div className="aspect-[4/3] sm:aspect-[16/11] lg:aspect-[16/10]">
          {activeImage ? (
              <Image
                src={activeImage}
                alt={title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 900px"
                className="object-cover"
                priority
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
              <ImageOff className="h-8 w-8 text-slate-400" />
            </div>
          )}
        </div>
      </div>

      {normalized.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {normalized.slice(0, 5).map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`relative overflow-hidden rounded-2xl border transition-all ${
                activeIndex === index
                  ? "border-slate-950 ring-1 ring-slate-950"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="aspect-square">
                <Image src={image} alt={`${title} photo ${index + 1}`} fill sizes="96px" className="object-cover" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
