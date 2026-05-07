import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft, MapPin, PencilLine, ShieldCheck, Users } from "lucide-react";
import { ItemActions } from "@/components/item-actions";
import { ItemGallery } from "@/components/item-gallery";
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
const SIZE_LABEL: Record<string, string> = {
  "1rk": "1 RK",
  "1bhk": "1 BHK",
  "2bhk": "2 BHK",
  "3bhk": "3 BHK",
  "4bhk": "4 BHK",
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

export const preferredRegion = "bom1";

export default async function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getServerUser();
  const { id } = await params;
  const listing = (await ListingService.getById(id, user?.id || null, Boolean(user?.is_admin))) as ListingDetail | null;

  const isOwner = Boolean(user && listing?.user_id === user.id);
  const canInspectHidden = isOwner || Boolean(user?.is_admin);

  if (!listing || (!listing.is_active && !canInspectHidden)) {
    redirect("/browse");
  }

  const price = listing.rent_share_per_person || listing.total_rent;
  const posterAvatar = safeImageUrl(listing.poster_avatar, "");
  const posterInitials = initials(listing.poster_name);
  const highlights = [...(listing.highlights || []), ...(listing.amenities || [])].slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {!listing.is_active && canInspectHidden ? (
        <div className="sticky top-0 z-30 -mx-4 mb-5 border-b border-amber-200 bg-amber-50/95 px-4 py-3 text-amber-900 shadow-sm backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="mx-auto flex max-w-7xl items-start gap-2 text-sm font-medium">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>This listing is paused and is not visible to other users.</p>
          </div>
        </div>
      ) : null}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/browse" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-950">
          <ArrowLeft className="h-4 w-4" />
          Back to browse
        </Link>
        {user?.is_admin ? (
          <Link href={`/listings/${listing.id}/edit`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">
            <PencilLine className="h-3.5 w-3.5" />
            Edit listing
          </Link>
        ) : null}
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)] lg:items-start">
        <main className="space-y-8">
          <section className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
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
            </div>
          </section>

          <ItemGallery images={listing.photos || []} title={listing.title} mapListingId={listing.id} />

        </main>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <div className="space-y-4 border-b border-slate-200 pb-6">
            <div className="flex items-end justify-between gap-4">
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

              <p className="shrink-0 text-right text-2xl font-semibold tracking-tight text-slate-950">
                {money(price)}
                <span className="ml-1 text-sm font-normal text-slate-500">/mo</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                <Users className="h-3.5 w-3.5" />
                {GENDER_LABEL[listing.gender_preference] || listing.gender_preference}
              </span>
            </div>

            <ItemActions
              itemId={listing.id}
              itemType="listing"
              initialBookmarked={Boolean(listing.is_bookmarked)}
              directionsHref={listing.location_link || null}
            />
          </div>

          {highlights.length > 0 && (
            <div className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Signals</p>
              <div className="flex flex-wrap gap-2">
                {highlights.map((tag) => (
                  <span key={tag} className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm text-slate-600">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Quick read</p>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Move in</span>
                <span className="text-sm font-medium text-slate-950">
                  {listing.move_in_date ? <FormattedDate date={listing.move_in_date} options={{ month: "short", day: "numeric" }} /> : "Flexible"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Rooms</span>
                <span className="text-sm font-medium text-slate-950">{ROOM_LABEL[listing.room_type] || listing.room_type}</span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Size</span>
                <span className="text-sm font-medium text-slate-950">{listing.size ? SIZE_LABEL[listing.size] || listing.size : "Not shared"}</span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Furnishing</span>
                <span className="text-sm font-medium text-slate-950">{FURNISHING_LABEL[listing.furnishing] || listing.furnishing}</span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Gender</span>
                <span className="text-sm font-medium text-slate-950">{GENDER_LABEL[listing.gender_preference] || listing.gender_preference}</span>
              </div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <span className="text-sm text-slate-500">Deposit</span>
                <span className="text-sm font-medium text-slate-950">{money(listing.deposit)}</span>
              </div>
            </div>
          </div>

        </aside>
      </div>
    </div>
  );
}
