"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { X, Snowflake, Salad, Users, House, BedDouble } from "lucide-react";

const GENDER_FLAT = [
  { value: "male",   label: "Boys only", icon: Users },
  { value: "female", label: "Girls only", icon: Users },
  { value: "any",    label: "Co-ed", icon: House },
];
const GENDER_FLATMATE = [
  { value: "male",   label: "Boys", icon: Users },
  { value: "female", label: "Girls", icon: Users },
  { value: "any",    label: "Any", icon: House },
];
const ROOM_OPTS = [
  { value: "private", label: "Private Room", icon: BedDouble },
  { value: "shared",  label: "Shared Room", icon: BedDouble },
];

interface FilterContentProps {
  tab?: "flats" | "flatmates";
  onApply?: () => void;
}

export function FilterContent({ tab = "flats", onApply }: FilterContentProps) {
  const router = useRouter();
  const sp = useSearchParams();
  const area = sp.get("area") || "";
  const gender = sp.get("gender") || "";
  const budget = sp.get("budget_max") || "";
  const ac = sp.get("ac") === "true";
  const veg = sp.get("veg") === "true";
  const roomType = sp.get("room_type") || "";

  const applyFilters = (s = { area, gender, budget, ac, veg, roomType }) => {
    const p = new URLSearchParams(sp.toString());
    if (s.area) p.set("area", s.area); else p.delete("area");
    if (s.gender) p.set("gender", s.gender); else p.delete("gender");
    if (s.budget) p.set("budget_max", String(s.budget)); else p.delete("budget_max");
    if (s.ac) p.set("ac", "true"); else p.delete("ac");
    if (s.veg) p.set("veg", "true"); else p.delete("veg");
    if (s.roomType) p.set("room_type", String(s.roomType)); else p.delete("room_type");
    router.push(`/listings?${p.toString()}`);
    onApply?.();
  };

  const clear = () => {
    const cleared = { area: "", gender: "", budget: "", ac: false, veg: false, roomType: "" };
    applyFilters(cleared);
  };

  const pill = (active: boolean) =>
    `px-4 py-2 rounded-full text-sm font-medium border transition-all ${
      active ? "bg-primary text-white border-primary" : "bg-muted/40 border-border text-muted-foreground"
    }`;

  const genderOpts = tab === "flatmates" ? GENDER_FLATMATE : GENDER_FLAT;
  const hasFilters = area || gender || budget || ac || veg || roomType;

  return (
    <div className="space-y-6 pb-6">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-foreground">Filters</p>
        {hasFilters && (
          <button onClick={clear} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
            <X className="h-3.5 w-3.5" /> Clear all
          </button>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Area / Landmark</p>
        <input
          type="text"
          placeholder="e.g. Gota, SG Road…"
          value={area}
          onChange={(e) => applyFilters({ area: e.target.value, gender, budget, ac, veg, roomType })}
          className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Gender</p>
          <div className="flex flex-wrap gap-2">
          {genderOpts.map((opt) => (
            <button key={opt.value} type="button" onClick={() => applyFilters({ area, gender: gender === opt.value ? "" : opt.value, budget, ac, veg, roomType })} className={pill(gender === opt.value)}>
              <opt.icon className="h-3.5 w-3.5" />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Room Type</p>
          <div className="flex flex-wrap gap-2">
          {ROOM_OPTS.map((opt) => (
            <button key={opt.value} type="button" onClick={() => applyFilters({ area, gender, budget, ac, veg, roomType: roomType === opt.value ? "" : opt.value })} className={pill(roomType === opt.value)}>
              <opt.icon className="h-3.5 w-3.5" />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Max Budget</p>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
          <input
            type="number"
            placeholder="e.g. 10000"
            value={budget}
            onChange={(e) => applyFilters({ area, gender, budget: e.target.value, ac, veg, roomType })}
            className="w-full h-10 pl-7 pr-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {tab === "flats" && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Extras</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => applyFilters({ area, gender, budget, ac: !ac, veg, roomType })} className={pill(ac)}>
              <Snowflake className="h-3.5 w-3.5" />
              AC included
            </button>
            <button type="button" onClick={() => applyFilters({ area, gender, budget, ac, veg: !veg, roomType })} className={pill(veg)}>
              <Salad className="h-3.5 w-3.5" />
              Veg only
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => applyFilters()}
        className="w-full h-11 rounded-xl bg-primary text-white font-semibold text-sm hover:bg-primary/90 transition-colors"
      >
        Apply filters
      </button>
    </div>
  );
}
