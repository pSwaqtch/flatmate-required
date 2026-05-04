import Link from "next/link";
import { ArrowRight, Sparkles, House, Users, MapPinned, ShieldCheck, NotebookText } from "lucide-react";
import { HomeSearch } from "@/components/home-search";
import { HomeTrustStrip } from "@/components/home-trust-strip";
import { ListingsMap } from "@/components/listings-map";
import { Button } from "@/components/ui/button";

const FLOW_POINTS = [
  { icon: House, title: "Search a place", text: "Start with area, rent, and availability instead of scrolling through mixed content." },
  { icon: Users, title: "Find a person", text: "Switch into flatmate mode without changing the page or losing context." },
  { icon: MapPinned, title: "Read the map", text: "Use location as a decision tool, not a decorative element." },
  { icon: ShieldCheck, title: "Act with trust", text: "Verified student access, phone checks, and direct owner profiles." },
];

export default function LandingPage() {
  return (
    <div className="bg-transparent">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold tracking-wide text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-slate-950" />
              Marketplace for Nirma University students
            </div>

            <div className="max-w-3xl space-y-4">
              <h1 className="text-4xl font-semibold tracking-tight text-slate-950 md:text-6xl md:leading-[0.95]">
                Find a flat, or the person who should live in it.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-600 md:text-lg">
                FlatMate is a verified housing marketplace built around one job: help Nirma students discover, evaluate, save, and post housing without navigating a maze of pages.
              </p>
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

            <div className="max-w-4xl">
              <HomeTrustStrip />
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-[0_30px_70px_-40px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between px-2 pb-4">
              <div>
                <p className="text-sm font-semibold text-slate-950">Live campus map</p>
                <p className="text-xs text-slate-500">Use the map as a spatial filter, not as decoration.</p>
              </div>
              <Link href="/browse" className="text-xs font-semibold text-slate-600 hover:text-slate-950">
                Open browse
              </Link>
            </div>
            <ListingsMap />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 border-t border-slate-200 pt-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">How it works</p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950">A cleaner flow from search to contact.</h2>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600">
              The new structure keeps browsing and posting as separate, obvious modes. Users do not need to learn the product by hunting through mixed cards or duplicated controls.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {FLOW_POINTS.map(({ icon: Icon, title, text }, index) => (
              <div key={title} className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{String(index + 1).padStart(2, "0")} {title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
