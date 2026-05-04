"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

const GENDER_FLAT = [
  { value: "male",   label: "👦 Boys" },
  { value: "female", label: "👧 Girls" },
  { value: "any",    label: "Co-ed" },
];

const GENDER_FLATMATE = [
  { value: "male",   label: "👦 Boys" },
  { value: "female", label: "👧 Girls" },
  { value: "any",    label: "Any" },
];

const ROOM_OPTS = [
  { value: "private", label: "Private" },
  { value: "shared",  label: "Shared" },
];

interface InlineFiltersProps {
  tab?: "flats" | "flatmates";
}

export function InlineFilters({ tab = "flats" }: InlineFiltersProps) {
  const router = useRouter();
  const sp = useSearchParams();
  const budgetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const push = (overrides: Record<string, string | boolean>) => {
    const p = new URLSearchParams(sp.toString());
    const state = { area, gender, budget, ac, veg, roomType, ...overrides };

    state.area     ? p.set("area", state.area)           : p.delete("area");
    state.gender   ? p.set("gender", state.gender)       : p.delete("gender");
    state.budget   ? p.set("budget_max", String(state.budget)) : p.delete("budget_max");
    state.ac       ? p.set("ac", "true")                 : p.delete("ac");
    state.veg      ? p.set("veg", "true")                : p.delete("veg");
    state.roomType ? p.set("room_type", String(state.roomType)) : p.delete("room_type");

    router.push(`/listings?${p.toString()}`);
  };

  const pill = (active: boolean) =>
    `h-8 px-3 rounded-full text-xs font-semibold border transition-all whitespace-nowrap ${
      active
        ? "bg-primary text-white border-primary"
        : "bg-white border-border text-muted-foreground hover:border-muted-foreground/50"
    }`;

  const hasFilters = area || gender || budget || ac || veg || roomType;
  const genderOpts = tab === "flatmates" ? GENDER_FLATMATE : GENDER_FLAT;

  return (
    <div className="flex flex-col gap-2 flex-1">
      {/* Row 1: capsules left, search right */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Gender */}
        <div className="flex items-center gap-1">
          {genderOpts.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                const next = gender === opt.value ? "" : opt.value;
                setGender(next);
                push({ gender: next });
              }}
              className={pill(gender === opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Room type */}
        <div className="flex items-center gap-1">
          {ROOM_OPTS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                const next = roomType === opt.value ? "" : opt.value;
                setRoomType(next);
                push({ roomType: next });
              }}
              className={pill(roomType === opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Budget */}
        <div className="relative">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs pointer-events-none">₹</span>
          <input
            type="number"
            placeholder="Max budget"
            value={budget}
            onChange={(e) => {
              setBudget(e.target.value);
              if (budgetTimer.current) clearTimeout(budgetTimer.current);
              budgetTimer.current = setTimeout(() => push({ budget: e.target.value }), 400);
            }}
            className="h-8 pl-5 pr-3 w-28 rounded-full border border-border bg-white text-xs focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground"
          />
        </div>

        {/* Flat-only toggles */}
        {tab === "flats" && (
          <>
            <button
              type="button"
              onClick={() => { const next = !ac; setAc(next); push({ ac: next }); }}
              className={pill(ac)}
            >
              ❄️ AC
            </button>
            <button
              type="button"
              onClick={() => { const next = !veg; setVeg(next); push({ veg: next }); }}
              className={pill(veg)}
            >
              🥦 Veg only
            </button>
          </>
        )}

        {/* Clear */}
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setArea(""); setGender(""); setBudget(""); setAc(false); setVeg(false); setRoomType("");
              push({ area: "", gender: "", budget: "", ac: false, veg: false, roomType: "" });
            }}
            className="h-8 px-2 rounded-full text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        )}

      </div>
    </div>
  );
}

export function AreaSearch() {
  const router = useRouter();
  const sp = useSearchParams();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [area, setArea] = useState(sp.get("area") || "");

  useEffect(() => { setArea(sp.get("area") || ""); }, [sp]);

  const push = (val: string) => {
    const p = new URLSearchParams(sp.toString());
    val ? p.set("area", val) : p.delete("area");
    router.push(`/listings?${p.toString()}`);
  };

  return (
    <div className="relative">
      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
      <input
        type="text"
        placeholder="Area or landmark…"
        value={area}
        onChange={(e) => {
          setArea(e.target.value);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => push(e.target.value), 350);
        }}
        className="h-9 pl-7 pr-3 w-48 rounded-full border border-border bg-white text-xs focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground"
      />
    </div>
  );
}
