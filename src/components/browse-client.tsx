"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { BrowseResults, type BrowseFlatmateProfile, type BrowseListing } from "@/components/browse-results";
import { useAuth } from "@/components/auth-provider";

type Mode = "flats" | "flatmates";

type LoadState =
  | { status: "loading"; listings: BrowseListing[]; flatmates: BrowseFlatmateProfile[] }
  | { status: "ready"; listings: BrowseListing[]; flatmates: BrowseFlatmateProfile[] }
  | { status: "error"; listings: BrowseListing[]; flatmates: BrowseFlatmateProfile[] };

function buildEndpoint(mode: Mode, searchParams: URLSearchParams) {
  const endpoint = mode === "flats" ? "/api/listings" : "/api/flatmates";
  const params = new URLSearchParams();
  const q = searchParams.get("q");
  const area = searchParams.get("area") || q;

  if (area) params.set("area", area);
  if (searchParams.get("budget_max")) params.set("budget_max", searchParams.get("budget_max")!);
  if (searchParams.get("gender")) params.set("gender", searchParams.get("gender")!);
  if (mode === "flats") {
    if (searchParams.get("ac") === "true") params.set("ac", "true");
    if (searchParams.get("veg") === "true") params.set("veg", "true");
    if (searchParams.get("room_type")) params.set("room_type", searchParams.get("room_type")!);
  }
  params.set("limit", "50");

  return `${endpoint}?${params.toString()}`;
}

function ResultsSkeleton() {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading results
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white">
            <div className="aspect-[4/3] bg-slate-200" />
            <div className="space-y-4 p-4">
              <div className="space-y-2">
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-4 w-1/2 rounded bg-slate-200" />
              </div>
              <div className="h-8 w-28 rounded bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function BrowseClient() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const mode = (searchParams.get("mode") === "flatmates" ? "flatmates" : "flats") as Mode;
  const requestKey = useMemo(() => searchParams.toString(), [searchParams]);
  const [state, setState] = useState<LoadState>({
    status: "loading",
    listings: [],
    flatmates: [],
  });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setState((current) => ({ ...current, status: "loading" }));
      try {
        const headers = new Headers();
        if (user) {
          const token = await user.getIdToken();
          headers.set("Authorization", `Bearer ${token}`);
        }

        const res = await fetch(buildEndpoint(mode, new URLSearchParams(requestKey)), {
          headers,
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Browse request failed with ${res.status}`);
        const data = await res.json();

        if (mode === "flats") {
          setState({ status: "ready", listings: data, flatmates: [] });
        } else {
          setState({ status: "ready", listings: [], flatmates: data });
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Browse load failed:", error);
        setState((current) => ({ ...current, status: "error" }));
      }
    }

    if (!authLoading) void load();
    return () => controller.abort();
  }, [authLoading, mode, requestKey, user]);

  if (state.status === "loading") return <ResultsSkeleton />;

  if (state.status === "error") {
    return (
      <div className="rounded-[1.75rem] border border-red-100 bg-white px-6 py-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertCircle className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">Results did not load</h3>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-4 text-sm font-semibold text-white"
        >
          <RotateCcw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  return <BrowseResults mode={mode} listings={state.listings} flatmates={state.flatmates} />;
}
