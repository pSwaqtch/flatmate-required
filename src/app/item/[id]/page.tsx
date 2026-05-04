import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, ShieldCheck, Sparkles, ArrowUpRight } from "lucide-react";
import { ListingService } from "@/services/listing.service";
import { FlatmateService } from "@/services/flatmate.service";
import { getServerUser } from "@/lib/auth-helper";
import { FormattedDate } from "@/components/formatted-date";
import { ListingsMap } from "@/components/listings-map";

function money(value?: number | null) {
  if (!value) return null;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export default async function ItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getServerUser();

  const listing = await ListingService.getById(id, user?.id ?? null, Boolean(user));
  const profile = listing ? null : await FlatmateService.getById(id);

  if (!listing && !profile) {
    redirect("/browse");
  }

  const isListing = Boolean(listing);
  const title = listing?.title ?? profile?.full_name ?? "Item";
  const heroImage = listing?.photos?.[0] || profile?.avatar_url || null;
  const subtitle = isListing
    ? listing?.location_area
    : (profile?.preferred_areas || []).join(", ") || "Open to nearby areas";
  const priceText = isListing
    ? money(listing?.rent_share_per_person || listing?.total_rent)
    : profile?.budget_min && profile?.budget_max
    ? `${money(profile.budget_min)} – ${money(profile.budget_max)}`
    : profile?.budget_max
    ? `Up to ${money(profile.budget_max)}`
    : profile?.budget_min
    ? `From ${money(profile.budget_min)}`
    : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link href="/browse" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950">
          <ArrowLeft className="h-4 w-4" />
          Back to browse
        </Link>
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
          <Sparkles className="h-3.5 w-3.5 text-slate-950" />
          Unified detail view
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-6">
          <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white">
            <div className="aspect-[16/10] bg-slate-100">
              {heroImage ? (
                <Image src={heroImage} alt={title} width={1400} height={875} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                  <MapPin className="h-10 w-10 text-slate-400" />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-[2rem] border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-slate-200 bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
                {isListing ? "Flat listing" : "Flatmate profile"}
              </span>
              {isListing ? (
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500">
                  {listing?.gender_preference}
                </span>
              ) : (
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500 capitalize">
                  {profile?.gender || "Any"}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">{title}</h1>
              <p className="flex items-center gap-2 text-sm text-slate-500 md:text-base">
                <MapPin className="h-4 w-4 shrink-0" />
                {subtitle}
              </p>
            </div>

            {isListing ? (
              <p className="max-w-3xl text-sm leading-relaxed text-slate-600 md:text-base">{listing?.description || "No description yet."}</p>
            ) : (
              <p className="max-w-3xl text-sm leading-relaxed text-slate-600 md:text-base">{profile?.about || "No bio yet."}</p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Signals</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(isListing ? listing?.amenities : profile?.amenities)?.slice(0, 4).map((tag) => (
                  <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">
                    {tag}
                  </span>
                ))}
                {(isListing ? listing?.highlights : profile?.highlights)?.slice(0, 3).map((tag) => (
                  <span key={tag} className="rounded-full border border-slate-200 bg-slate-950 px-3 py-1 text-xs text-white">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Timing</p>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                {isListing ? (
                  <p className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Move-in{" "}
                    {listing?.move_in_date ? (
                      <FormattedDate date={listing.move_in_date} options={{ month: "long", day: "numeric", year: "numeric" }} />
                    ) : (
                      "Flexible"
                    )}
                  </p>
                ) : (
                  <p className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Move-in{" "}
                    {profile?.move_in_date ? (
                      <FormattedDate date={profile.move_in_date} options={{ month: "long", day: "numeric", year: "numeric" }} />
                    ) : (
                      "Flexible"
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        <aside className="lg:sticky lg:top-24 space-y-4 self-start">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">At a glance</p>
            <div className="mt-3 space-y-3">
              <div>
                <p className="text-sm text-slate-500">Price / budget</p>
                <p className="text-2xl font-semibold tracking-tight text-slate-950">{priceText || "Flexible"}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Posted by</p>
                <p className="text-base font-medium text-slate-950">{isListing ? listing?.poster_name : profile?.full_name}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Trust</p>
                <p className="flex items-center gap-2 text-sm font-medium text-slate-950">
                  <ShieldCheck className="h-4 w-4" />
                  Verified student marketplace
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Actions</p>
            <div className="mt-4 flex flex-col gap-3">
              <Link href="/auth" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800">
                Contact / continue
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link href="/saved" className="inline-flex h-12 items-center justify-center rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">
                Save to shortlist
              </Link>
            </div>
          </div>

          {isListing && (
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Owner note</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {listing?.description || "The listing owner has not added a detailed note yet."}
              </p>
            </div>
          )}
        </aside>
      </div>

      <section className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Map context</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">
              {isListing ? "Where this flat sits in the city" : "Nearby listings around this seeker"}
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-slate-500">
            The map is part of the decision page. It helps you judge location and proximity without leaving this screen.
          </p>
        </div>
        <ListingsMap focusListingId={isListing ? id : undefined} />
      </section>
    </div>
  );
}
