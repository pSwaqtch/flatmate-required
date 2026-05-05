import { Suspense } from "react";
import { BrowseModeSwitch } from "@/components/browse-mode-switch";
import { BrowseFilters } from "@/components/browse-filters";
import { BrowseClient } from "@/components/browse-client";

export default function BrowsePage() {

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Browse</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">Browse</h1>
          </div>

          <Suspense fallback={<div className="h-11 w-56 rounded-full bg-slate-200" />}>
            <BrowseModeSwitch />
          </Suspense>
        </div>

        <Suspense fallback={<div className="h-32 rounded-[1.75rem] border border-slate-200 bg-white" />}>
          <BrowseFilters />
        </Suspense>
      </section>

      <section className="mt-8">
        <Suspense fallback={<div className="h-64 rounded-[1.75rem] border border-slate-200 bg-white" />}>
          <BrowseClient />
        </Suspense>
      </section>
    </div>
  );
}
