"use client";

import { CalendarDays, MapPin, Salad, Snowflake, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FormattedDate } from "@/components/formatted-date";
import { safeImageUrl } from "@/lib/image-url";

interface Listing {
  id: string;
  type: string;
  title: string;
  location_area: string;
  total_rent: number;
  rent_share_per_person: number;
  gender_preference: "male" | "female" | "any";
  move_in_date: string;
  room_type?: string;
  amenities?: string[];
  highlights?: string[];
  poster_name: string;
  poster_avatar: string;
  created_at: string;
  photos: string[];
  is_active?: boolean;
}

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop";
const GENDER_COLOR: Record<string, string> = {
  male: "bg-blue-50 text-blue-700",
  female: "bg-pink-50 text-pink-700",
  any: "bg-slate-100 text-slate-600",
};
const GENDER_LABEL: Record<string, string> = { male: "Boys only", female: "Girls only", any: "Co-ed" };

export function ListingCard({ listing }: { listing: Listing }) {
  const price = (listing.rent_share_per_person || listing.total_rent).toLocaleString();
  const photo = safeImageUrl(listing.photos?.[0], FALLBACK_IMAGE);

  return (
    <Link href={`/listings/${listing.id}`} className={`group block ${listing.is_active === false ? "opacity-50 grayscale pointer-events-none" : ""}`}>
      <article className="bg-white rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">

        {/* Photo */}
        <div className="relative h-48 bg-muted overflow-hidden">
          <Image
            src={photo}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {/* Price chip — bottom left over image */}
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="absolute bottom-3 left-3">
            <span className="text-white font-bold text-base drop-shadow">
              ₹{price}
              <span className="text-white/80 font-normal text-xs ml-1">/mo</span>
            </span>
          </div>
          {/* Gender chip — top right */}
          <div className="absolute top-3 right-3">
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${GENDER_COLOR[listing.gender_preference] ?? "bg-slate-100 text-slate-600"}`}>
              <Users className="mr-1 inline-block h-3 w-3" />
              {GENDER_LABEL[listing.gender_preference] ?? listing.gender_preference}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-2.5">
          <div>
            <h3 className="font-semibold text-foreground text-[15px] line-clamp-1 group-hover:text-primary transition-colors">
              {listing.title}
            </h3>
            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{listing.location_area}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {listing.move_in_date && (
              <span className="text-[11px] font-medium bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                <CalendarDays className="mr-1 inline-block h-3 w-3" />
                From <FormattedDate date={listing.move_in_date} options={{ month: "short", year: "2-digit" }} />
              </span>
            )}
            {listing.amenities?.includes("ac") && (
              <span className="text-[11px] font-medium bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                <Snowflake className="mr-1 inline-block h-3 w-3" />
                AC
              </span>
            )}
            {listing.highlights?.includes("Veg only") && (
              <span className="text-[11px] font-medium bg-green-50 text-green-700 px-2 py-0.5 rounded-full">
                <Salad className="mr-1 inline-block h-3 w-3" />
                Veg
              </span>
            )}
            {listing.room_type && (
              <span className="text-[11px] font-medium bg-muted text-muted-foreground px-2 py-0.5 rounded-full capitalize">
                {listing.room_type}
              </span>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}
