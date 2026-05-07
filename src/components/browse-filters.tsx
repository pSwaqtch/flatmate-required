"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

type Mode = "flats" | "flatmates" | "all";

const GENDER_FLAT = [
  { value: "male", label: "Boys" },
  { value: "female", label: "Girls" },
  { value: "any", label: "Co-ed" },
];

const ROOM_TYPES = [
  { value: "private", label: "Private" },
  { value: "shared", label: "Shared" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_low", label: "Price: Low to high" },
  { value: "price_high", label: "Price: High to low" },
];

export function BrowseFilters({
  onApply,
  showSort = true,
  showReset = true,
}: { onApply?: () => void; showSort?: boolean; showReset?: boolean } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = (searchParams.get("mode") === "flats" ? "flats" : searchParams.get("mode") === "flatmates" ? "flatmates" : "all") as Mode;
  const filterMode = mode === "flatmates" ? "flatmates" : "flats";

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [budget, setBudget] = useState(searchParams.get("budget_max") || "");
  const [area, setArea] = useState(searchParams.get("area") || "");
  const [gender, setGender] = useState(searchParams.get("gender") || "");
  const [ac, setAc] = useState(searchParams.get("ac") === "true");
  const [veg, setVeg] = useState(searchParams.get("veg") === "true");
  const [roomType, setRoomType] = useState(searchParams.get("room_type") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");

  const base = useMemo(() => new URLSearchParams(searchParams.toString()), [searchParams]);

  const push = (patch: Record<string, string | boolean>) => {
    const params = new URLSearchParams(base.toString());
    Object.entries(patch).forEach(([key, value]) => {
      if (typeof value === "boolean") {
        if (value) params.set(key, "true");
        else params.delete(key);
      } else if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.replace(`/browse?${params.toString()}`);
    onApply?.();
  };

  const pill = (active: boolean) =>
    `rounded-full border px-3 py-2 text-xs font-medium transition-colors ${
      active ? "border-slate-950 bg-slate-950 text-white" : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-950"
    }`;

  const clear = () => {
    setQuery("");
    setBudget("");
    setArea("");
    setGender("");
    setAc(false);
    setVeg(false);
    setRoomType("");
    setSort("newest");
    router.replace(`/browse?mode=${mode}`);
    onApply?.();
  };

  const active = Boolean(query || budget || area || gender || ac || veg || roomType || sort !== "newest");

  return (
    <div className="rounded-[1.75rem] border border-slate-200 bg-white p-4">
      <div className={`grid gap-3 ${showSort ? "lg:grid-cols-[1fr_1fr_0.8fr_0.8fr]" : "lg:grid-cols-[1fr_1fr_0.8fr]"}`}>
        <label className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              push({ q: e.target.value });
            }}
            placeholder="Search area, landmark, or lifestyle"
            className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
          />
        </label>

        <input
          value={area}
          onChange={(e) => {
            setArea(e.target.value);
            push({ area: e.target.value });
          }}
          placeholder="Area"
          className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
        />

        {showSort ? (
          <label className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                push({ sort: e.target.value });
              }}
              className="h-11 w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <div className="flex gap-3">
          <label className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">₹</span>
            <input
              value={budget}
              onChange={(e) => {
                setBudget(e.target.value);
                push({ budget_max: e.target.value });
              }}
              type="number"
              placeholder="Budget cap"
              className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-6 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
            />
          </label>

          {active && showReset && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex h-11 items-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-medium text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-950"
            >
              <X className="h-4 w-4" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {filterMode === "flats" ? (
          <>
            {GENDER_FLAT.map((opt) => (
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
            {ROOM_TYPES.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  const next = roomType === opt.value ? "" : opt.value;
                  setRoomType(next);
                  push({ room_type: next });
                }}
                className={pill(roomType === opt.value)}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                const next = !ac;
                setAc(next);
                push({ ac: next });
              }}
              className={pill(ac)}
            >
              AC
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !veg;
                setVeg(next);
                push({ veg: next });
              }}
              className={pill(veg)}
            >
              Veg only
            </button>
          </>
        ) : (
          <>
            {GENDER_FLAT.map((opt) => (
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
          </>
        )}
      </div>
    </div>
  );
}
