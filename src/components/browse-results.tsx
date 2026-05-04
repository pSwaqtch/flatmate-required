import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { FormattedDate } from "@/components/formatted-date";

type Listing = {
  id: string;
  title: string;
  location_area: string;
  rent_share_per_person?: number;
  total_rent?: number;
  gender_preference: string;
  move_in_date?: string;
  room_type?: string;
  amenities?: string[];
  highlights?: string[];
  poster_name: string;
  created_at: string;
  photos?: string[];
};

type FlatmateProfile = {
  id: string;
  full_name: string;
  budget_min?: number | null;
  budget_max?: number | null;
  preferred_areas?: string[];
  gender?: string;
  year_of_study?: number;
  branch?: string;
  move_in_date?: string | null;
  highlights?: string[];
  amenities?: string[];
  updated_at: string;
};

function money(value?: number | null) {
  if (!value) return null;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function personChip(gender: string) {
  if (gender === "male") return "Boys";
  if (gender === "female") return "Girls";
  return "Co-ed";
}

function FlatRow({ item }: { item: Listing }) {
  const price = item.rent_share_per_person || item.total_rent;

  return (
    <Link href={`/item/${item.id}`} className="group block border-b border-slate-200 px-4 py-5 transition-colors hover:bg-slate-50/70">
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.8fr_0.65fr] lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5" />
              Posted by {item.poster_name}
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500">
              {personChip(item.gender_preference)}
            </span>
            {item.room_type && (
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500 capitalize">
                {item.room_type}
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold tracking-tight text-slate-950 transition-colors group-hover:text-slate-700">
            {item.title}
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 shrink-0" />
            {item.location_area}
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Price</p>
          <p className="text-2xl font-semibold tracking-tight text-slate-950">
            {money(price)}
            <span className="ml-1 text-sm font-normal text-slate-500">/mo</span>
          </p>
          {item.move_in_date && (
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" />
              Move-in{" "}
              <FormattedDate date={item.move_in_date} options={{ month: "short", day: "numeric" }} />
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Signals</p>
            <div className="flex flex-wrap gap-1.5">
              {(item.amenities || []).slice(0, 2).map((tag) => (
                <span key={tag} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-500">
                  {tag}
                </span>
              ))}
              {(item.highlights || []).slice(0, 1).map((tag) => (
                <span key={tag} className="rounded-full border border-slate-200 bg-slate-950 px-2.5 py-1 text-[11px] text-white">
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-950 transition-transform group-hover:translate-x-0.5">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function FlatmateRow({ item }: { item: FlatmateProfile }) {
  const budget =
    item.budget_min && item.budget_max
      ? `${money(item.budget_min)}–${money(item.budget_max)}`
      : item.budget_max
      ? `Up to ${money(item.budget_max)}`
      : item.budget_min
      ? `From ${money(item.budget_min)}`
      : null;

  return (
    <Link href={`/item/${item.id}`} className="group block border-b border-slate-200 px-4 py-5 transition-colors hover:bg-slate-50/70">
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.8fr_0.65fr] lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified seeker
            </span>
            {item.gender && (
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500 capitalize">
                {item.gender}
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold tracking-tight text-slate-950 transition-colors group-hover:text-slate-700">
            {item.full_name}
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 shrink-0" />
            {(item.preferred_areas || []).slice(0, 3).join(", ") || "Open to nearby areas"}
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Budget</p>
          <p className="text-2xl font-semibold tracking-tight text-slate-950">{budget || "Flexible"}</p>
          {item.move_in_date && (
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" />
              Move-in{" "}
              <FormattedDate date={item.move_in_date} options={{ month: "short", day: "numeric" }} />
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Details</p>
            <div className="flex flex-wrap gap-1.5">
              {item.branch && (
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-500">
                  {item.branch}
                </span>
              )}
              {item.year_of_study && (
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-500">
                  Year {item.year_of_study}
                </span>
              )}
              {(item.highlights || []).slice(0, 1).map((tag) => (
                <span key={tag} className="rounded-full border border-slate-200 bg-slate-950 px-2.5 py-1 text-[11px] text-white">
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-950 transition-transform group-hover:translate-x-0.5">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function BrowseResults({
  mode,
  listings,
  flatmates,
}: {
  mode: "flats" | "flatmates";
  listings: Listing[];
  flatmates: FlatmateProfile[];
}) {
  const count = mode === "flats" ? listings.length : flatmates.length;

  if (count === 0) {
    return (
      <div className="rounded-[2rem] border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50">
          <Sparkles className="h-5 w-5 text-slate-950" />
        </div>
        <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">Nothing matches yet</h3>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
        <p className="text-sm font-semibold text-slate-950">{count} result{count !== 1 ? "s" : ""}</p>
      </div>

      <div>
        {mode === "flats"
          ? listings.map((item) => <FlatRow key={item.id} item={item} />)
          : flatmates.map((item) => <FlatmateRow key={item.id} item={item} />)}
      </div>
    </section>
  );
}
