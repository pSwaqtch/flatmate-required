"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";

const GENDER_FLAT = [
  { value: "male",   label: "👦 Boys only" },
  { value: "female", label: "👧 Girls only" },
  { value: "any",    label: "Co-ed" },
];
const GENDER_FLATMATE = [
  { value: "male",   label: "👦 Boys" },
  { value: "female", label: "👧 Girls" },
  { value: "any",    label: "Any" },
];
const ROOM_OPTS = [
  { value: "private", label: "Private Room" },
  { value: "shared",  label: "Shared Room" },
];

interface FilterContentProps {
  tab?: "flats" | "flatmates";
  onApply?: () => void;
}

export function FilterContent({ tab = "flats", onApply }: FilterContentProps) {
  const router = useRouter();
  const sp = useSearchParams();

  const [area,     setArea]     = useState(sp.get("area") || "");
  const [gender,   setGender]   = useState(sp.get("gender") || "");
  const [budget,   setBudget]   = useState(sp.get("budget_max") || "");
  const [ac,       setAc]       = useState(sp.get("ac") === "true");
  const [veg,      setVeg]      = useState(sp.get("veg") === "true");
  const [roomType, setRoomType] = useState(sp.get("room_type") || "");

  useEffect(() => {
    setArea(sp.get("area") || "");
    setGender(sp.get("gender") || "");
    setBudget(sp.get("budget_max") || "");
    setAc(sp.get("ac") === "true");
    setVeg(sp.get("veg") === "true");
    setRoomType(sp.get("room_type") || "");
  }, [sp]);

  const applyFilters = (s = { area, gender, budget, ac, veg, roomType }) => {
    const p = new URLSearchParams(sp.toString());
    s.area     ? p.set("area", s.area)                 : p.delete("area");
    s.gender   ? p.set("gender", s.gender)             : p.delete("gender");
    s.budget   ? p.set("budget_max", String(s.budget)) : p.delete("budget_max");
    s.ac       ? p.set("ac", "true")                   : p.delete("ac");
    s.veg      ? p.set("veg", "true")                  : p.delete("veg");
    s.roomType ? p.set("room_type", String(s.roomType)) : p.delete("room_type");
    router.push(`/listings?${p.toString()}`);
    onApply?.();
  };

  const clear = () => {
    const cleared = { area: "", gender: "", budget: "", ac: false, veg: false, roomType: "" };
    setArea(""); setGender(""); setBudget(""); setAc(false); setVeg(false); setRoomType("");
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
          onChange={(e) => setArea(e.target.value)}
          className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Gender</p>
        <div className="flex flex-wrap gap-2">
          {genderOpts.map((opt) => (
            <button key={opt.value} type="button" onClick={() => setGender(gender === opt.value ? "" : opt.value)} className={pill(gender === opt.value)}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Room Type</p>
        <div className="flex flex-wrap gap-2">
          {ROOM_OPTS.map((opt) => (
            <button key={opt.value} type="button" onClick={() => setRoomType(roomType === opt.value ? "" : opt.value)} className={pill(roomType === opt.value)}>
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
            onChange={(e) => setBudget(e.target.value)}
            className="w-full h-10 pl-7 pr-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {tab === "flats" && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Extras</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAc(!ac)} className={pill(ac)}>❄️ AC included</button>
            <button type="button" onClick={() => setVeg(!veg)} className={pill(veg)}>🥦 Veg only</button>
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
