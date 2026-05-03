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

export function ListingCardRow({ listing }: { listing: Listing }) {
  const isInactive = listing.is_active === false;

  return (
    <Link href={`/listings/${listing.id}`}>
      <div className={`group bg-white rounded-xl border border-border overflow-hidden flex flex-row gap-0 shadow-sm hover:shadow-md transition-shadow duration-200 h-28 ${isInactive ? "opacity-60 grayscale" : ""}`}>
        {/* Image */}
        <div className="relative w-40 shrink-0 overflow-hidden">
          <Image
            src={listing.photos?.[0] || FALLBACK_IMAGE}
            alt={listing.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>

        {/* Content */}
        <div className="flex flex-1 items-center px-4 gap-4 min-w-0">
          {/* Title + location */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {listing.title}
            </h3>
            <div className="flex items-center gap-1 text-muted-foreground text-sm mt-0.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="line-clamp-1">{listing.location_area}</span>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              {listing.has_ac && (
                <span className="inline-flex items-center gap-1 bg-muted text-muted-foreground text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  <Wind className="h-3 w-3" /> AC
                </span>
              )}
              <span className="inline-flex items-center gap-1 bg-muted text-muted-foreground text-[10px] font-semibold px-2 py-0.5 rounded-full">
                {GENDER_LABEL[listing.gender_preference] ?? listing.gender_preference}
              </span>
            </div>
          </div>

          {/* Price + date */}
          <div className="text-right shrink-0">
            <p className="text-xl font-bold text-foreground leading-tight">
              ₹{(listing.rent_share_per_person || listing.total_rent).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">per person/mo</p>
            <p className="text-xs font-medium text-muted-foreground mt-1">
              From <FormattedDate date={listing.move_in_date} options={{ month: "short", year: "2-digit" }} />
            </p>
          </div>

          {/* Poster */}
          <div className="flex items-center gap-1.5 shrink-0 border-l border-border pl-4">
            <div className="h-7 w-7 rounded-full bg-primary/10 overflow-hidden relative flex items-center justify-center text-primary text-xs font-bold">
              {listing.poster_avatar ? (
                <Image src={listing.poster_avatar} alt={listing.poster_name || "User"} fill className="object-cover" />
              ) : (
                (listing.poster_name || "U").charAt(0).toUpperCase()
              )}
            </div>
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          </div>
        </div>
      </div>
    </Link>
  );
}
