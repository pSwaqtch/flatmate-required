"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, House, Users } from "lucide-react";

type Mode = "flats" | "flatmates";

const MODE_COPY: Record<Mode, { label: string; hint: string }> = {
  flats: { label: "Flats", hint: "Rooms, rent, location, and availability" },
  flatmates: { label: "Flatmates", hint: "People looking for rooms" },
};

export function HomeSearch() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("flats");
  const [query, setQuery] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    params.set("mode", mode);
    if (query.trim()) params.set("q", query.trim());
    router.push(`/browse?${params.toString()}`);
  };

  return (
    <form onSubmit={submit} className="rounded-[2rem] border border-slate-200 bg-white/90 p-4 shadow-[0_20px_60px_-28px_rgba(15,23,42,0.22)] backdrop-blur-sm">
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
          {(["flats", "flatmates"] as const).map((item) => {
            const active = mode === item;
            const meta = MODE_COPY[item];
            const Icon = item === "flats" ? House : Users;

            return (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-left transition-all ${
                  active
                    ? "border-slate-950 bg-slate-950 text-white shadow-[0_16px_40px_-24px_rgba(15,23,42,0.8)]"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="text-sm font-semibold">{meta.label}</p>
                  <p className={`text-xs leading-relaxed ${active ? "text-white/75" : "text-slate-500"}`}>{meta.hint}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by area, landmark, rent, or lifestyle"
              className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-950/10"
            />
          </label>

          <button
            type="submit"
            className="h-14 rounded-2xl bg-slate-950 px-6 text-sm font-semibold text-white transition-transform hover:-translate-y-px hover:bg-slate-800 active:translate-y-0"
          >
            Explore {mode === "flats" ? "flats" : "flatmates"}
          </button>
        </div>
      </div>
    </form>
  );
}
