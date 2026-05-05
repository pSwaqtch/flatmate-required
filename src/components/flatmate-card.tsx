"use client";

import Link from "next/link";
import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { MapPin, GraduationCap, ShieldCheck, Calendar, Wind, CircleParking, Flame, ShieldAlert, UtensilsCrossed, Waves, Tv2, BedDouble, Wifi, Dumbbell, Refrigerator, ChefHat } from "lucide-react";
import { FormattedDate } from "@/components/formatted-date";
import { safeImageUrl } from "@/lib/image-url";

interface FlatmateProfile {
  id: string;
  full_name: string;
  avatar_url?: string;
  gender?: string;
  year_of_study?: number;
  branch?: string;
  university?: string | null;
  budget_min?: number;
  budget_max?: number;
  preferred_areas?: string[];
  move_in_date?: string;
  amenities?: string[];
  highlights?: string[];
  updated_at: string;
}

function initials(name: string) {
  return (name || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const GENDER_STYLE: Record<string, string> = {
  male: "bg-blue-50 text-blue-700 border-blue-100",
  female: "bg-pink-50 text-pink-700 border-pink-100",
  other: "bg-slate-50 text-slate-600 border-slate-200",
};
const AMENITY_LABEL: Record<string, string> = {
  wifi: "WiFi", ac: "AC", fridge: "Fridge", tv: "TV", washing: "Washer",
  kitchen: "Kitchen", power_backup: "Backup", parking: "Parking", cook: "Cook",
  geyser: "Geyser", gym: "Gym", cctv: "CCTV",
};
const AMENITY_ICON: Record<string, LucideIcon> = {
  wifi: Wifi,
  ac: Wind,
  fridge: Refrigerator,
  tv: Tv2,
  washing: Waves,
  kitchen: UtensilsCrossed,
  power_backup: ShieldAlert,
  parking: CircleParking,
  cook: ChefHat,
  geyser: Flame,
  gym: Dumbbell,
  cctv: ShieldCheck,
};

export function FlatmateCard({ profile }: { profile: FlatmateProfile }) {
  const budget =
    profile.budget_min && profile.budget_max
      ? `${fmt(profile.budget_min)} – ${fmt(profile.budget_max)}`
      : profile.budget_max
      ? `Up to ${fmt(profile.budget_max)}`
      : profile.budget_min
      ? `From ${fmt(profile.budget_min)}`
      : null;

  // Combine amenities + highlights as capsule tags
  const amenityTags = (profile.amenities ?? []).slice(0, 4).map((key) => ({
    label: AMENITY_LABEL[key] ?? key,
    icon: AMENITY_ICON[key] ?? BedDouble,
    style: "bg-slate-50 text-slate-700 border-slate-200",
  }));
  const highlightTags = (profile.highlights ?? []).slice(0, 3).map((h) => ({
    label: h,
    icon: undefined as LucideIcon | undefined,
    style: "bg-primary/8 text-primary border-primary/20",
  }));
  const tags = [...amenityTags, ...highlightTags];
  const avatar = safeImageUrl(profile.avatar_url, "");

  return (
    <Link href={`/flatmates/${profile.id}`} className="group block">
      <article className="bg-white rounded-2xl border border-border shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 overflow-hidden">

        {/* ── Header ── */}
        <div className="p-5 pb-4">
          <div className="flex items-start gap-3.5">
            {/* Avatar */}
            <div className="h-12 w-12 rounded-xl bg-primary/10 border border-border overflow-hidden shrink-0 relative">
              {avatar ? (
                <Image
                  src={avatar}
                  alt={profile.full_name}
                  fill
                  sizes="48px"
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-sm font-bold text-primary select-none">
                  {initials(profile.full_name)}
                </div>
              )}
            </div>

            {/* Name + course */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-[15px] text-foreground group-hover:text-primary transition-colors flex items-center gap-1 leading-snug">
                  {profile.full_name}
                  <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                </h3>
                {profile.gender && (
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border capitalize shrink-0 ${GENDER_STYLE[profile.gender] ?? "bg-slate-50 text-slate-600 border-slate-200"}`}>
                    {profile.gender}
                  </span>
                )}
              </div>
              {(profile.branch || profile.year_of_study) && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <GraduationCap className="h-3 w-3 shrink-0" />
                  {[profile.branch, profile.year_of_study && `Year ${profile.year_of_study}`].filter(Boolean).join(" · ")}
                </p>
              )}
              {profile.university && (
                <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {profile.university}
                </p>
              )}
            </div>
          </div>

          {/* Budget */}
          {budget && (
            <div className="mt-3.5">
              <p className="text-xl font-bold text-foreground tracking-tight leading-none">
                {budget}
                <span className="text-muted-foreground font-normal text-sm ml-1.5">/mo</span>
              </p>
            </div>
          )}
        </div>

        {/* ── Location + move-in ── */}
        <div className="px-5 pb-3 space-y-1">
          {profile.preferred_areas && profile.preferred_areas.length > 0 && (
            <p className="text-sm text-foreground/80 flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{profile.preferred_areas.join(", ")}</span>
            </p>
          )}
          {profile.move_in_date && (
            <p className="text-sm text-foreground/80 flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              Move in by{" "}
              <span className="font-medium text-foreground">
                <FormattedDate date={profile.move_in_date} options={{ month: "long", year: "numeric" }} />
              </span>
            </p>
          )}
        </div>

        {/* ── Capsule tags ── */}
        {tags.length > 0 ? (
          <div className="px-5 pb-4 flex flex-wrap gap-1.5">
            {tags.map((t, i) => (
              <span key={i} className={`text-xs font-medium px-2.5 py-1 rounded-full border ${t.style}`}>
                {t.icon ? <t.icon className="mr-1 inline-block h-3 w-3" /> : null}
                {t.label}
              </span>
            ))}
          </div>
        ) : null}
      </article>
    </Link>
  );
}
