"use client";

import { CalendarDays, MapPin, Snowflake, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FormattedDate } from "@/components/formatted-date";
import { safeImageUrl } from "@/lib/image-url";
import { LISTING_SIZE_OPTIONS } from "@/constants";

interface Listing {
  id: string;
  title: string;
  location_area: string;
  total_rent: number;
  rent_share_per_person: number;
  size?: string;
  gender_preference: "male" | "female" | "any";
  move_in_date: string;
  amenities?: string[];
  photos: string[];
  is_active?: boolean;
}

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop";
const GENDER_LABEL: Record<string, string> = { male: "Boys", female: "Girls", any: "Co-ed" };
const SIZE_LABEL = Object.fromEntries(LISTING_SIZE_OPTIONS.map((option) => [option.value, option.label]));

export function ListingCardRow({ listing }: { listing: Listing }) {
  const price = (listing.rent_share_per_person || listing.total_rent).toLocaleString();
  const photo = safeImageUrl(listing.photos?.[0], FALLBACK_IMAGE);

  return (
    <Link href={`/listings/${listing.id}`} className={listing.is_active === false ? "opacity-60 grayscale" : ""}>
      <div className="group bg-white rounded-xl border border-border overflow-hidden flex flex-row shadow-sm hover:shadow-md transition-shadow duration-200 h-24">
        <div className="relative w-36 shrink-0 overflow-hidden">
          <Image
            src={photo}
            alt={listing.title}
            fill
            sizes="144px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="flex flex-1 items-center px-4 gap-4 min-w-0">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors text-sm">
              {listing.title}
            </h3>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 line-clamp-1">
              <MapPin className="h-3 w-3 shrink-0" />
              {listing.location_area}
            </p>
            <div className="flex items-center gap-1.5 mt-1.5">
              {listing.size && (
                <span className="bg-muted text-muted-foreground text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  {SIZE_LABEL[listing.size] || listing.size}
                </span>
              )}
              {listing.amenities?.includes("ac") && (
                <span className="bg-muted text-muted-foreground text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  <Snowflake className="mr-1 inline-block h-3 w-3" />
                  AC
                </span>
              )}
              <span className="inline-flex bg-muted text-muted-foreground text-[10px] font-semibold px-2 py-0.5 rounded-full">
                <Users className="mr-1 inline-block h-3 w-3" />
                {GENDER_LABEL[listing.gender_preference] ?? listing.gender_preference}
              </span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-base font-bold text-foreground">₹{price}/mo</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              <CalendarDays className="mr-1 inline-block h-3 w-3" />
              <FormattedDate date={listing.move_in_date} options={{ month: "short", year: "2-digit" }} />
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
