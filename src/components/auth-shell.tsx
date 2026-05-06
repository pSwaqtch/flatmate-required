import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  headerAction,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  headerAction?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="w-full rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_50px_-35px_rgba(15,23,42,0.3)] lg:p-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950">
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
          {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
        </div>

        <div className="mt-8 space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl md:leading-[0.95]">
            {title}
          </h1>
          <p className={`max-w-2xl text-sm leading-relaxed text-slate-600 md:text-base ${subtitle ? "" : "hidden"}`}>
            {subtitle}
          </p>
        </div>

        <div className="mt-10">
          {children}
        </div>

        {footer ? (
          <div className="mt-8 border-t border-slate-200 pt-4">
            {footer}
          </div>
        ) : null}

      </section>
    </div>
  );
}
