"use client";

import React from "react";
import { MapPin, Wind, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FormattedDate } from "@/components/formatted-date";

interface Listing {
  id: string;
  type: string;
  title: string;
  location_area: string;
  total_rent: number;
  rent_share_per_person: number;
  gender_preference: "male" | "female" | "any";
  move_in_date: string;
  has_ac: boolean;
  poster_name: string;
  poster_avatar: string;
  created_at: string;
  photos: string[];
  is_active?: boolean;
}

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop";

const GENDER_LABEL: Record<string, string> = {
  male: "Boys",
  female: "Girls",
  any: "Co-ed",
};

export function ListingCard({ listing }: { listing: Listing }) {
  const isInactive = listing.is_active === false;

  return (
    <div className={`group bg-white rounded-xl border border-border overflow-hidden flex flex-col h-full shadow-sm hover:shadow-md transition-shadow duration-200 ${isInactive ? "opacity-60 grayscale" : ""}`}>
      {/* Image */}
      <div className="relative h-52 w-full bg-muted overflow-hidden shrink-0">
        <Image
          src={listing.photos?.[0] || FALLBACK_IMAGE}
          alt={listing.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {/* Overlays */}
        <div className="absolute top-3 left-3 flex gap-1.5">
          {listing.has_ac && (
            <span className="inline-flex items-center gap-1 bg-white/90 backdrop-blur-sm text-slate-700 text-[10px] font-semibold px-2 py-1 rounded-full shadow-sm">
              <Wind className="h-3 w-3" /> AC
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <span className="bg-white/90 backdrop-blur-sm text-slate-700 text-[10px] font-semibold px-2 py-1 rounded-full shadow-sm">
            {GENDER_LABEL[listing.gender_preference] ?? listing.gender_preference}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-4 gap-3">
        <div>
          <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
            {listing.title}
          </h3>
          <div className="flex items-center gap-1 text-muted-foreground text-sm mt-0.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="line-clamp-1">{listing.location_area}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Rent/person</p>
            <p className="text-2xl font-bold text-foreground leading-tight">
              ₹{(listing.rent_share_per_person || listing.total_rent).toLocaleString()}
            </p>
          </div>
          <div className="border-l border-border pl-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Available</p>
            <p className="text-sm font-semibold text-foreground">
              <FormattedDate date={listing.move_in_date} options={{ month: "short", year: "2-digit" }} />
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between mt-auto pt-3 border-t border-border">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-primary/10 overflow-hidden relative flex items-center justify-center text-primary text-xs font-bold shrink-0">
              {listing.poster_avatar ? (
                <Image src={listing.poster_avatar} alt={listing.poster_name || "User"} fill className="object-cover" />
              ) : (
                (listing.poster_name || "U").charAt(0).toUpperCase()
              )}
            </div>
            <span className="text-sm font-medium text-foreground flex items-center gap-1 truncate max-w-[120px]">
              {listing.poster_name || "Anonymous"}
              <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
            </span>
          </div>

          <Link
            href={`/listings/${listing.id}`}
            className="text-sm font-semibold text-primary hover:underline underline-offset-2 shrink-0"
          >
            View →
          </Link>
        </div>
      </div>
    </div>
  );
}
