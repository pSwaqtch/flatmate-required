"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

type Mode = "flats" | "flatmates";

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
    <form onSubmit={submit} className="rounded-[1.75rem] border border-slate-200 bg-white p-3 sm:p-4">
      <div className="flex flex-col gap-3">
        <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-1">
          {(["flats", "flatmates"] as const).map((item) => {
            const active = mode === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                className={`min-w-0 flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  active ? "bg-slate-950 text-white" : "text-slate-500 hover:text-slate-950"
                }`}
              >
                {item === "flats" ? "Flats" : "Flatmates"}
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
              placeholder="Search area, rent, or landmark"
              className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-950/10"
            />
          </label>

          <button
            type="submit"
            className="h-12 rounded-2xl bg-slate-950 px-6 text-sm font-semibold text-white transition-transform hover:-translate-y-px hover:bg-slate-800 active:translate-y-0"
          >
            Search
          </button>
        </div>
      </div>
    </form>
  );
}
