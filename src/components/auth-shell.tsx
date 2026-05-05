import type { ReactNode } from "react";
import Link from "next/link";
import { BadgeCheck, ShieldCheck, Sparkles } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl items-stretch px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="grid w-full gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="rounded-[2rem] border border-slate-200 bg-white p-6 lg:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-slate-950" />
            Verified marketplace
          </div>

          <div className="mt-6 space-y-4">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">
              {title}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600 md:text-base">
              {subtitle}
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {[
              { icon: BadgeCheck, label: "Student accounts only", text: "Keep the marketplace inside the campus community." },
              { icon: ShieldCheck, label: "Phone verification", text: "Use a second layer of trust before posting or contacting." },
            ].map(({ icon: Icon, label, text }) => (
              <div key={label} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{label}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-950">
              Back to home
            </Link>
          </div>
        </aside>

        <section className="flex items-center">
          <div className="w-full rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_50px_-35px_rgba(15,23,42,0.3)] lg:p-8">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Auth</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl">
                Enter the verified system.
              </h2>
            </div>
            {children}
            <div className="mt-6 border-t border-slate-200 pt-4">
              {footer}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
