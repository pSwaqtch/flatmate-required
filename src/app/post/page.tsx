import Link from "next/link";
import { ArrowRight, House, Users, Sparkles } from "lucide-react";
import { ProtectedRoute } from "@/components/protected-route";
import { POST_ACCENT } from "@/lib/accent";

export default function PostEntryPage() {
  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="space-y-2">
          <p className={`text-xs font-semibold uppercase tracking-[0.24em] ${POST_ACCENT.text}`}>Post</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">Post</h1>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Link href="/post/flat" className={`group rounded-[2rem] border bg-white p-6 transition-all hover:-translate-y-0.5 ${POST_ACCENT.border} ${POST_ACCENT.hoverBorder} ${POST_ACCENT.shadow}`}>
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white ${POST_ACCENT.ring} ${POST_ACCENT.bg}`}>
              <House className="h-5 w-5" />
            </div>
            <div className="mt-4 space-y-2">
              <p className={`text-xs font-semibold uppercase tracking-[0.24em] ${POST_ACCENT.text}`}>Flat listing</p>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Post a listing</h2>
            </div>
            <div className={`mt-6 inline-flex items-center gap-2 text-sm font-semibold ${POST_ACCENT.text}`}>
              Start flat flow
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>

          <Link href="/post/flatmate" className={`group rounded-[2rem] border bg-white p-6 transition-all hover:-translate-y-0.5 ${POST_ACCENT.border} ${POST_ACCENT.hoverBorder} ${POST_ACCENT.shadow}`}>
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white ${POST_ACCENT.ring} ${POST_ACCENT.bg}`}>
              <Users className="h-5 w-5" />
            </div>
            <div className="mt-4 space-y-2">
              <p className={`text-xs font-semibold uppercase tracking-[0.24em] ${POST_ACCENT.text}`}>Seeker profile</p>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Post a seeker profile</h2>
            </div>
            <div className={`mt-6 inline-flex items-center gap-2 text-sm font-semibold ${POST_ACCENT.text}`}>
              Start seeker flow
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        </div>

        <div className={`mt-8 rounded-[2rem] p-6 ${POST_ACCENT.border} ${POST_ACCENT.bgSoft}`}>
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-white ${POST_ACCENT.text}`}>
              <Sparkles className="h-4 w-4" />
            </div>
            <p className="text-sm font-semibold text-slate-950">Focused creation</p>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
