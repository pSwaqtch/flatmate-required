import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  BedDouble,
  Home,
} from "lucide-react";
import { ListingService } from "@/services/listing.service";
import { FlatmateService } from "@/services/flatmate.service";
import { getServerUser } from "@/lib/auth-helper";
import { FormattedDate } from "@/components/formatted-date";
import { ListingsMap } from "@/components/listings-map";
import { ItemGallery } from "@/components/item-gallery";

function money(value?: number | null) {
  if (!value) return null;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function compactList(values?: string[] | null, limit = 3) {
  return (values || []).filter(Boolean).slice(0, limit);
}

function genderLabel(value?: string | null) {
  if (!value) return "Any";
  if (value === "male") return "Boys only";
  if (value === "female") return "Girls only";
  return "Co-ed";
}

export default async function ItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getServerUser();

  const listing = await ListingService.getById(id, user?.id ?? null, Boolean(user));
  const profile = listing ? null : await FlatmateService.getById(id);

  if (!listing && !profile) redirect("/browse");

  const isListing = Boolean(listing);
  const title = listing?.title ?? profile?.full_name ?? "Item";
  const images = listing?.photos?.length
    ? listing.photos
    : profile?.avatar_url
    ? [profile.avatar_url]
    : [];
  const subtitle = isListing
    ? [listing?.location_area, listing?.location_landmark].filter(Boolean).join(" · ")
    : compactList(profile?.preferred_areas, 2).join(", ") || "Open to nearby areas";
  const priceText = isListing
    ? money(listing?.rent_share_per_person || listing?.total_rent)
    : profile?.budget_min && profile?.budget_max
      ? `${money(profile.budget_min)} – ${money(profile.budget_max)}`
      : profile?.budget_max
        ? `Up to ${money(profile.budget_max)}`
        : profile?.budget_min
          ? `From ${money(profile.budget_min)}`
          : null;
  const briefNote = isListing ? listing?.description : profile?.about;
  const quickTags = isListing
    ? [
        listing?.room_type && listing.room_type.replace("_", " "),
        listing?.furnishing && listing.furnishing.replace("_", " "),
        genderLabel(listing?.gender_preference),
        listing?.move_in_date ? "Move-in date" : null,
      ]
    : [
        profile?.room_type && profile.room_type.replace("_", " "),
        genderLabel(profile?.gender_preference),
        profile?.move_in_date ? "Move-in date" : null,
        profile?.preferred_areas?.length ? `${profile.preferred_areas.length} areas` : null,
      ];
  const signalTags = isListing
    ? [
        ...compactList(listing?.amenities, 4),
        ...compactList(listing?.highlights, 3),
      ]
    : [
        ...compactList(profile?.amenities, 4),
        ...compactList(profile?.highlights, 3),
      ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link
          href="/browse"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse
        </Link>
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <Sparkles className="h-3.5 w-3.5 text-slate-950" />
          Detail
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_340px]">
        <section className="min-w-0 space-y-5">
          <ItemGallery images={images} title={title} />

          <div className="border-b border-slate-100 pb-4">
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
                {isListing ? "Flat listing" : "Flatmate profile"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500">
                <Users className="h-3.5 w-3.5" />
                {isListing ? genderLabel(listing?.gender_preference) : genderLabel(profile?.gender_preference)}
              </span>
              {isListing ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500">
                  <BedDouble className="h-3.5 w-3.5" />
                  {listing?.room_type?.replace("_", " ") || "Room"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500">
                  <Home className="h-3.5 w-3.5" />
                  {profile?.room_type?.replace("_", " ") || "Room"}
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span className="truncate">{subtitle}</span>
                </p>
              </div>
              <p className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                {priceText || "Flexible"}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Move-in</p>
              <p className="mt-2 text-sm font-medium text-slate-950">
                {isListing ? (
                  listing?.move_in_date ? (
                    <FormattedDate date={listing.move_in_date} options={{ month: "short", day: "numeric" }} />
                  ) : (
                    "Flexible"
                  )
                ) : profile?.move_in_date ? (
                  <FormattedDate date={profile.move_in_date} options={{ month: "short", day: "numeric" }} />
                ) : (
                  "Flexible"
                )}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Posted by</p>
              <p className="mt-2 text-sm font-medium text-slate-950">
                {isListing ? listing?.poster_name : profile?.full_name}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Trust</p>
              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-950">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Verified students
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Quick details</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {quickTags.filter(Boolean).map((tag) => (
                  <span key={tag} className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Short note</p>
              <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-slate-600">
                {briefNote || "No note added yet."}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-slate-950">Map</h2>
              <p className="text-xs text-slate-500">Location context</p>
            </div>
            <ListingsMap focusListingId={isListing ? id : undefined} />
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24 self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">At a glance</p>
            <div className="mt-3 space-y-3">
              <div>
                <p className="text-sm text-slate-500">Price / budget</p>
                <p className="text-2xl font-semibold tracking-tight text-slate-950">{priceText || "Flexible"}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Actions</p>
                <div className="mt-2 flex flex-col gap-2">
                  <Link
                    href="/auth"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                  >
                    Contact / continue
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/saved"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Bookmark className="h-4 w-4" />
                    Save
                  </Link>
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-500">Posted by</p>
                <p className="text-base font-medium text-slate-950">{isListing ? listing?.poster_name : profile?.full_name}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Signals</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {signalTags.map((tag) => (
                <span key={tag} className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
