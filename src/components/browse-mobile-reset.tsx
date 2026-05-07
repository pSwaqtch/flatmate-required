"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BrowseMobileReset({ className }: { className?: string } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const active = useMemo(
    () =>
      Boolean(
        searchParams.get("q") ||
          searchParams.get("area") ||
          searchParams.get("gender") ||
          searchParams.get("budget_max") ||
          searchParams.get("ac") === "true" ||
          searchParams.get("veg") === "true" ||
          searchParams.get("room_type") ||
          searchParams.get("sort")
      ),
    [searchParams]
  );

  if (!active) return null;

  const reset = () => {
    const mode = searchParams.get("mode") === "flats" ? "flats" : searchParams.get("mode") === "flatmates" ? "flatmates" : "all";
    router.replace(`/browse?mode=${mode}`);
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={reset}
      className={cn(
        "h-10 min-w-[4.75rem] justify-center rounded-full border-slate-200 bg-white px-4 text-sm font-semibold text-slate-500 shadow-sm shadow-slate-200/60 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950",
        className
      )}
    >
      <RotateCcw className="h-4 w-4" />
      Reset
    </Button>
  );
}
