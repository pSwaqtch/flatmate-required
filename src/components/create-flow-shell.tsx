import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { POST_ACCENT } from "@/lib/accent";

export function CreateFlowShell({
  eyebrow,
  title,
  backHref,
  backLabel,
  children,
}: {
  eyebrow: string;
  title: string;
  backHref: string;
  backLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="border-b border-slate-200 pb-5">
        <Link href={backHref} className={`inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors ${POST_ACCENT.textHover}`}>
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>

        <div className="mt-4 space-y-2">
          <p className={`text-xs font-semibold uppercase tracking-[0.22em] ${POST_ACCENT.text}`}>{eyebrow}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">{title}</h1>
        </div>
      </div>

      <section className="pt-8">
        {children}
      </section>
    </div>
  );
}
