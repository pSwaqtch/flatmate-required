"use client";

import { MapPin, IndianRupee, Calendar, Leaf, Wind, Users, GraduationCap, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { FormattedDate } from "@/components/formatted-date";

interface FlatmateProfile {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url?: string;
  gender?: string;
  year_of_study?: number;
  branch?: string;
  budget_min?: number;
  budget_max?: number;
  preferred_areas?: string[];
  gender_preference?: string;
  move_in_date?: string;
  room_type?: string;
  has_ac?: boolean;
  veg_only?: boolean;
  about?: string;
  updated_at: string;
}

export function FlatmateCard({ profile }: { profile: FlatmateProfile }) {
  const initials = (profile.full_name || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="group bg-white rounded-xl border border-border overflow-hidden flex flex-col h-full shadow-sm hover:shadow-md transition-shadow duration-200">
      {/* Header strip */}
      <div className="h-14 bg-primary relative shrink-0">
        <div className="absolute top-3 left-3">
          <span className="bg-white/90 text-primary text-[10px] font-semibold px-2.5 py-1 rounded-full">
            Looking for flat
          </span>
        </div>
      </div>

      {/* Avatar overlapping header */}
      <div className="px-4 -mt-7 mb-1 flex items-end justify-between">
        <div className="h-14 w-14 rounded-xl border-2 border-white shadow-md bg-primary/10 overflow-hidden relative">
          {profile.avatar_url ? (
            <Image src={profile.avatar_url} alt={profile.full_name} fill className="object-cover" />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-lg font-bold text-primary">
              {initials}
            </div>
          )}
        </div>
        {profile.gender && (
          <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-1 rounded-full capitalize mb-1">
            {profile.gender}
          </span>
        )}
      </div>

      {/* Name + course */}
      <div className="px-4 pt-1 pb-3">
        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
          {profile.full_name}
          <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
        </h3>
        {(profile.branch || profile.year_of_study) && (
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
            <GraduationCap className="h-3 w-3" />
            {profile.branch}{profile.year_of_study ? `, ${profile.year_of_study}${ordinal(profile.year_of_study)} yr` : ""}
          </p>
        )}
      </div>

      {/* Details */}
      <div className="px-4 pb-4 flex-1 space-y-2.5 border-t border-border pt-3">
        {(profile.budget_min || profile.budget_max) && (
          <div className="flex items-center gap-2">
            <div className="bg-green-50 p-1.5 rounded-lg shrink-0">
              <IndianRupee className="h-3.5 w-3.5 text-green-600" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-medium tracking-wide">Budget/month</p>
              <p className="font-semibold text-foreground text-sm">
                {profile.budget_min ? `₹${profile.budget_min.toLocaleString()} – ` : "Up to "}
                ₹{profile.budget_max?.toLocaleString() ?? "—"}
              </p>
            </div>
          </div>
        )}

        {profile.preferred_areas && profile.preferred_areas.length > 0 && (
          <div className="flex items-start gap-2">
            <div className="bg-blue-50 p-1.5 rounded-lg shrink-0 mt-0.5">
              <MapPin className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground uppercase font-medium tracking-wide">Preferred areas</p>
              <p className="text-sm font-medium text-foreground truncate">{profile.preferred_areas.join(", ")}</p>
            </div>
          </div>
        )}

        {profile.move_in_date && (
          <div className="flex items-center gap-2">
            <div className="bg-amber-50 p-1.5 rounded-lg shrink-0">
              <Calendar className="h-3.5 w-3.5 text-amber-600" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-medium tracking-wide">Move-in</p>
              <p className="font-semibold text-foreground text-sm">
                <FormattedDate date={profile.move_in_date} options={{ month: "short", year: "2-digit" }} />
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {profile.has_ac && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-1 rounded-full">
              <Wind className="h-3 w-3" /> AC preferred
            </span>
          )}
          {profile.veg_only && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-green-50 text-green-700 px-2 py-1 rounded-full">
              <Leaf className="h-3 w-3" /> Veg only
            </span>
          )}
          {profile.gender_preference && profile.gender_preference !== "any" && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-1 rounded-full">
              <Users className="h-3 w-3" /> {profile.gender_preference} flatmates
            </span>
          )}
        </div>

        {profile.about && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed pt-1">
            {profile.about}
          </p>
        )}
      </div>

      <div className="px-4 pb-3 border-t border-border pt-2">
        <p className="text-[10px] text-muted-foreground">
          Updated <FormattedDate date={profile.updated_at} />
        </p>
      </div>
    </div>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
