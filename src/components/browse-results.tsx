import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, CalendarDays, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { FormattedDate } from "@/components/formatted-date";
import { safeImageUrl } from "@/lib/image-url";
import { LISTING_SIZE_OPTIONS } from "@/constants";

export type BrowseListing = {
  id: string;
  title: string;
  location_area: string;
  rent_share_per_person?: number;
  total_rent?: number;
  size?: string;
  gender_preference: string;
  move_in_date?: string;
  room_type?: string;
  amenities?: string[];
  highlights?: string[];
  poster_name?: string;
  created_at: string;
  photos?: string[];
};

export type BrowseFlatmateProfile = {
  id: string;
  full_name?: string;
  budget_min?: number | null;
  budget_max?: number | null;
  preferred_areas?: string[];
  gender?: string;
  year_of_study?: number;
  branch?: string;
  university?: string | null;
  move_in_date?: string | null;
  highlights?: string[];
  amenities?: string[];
  avatar_url?: string;
  updated_at: string;
};

const SIZE_LABEL = Object.fromEntries(LISTING_SIZE_OPTIONS.map((option) => [option.value, option.label]));

function money(value?: number | null) {
  if (!value) return null;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function ListingCard({ item }: { item: BrowseListing }) {
  const price = item.rent_share_per_person || item.total_rent;
  const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop";
  const photo = safeImageUrl(item.photos?.[0], FALLBACK_IMAGE);

  return (
    <Link
      href={`/listings/${item.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-slate-300"
    >
      <div className="relative h-48 overflow-hidden bg-slate-100">
        {photo ? (
          <Image src={photo} alt={item.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(122,31,43,0.14),_transparent_40%),linear-gradient(135deg,_#f8fafc,_#eef2f7)]" />
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full border border-white/70 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 backdrop-blur">
            <ShieldCheck className="mr-1 inline-block h-3.5 w-3.5" />
            {item.poster_name}
          </span>
        </div>

        {item.size && (
          <div className="absolute right-3 top-3 rounded-full border border-white/70 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 backdrop-blur">
            {SIZE_LABEL[item.size] || item.size}
          </div>
        )}

        {item.room_type && (
          <div className="absolute bottom-3 left-3 rounded-full bg-slate-950/90 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
            {item.room_type}
          </div>
        )}

        {item.move_in_date && (
          <div className="absolute bottom-3 right-3 rounded-full border border-white/70 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 backdrop-blur">
            <CalendarDays className="mr-1 inline-block h-3.5 w-3.5" />
            Move-in <FormattedDate date={item.move_in_date} options={{ month: "short", day: "numeric" }} />
          </div>
        )}

      </div>

      <div className="flex flex-1 flex-col gap-5 p-4">
        <div className="space-y-2">
          <h3 className="text-[18px] font-semibold leading-snug tracking-tight text-slate-950 group-hover:text-slate-700">
            {item.title}
          </h3>
          <div className="flex items-start justify-between gap-3">
            <p className="shrink-0 text-right text-2xl font-semibold tracking-tight text-slate-950">
              {money(price)}
              <span className="ml-1 text-sm font-normal text-slate-500">/mo</span>
            </p>
            <p className="flex min-w-0 items-center gap-1.5 text-sm text-slate-500">
              <MapPin className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.location_area}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(item.amenities || []).slice(0, 2).map((tag) => (
            <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500">
              {tag}
            </span>
          ))}
          {(item.highlights || []).slice(0, 1).map((tag) => (
            <span key={tag} className="rounded-full border border-slate-950 bg-slate-950 px-2.5 py-1 text-[11px] text-white">
              {tag}
            </span>
          ))}
        </div>

      </div>
    </Link>
  );
}

function FlatmateCard({ item }: { item: BrowseFlatmateProfile }) {
  const budget =
    item.budget_min && item.budget_max
      ? `${money(item.budget_min)}–${money(item.budget_max)}`
      : item.budget_max
      ? `Up to ${money(item.budget_max)}`
      : item.budget_min
      ? `From ${money(item.budget_min)}`
      : null;

  const code = initials(item.full_name || "Flatmate");
  const avatar = item.avatar_url
    ? safeImageUrl(item.avatar_url, "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop")
    : null;

  return (
    <Link
      href={`/flatmates/${item.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-slate-300"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-sm font-semibold text-white">
            {avatar ? (
              <Image src={avatar} alt={item.full_name || "Flatmate"} fill sizes="44px" className="object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">{code}</div>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-950">{item.full_name}</p>
            <p className="text-xs text-slate-500">Verified seeker</p>
            {item.university ? (
              <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                {item.university}
              </p>
            ) : null}
          </div>
        </div>
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-950 transition-transform group-hover:translate-x-0.5">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 shrink-0" />
            {(item.preferred_areas || []).slice(0, 3).join(", ") || "Open to nearby areas"}
          </p>
          <p className="text-2xl font-semibold tracking-tight text-slate-950">{budget || "Flexible"}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {item.gender && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500 capitalize">
              {item.gender}
            </span>
          )}
          {item.branch && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500">
              {item.branch}
            </span>
          )}
          {item.year_of_study && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500">
              Year {item.year_of_study}
            </span>
          )}
          {(item.highlights || []).slice(0, 1).map((tag) => (
            <span key={tag} className="rounded-full border border-slate-950 bg-slate-950 px-2.5 py-1 text-[11px] text-white">
              {tag}
            </span>
          ))}
        </div>

        {item.move_in_date && (
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <CalendarDays className="h-3.5 w-3.5" />
            Move-in <FormattedDate date={item.move_in_date} options={{ month: "short", day: "numeric" }} />
          </p>
        )}
      </div>
    </Link>
  );
}

export function BrowseResults({
  mode,
  listings,
  flatmates,
}: {
  mode: "flats" | "flatmates" | "all";
  listings: BrowseListing[];
  flatmates: BrowseFlatmateProfile[];
}) {
  const count = mode === "all" ? listings.length + flatmates.length : mode === "flats" ? listings.length : flatmates.length;

  if (count === 0) {
    return (
      <div className="rounded-[1.75rem] border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50">
          <Sparkles className="h-5 w-5 text-slate-950" />
        </div>
        <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">Nothing matches yet</h3>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-950">
          {count} result{count !== 1 ? "s" : ""}
        </p>
      </div>

      {mode === "all" ? (
        <div className="space-y-8">
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Flats</p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-950">{listings.length} result{listings.length !== 1 ? "s" : ""}</h3>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {listings.map((item) => <ListingCard key={item.id} item={item} />)}
            </div>
          </section>

          <section className="space-y-4 border-t border-slate-200 pt-8">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Flatmates</p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-950">{flatmates.length} result{flatmates.length !== 1 ? "s" : ""}</h3>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {flatmates.map((item) => <FlatmateCard key={item.id} item={item} />)}
            </div>
          </section>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {mode === "flats"
            ? listings.map((item) => <ListingCard key={item.id} item={item} />)
            : flatmates.map((item) => <FlatmateCard key={item.id} item={item} />)}
        </div>
      )}
    </section>
  );
}
