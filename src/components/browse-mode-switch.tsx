"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

type Mode = "flats" | "flatmates" | "all";

const MODES: Array<{ value: Mode; label: string }> = [
  { value: "all", label: "All" },
  { value: "flats", label: "Flats" },
  { value: "flatmates", label: "Flatmates" },
];

export function BrowseModeSwitch({ className }: { className?: string } = {}) {
  const searchParams = useSearchParams();
  const currentMode = (searchParams.get("mode") === "flats" ? "flats" : searchParams.get("mode") === "flatmates" ? "flatmates" : "all") as Mode;

  const buildHref = (mode: Mode) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("mode", mode);
    return `/browse?${params.toString()}`;
  };

  return (
    <div className={cn("inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)]", className)}>
      {MODES.map(({ value, label }) => {
        const active = currentMode === value;
        return (
          <Link
            key={value}
            href={buildHref(value)}
            className={`rounded-full px-4 py-2 text-left transition-colors ${
              active ? "bg-slate-950 text-white" : "text-slate-500 hover:bg-slate-50 hover:text-slate-950"
            }`}
          >
            <span className="block text-sm font-semibold">{label}</span>
          </Link>
        );
      })}
    </div>
  );
}
