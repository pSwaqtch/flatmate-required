import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { POST_ACCENT } from "@/lib/accent";

export function CreateFlowShell({
  eyebrow,
  title,
  steps,
  backHref,
  backLabel,
  children,
}: {
  eyebrow: string;
  title: string;
  steps: string[];
  backHref: string;
  backLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className={`rounded-[2rem] border bg-white ${POST_ACCENT.border} shadow-[0_24px_60px_-42px_rgba(122,31,43,0.18)]`}>
        <div className={`border-b px-5 py-5 sm:px-6 lg:px-8 ${POST_ACCENT.borderSoft}`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <Link href={backHref} className={`inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors ${POST_ACCENT.textHover}`}>
                <ArrowLeft className="h-4 w-4" />
                {backLabel}
              </Link>

              <div className="space-y-2">
                <p className={`text-xs font-semibold uppercase tracking-[0.24em] ${POST_ACCENT.text}`}>{eyebrow}</p>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">{title}</h1>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {steps.map((step, index) => (
                <div key={step} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium text-slate-600 ${POST_ACCENT.borderSoft} ${POST_ACCENT.bgSoft}`}>
                  <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold text-white ${POST_ACCENT.bg}`}>
                    {String(index + 1)}
                  </span>
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>

        <section className="px-5 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </section>
      </div>
    </div>
  );
}
