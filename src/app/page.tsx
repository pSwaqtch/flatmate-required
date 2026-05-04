import Link from "next/link";
import { ArrowRight, Sparkles, NotebookText } from "lucide-react";
import { HomeSearch } from "@/components/home-search";
import { ListingsMap } from "@/components/listings-map";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="bg-transparent">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.92fr] lg:items-start">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold tracking-wide text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-slate-950" />
              Marketplace for Nirma University students
            </div>

            <div className="max-w-3xl space-y-4">
              <h1 className="text-4xl font-semibold tracking-tight text-slate-950 md:text-6xl md:leading-[0.95]">
                Find a flat, or the person who should live in it.
              </h1>
            </div>

            <div className="max-w-2xl">
              <HomeSearch />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/browse?mode=flats">
                <Button className="h-11 rounded-full bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800">
                  Browse flats
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/post">
                <Button variant="outline" className="h-11 rounded-full border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <NotebookText className="h-4 w-4" />
                  Post something
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-medium text-slate-500">
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1">Verified access</span>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1">Location first</span>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1">Student only</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-3 sm:p-4">
              <div className="flex items-center justify-between px-1 pb-3">
                <p className="text-sm font-semibold text-slate-950">Live campus map</p>
                <Link href="/browse" className="text-xs font-semibold text-slate-600 hover:text-slate-950">
                  Open browse
                </Link>
              </div>
              <ListingsMap />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
