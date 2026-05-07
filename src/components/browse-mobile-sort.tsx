"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type Mode = "flats" | "flatmates" | "all";

const SORT_OPTIONS: Record<Exclude<Mode, "all">, Array<{ value: string; label: string; description: string }>> = {
  flats: [
    { value: "newest", label: "Newest", description: "Most recently posted" },
    { value: "price_low", label: "Price: Low to high", description: "Cheapest first" },
    { value: "price_high", label: "Price: High to low", description: "Pricier first" },
  ],
  flatmates: [
    { value: "newest", label: "Newest", description: "Most recently updated" },
    { value: "budget_low", label: "Budget: Low to high", description: "Smaller budget first" },
    { value: "budget_high", label: "Budget: High to low", description: "Higher budget first" },
  ],
};

export function BrowseMobileSort({ className }: { className?: string } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const mode = (searchParams.get("mode") === "flats" ? "flats" : searchParams.get("mode") === "flatmates" ? "flatmates" : "all") as Mode;
  const sort = searchParams.get("sort") || "newest";

  const active = useMemo(() => sort !== "newest", [sort]);

  const applySort = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "newest") params.delete("sort");
    else params.set("sort", value);
    router.replace(`/browse?${params.toString()}`);
    setOpen(false);
  };

  const options = SORT_OPTIONS[mode === "flatmates" ? "flatmates" : "flats"];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            className={cn(
              "h-10 min-w-[5.75rem] justify-center rounded-full border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm shadow-slate-200/60 transition-colors hover:border-slate-300 hover:bg-slate-50",
              active && "border-slate-950 text-slate-950",
              className
            )}
          />
        }
      >
        <ArrowUpDown className="h-4 w-4" />
        Sort
      </SheetTrigger>

      <SheetContent side="bottom" className="rounded-t-[28px] border-slate-200 bg-white p-0">
        <SheetHeader className="border-b border-slate-200 px-4 py-4">
          <SheetTitle className="text-left text-base font-semibold text-slate-950">Sort by</SheetTitle>
        </SheetHeader>

        <div className="space-y-2 px-4 py-4">
          {options.map((option) => {
            const selected = option.value === sort;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => applySort(option.value)}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors ${
                  selected ? "border-slate-950 bg-slate-50" : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div>
                  <p className={`text-sm font-semibold ${selected ? "text-slate-950" : "text-slate-700"}`}>{option.label}</p>
                  <p className="text-xs text-slate-500">{option.description}</p>
                </div>
                {selected ? <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Active</span> : null}
              </button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
