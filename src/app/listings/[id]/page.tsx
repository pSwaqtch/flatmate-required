import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, ShieldCheck, Sparkles, Users } from "lucide-react";
import { ItemActions } from "@/components/item-actions";
import { ItemGallery } from "@/components/item-gallery";
import { ListingsMap } from "@/components/listings-map";
import { FormattedDate } from "@/components/formatted-date";
import { getServerUser } from "@/lib/auth-helper";
import { ListingService } from "@/services/listing.service";
import { safeImageUrl } from "@/lib/image-url";
import type { Listing } from "@/types";

const ROOM_LABEL: Record<string, string> = {
  private: "Private room",
  shared: "Shared room",
  entire_flat: "Entire flat",
};

const FURNISHING_LABEL: Record<string, string> = {
  furnished: "Furnished",
  semi_furnished: "Semi-furnished",
  unfurnished: "Unfurnished",
};

const GENDER_LABEL: Record<string, string> = {
  male: "Boys only",
  female: "Girls only",
  any: "Co-ed",
};

function money(value?: number | null) {
  if (!value) return "—";
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function initials(name?: string | null) {
  return (name || "FM")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

type ListingDetail = Listing & {
  amenities?: string[];
  highlights?: string[];
  poster_avatar?: string | null;
  poster_name?: string | null;
  poster_gender?: string | null;
  location_landmark?: string | null;
};

export default async function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getServerUser();
  const { id } = await params;
  const listing = (await ListingService.getById(id, user?.id || null, !!user)) as ListingDetail | null;

  if (!listing) {
    redirect("/browse");
  }

  const price = listing.rent_share_per_person || listing.total_rent;
  const posterAvatar = safeImageUrl(listing.poster_avatar, "");
  const posterInitials = initials(listing.poster_name);
  const detailRows = [
    { label: "Move in", value: listing.move_in_date ? <FormattedDate date={listing.move_in_date} options={{ month: "short", day: "numeric", year: "numeric" }} /> : "Flexible" },
    { label: "Room", value: ROOM_LABEL[listing.room_type] || listing.room_type },
    { label: "Furnishing", value: FURNISHING_LABEL[listing.furnishing] || listing.furnishing },
    { label: "Gender", value: GENDER_LABEL[listing.gender_preference] || listing.gender_preference },
    { label: "Deposit", value: money(listing.deposit) },
    { label: "Poster", value: listing.poster_name || "Shared by owner" },
  ];
  const highlights = [...(listing.highlights || []), ...(listing.amenities || [])].slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-5">
        <Link href="/browse" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-950">
          <ArrowLeft className="h-4 w-4" />
          Back to browse
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)] lg:items-start">
        <main className="space-y-8">
          <ItemGallery images={listing.photos || []} title={listing.title} />

          <section className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                    <Sparkles className="h-3.5 w-3.5" />
                    Listing
                  </span>
                  {listing.is_bookmarked ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Saved
                    </span>
                  ) : null}
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">{listing.title}</h1>
                <p className="flex items-center gap-1.5 text-sm text-slate-500">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {listing.location_area}
                  {listing.location_landmark ? <span className="text-slate-300">•</span> : null}
                  {listing.location_landmark}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Price</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">
                  {money(price)}
                  <span className="ml-1 text-base font-normal text-slate-500">/mo</span>
                </p>
              </div>
            </div>

            {listing.description ? (
              <p className="max-w-3xl text-base leading-7 text-slate-600">
                {listing.description}
              </p>
            ) : null}
          </section>

          <section className="grid gap-4 border-y border-slate-200 py-5 sm:grid-cols-2 lg:grid-cols-3">
            {detailRows.map((row) => (
              <div key={row.label} className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">{row.label}</p>
                <p className="text-base font-medium tracking-tight text-slate-950">{row.value}</p>
              </div>
            ))}
          </section>

          {highlights.length > 0 && (
            <section className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Signals</p>
              <div className="flex flex-wrap gap-2">
                {highlights.map((tag) => (
                  <span key={tag} className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm text-slate-600">
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Location</p>
            <ListingsMap focusListingId={listing.id} />
          </section>
        </main>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <div className="space-y-4 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-3">
              <div className="relative h-12 w-12 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                {posterAvatar ? (
                  <Image src={posterAvatar} alt={listing.poster_name || ""} fill sizes="48px" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-slate-600">
                    {posterInitials}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Posted by</p>
                <p className="truncate text-lg font-semibold tracking-tight text-slate-950">{listing.poster_name || "Host"}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                <Users className="h-3.5 w-3.5" />
                {GENDER_LABEL[listing.gender_preference] || listing.gender_preference}
              </span>
              {listing.move_in_date ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                  <CalendarDays className="h-3.5 w-3.5" />
                  <FormattedDate date={listing.move_in_date} options={{ month: "short", day: "numeric" }} />
                </span>
              ) : null}
            </div>

            <ItemActions itemId={listing.id} itemType="listing" initialBookmarked={Boolean(listing.is_bookmarked)} showBookmark />
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Quick read</p>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Rooms</span>
                <span className="text-sm font-medium text-slate-950">{ROOM_LABEL[listing.room_type] || listing.room_type}</span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Furnishing</span>
                <span className="text-sm font-medium text-slate-950">{FURNISHING_LABEL[listing.furnishing] || listing.furnishing}</span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Deposit</span>
                <span className="text-sm font-medium text-slate-950">{money(listing.deposit)}</span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-sm text-slate-500">Contact</span>
                <span className="text-sm font-medium text-slate-950">Reveal after sign in</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
