"use client";

import { MapPin, IndianRupee, Calendar, Leaf, Wind, Users, GraduationCap, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
    <Card className="group overflow-hidden border-slate-200 hover:shadow-xl transition-all duration-300 rounded-2xl bg-white flex flex-col h-full">
      {/* Header strip */}
      <div className="h-20 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_white_0%,_transparent_60%)]" />
        {/* Looking-for badge */}
        <div className="absolute top-3 left-3">
          <Badge className="bg-white/90 text-purple-700 border-none text-[10px] font-bold tracking-wider px-2.5">
            LOOKING FOR FLAT
          </Badge>
        </div>
      </div>

      {/* Avatar overlapping header */}
      <div className="px-5 -mt-8 mb-2 flex items-end justify-between">
        <div className="h-16 w-16 rounded-2xl border-4 border-white shadow-lg bg-indigo-100 overflow-hidden relative">
          {profile.avatar_url ? (
            <Image src={profile.avatar_url} alt={profile.full_name} fill className="object-cover" />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xl font-black text-indigo-600">
              {initials}
            </div>
          )}
        </div>
      </div>

      <CardHeader className="px-5 pt-1 pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-lg text-slate-900 group-hover:text-indigo-600 transition-colors flex items-center gap-1.5">
              {profile.full_name}
              <ShieldCheck className="h-4 w-4 text-blue-500" />
            </h3>
            {(profile.branch || profile.year_of_study) && (
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <GraduationCap className="h-3 w-3" />
                {profile.branch}{profile.year_of_study ? `, ${profile.year_of_study}${ordinal(profile.year_of_study)} year` : ""}
              </p>
            )}
          </div>
          {profile.gender && (
            <Badge variant="outline" className="capitalize text-[10px] font-bold h-5 border-slate-200 shrink-0">
              {profile.gender}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-3 flex-1 space-y-3">
        {/* Budget */}
        {(profile.budget_min || profile.budget_max) && (
          <div className="flex items-center gap-2">
            <div className="bg-green-50 p-1.5 rounded-lg">
              <IndianRupee className="h-3.5 w-3.5 text-green-600" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Budget / month</p>
              <p className="font-bold text-slate-900 text-sm">
                {profile.budget_min ? `₹${profile.budget_min.toLocaleString()} – ` : "Up to "}
                ₹{profile.budget_max?.toLocaleString() ?? "—"}
              </p>
            </div>
          </div>
        )}

        {/* Preferred areas */}
        {profile.preferred_areas && profile.preferred_areas.length > 0 && (
          <div className="flex items-start gap-2">
            <div className="bg-blue-50 p-1.5 rounded-lg mt-0.5">
              <MapPin className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Preferred Areas</p>
              <p className="text-sm font-semibold text-slate-700 truncate">
                {profile.preferred_areas.join(", ")}
              </p>
            </div>
          </div>
        )}

        {/* Move-in */}
        {profile.move_in_date && (
          <div className="flex items-center gap-2">
            <div className="bg-amber-50 p-1.5 rounded-lg">
              <Calendar className="h-3.5 w-3.5 text-amber-600" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Move-in</p>
              <p className="font-bold text-slate-900 text-sm">
                <FormattedDate date={profile.move_in_date} options={{ month: "short", year: "2-digit" }} />
              </p>
            </div>
          </div>
        )}

        {/* Pref tags */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {profile.has_ac && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-1 rounded-lg">
              <Wind className="h-3 w-3" /> AC preferred
            </span>
          )}
          {profile.veg_only && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-green-50 text-green-700 px-2 py-1 rounded-lg">
              <Leaf className="h-3 w-3" /> Veg only
            </span>
          )}
          {profile.gender_preference && profile.gender_preference !== "any" && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-purple-50 text-purple-700 px-2 py-1 rounded-lg">
              <Users className="h-3 w-3" /> {profile.gender_preference} flatmates
            </span>
          )}
        </div>

        {/* About */}
        {profile.about && (
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed border-t border-slate-50 pt-3">
            {profile.about}
          </p>
        )}
      </CardContent>

      <CardFooter className="px-5 pt-0 pb-4 border-t border-slate-50">
        <p className="text-[10px] text-slate-400 mt-3">
          Updated <FormattedDate date={profile.updated_at} />
        </p>
      </CardFooter>
    </Card>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
