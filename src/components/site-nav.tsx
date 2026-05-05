"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Home, Search, PlusCircle, Bookmark, UserRound, LogOut, LogIn } from "lucide-react";

const PUBLIC_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/browse", label: "Browse", icon: Search },
];

const GUEST_MOBILE_LINKS = [
  ...PUBLIC_LINKS,
  { href: "/auth", label: "Sign in", icon: LogIn },
];

const AUTH_LINKS = [
  { href: "/post", label: "Post", icon: PlusCircle },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/account", label: "Account", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  if (pathname === "/auth" || pathname === "/login" || pathname === "/signup") return null;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-slate-950 text-[11px] font-semibold tracking-[0.24em] text-white">
              FM
            </span>
            <div className="leading-tight">
              <p className="text-base font-semibold tracking-tight text-slate-950 sm:text-lg">FlatMate Required</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {(user ? [...PUBLIC_LINKS, ...AUTH_LINKS] : PUBLIC_LINKS).map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                    active
                      ? "border-slate-950 bg-slate-950 text-white shadow-[0_10px_30px_-15px_rgba(15,23,42,0.55)]"
                      : "border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Link href="/account" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
                  {user.displayName || user.email || "Account"}
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    await logout();
                    router.push("/");
                  }}
                  className="rounded-full border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </>
            ) : (
              <Link href="/auth">
                <Button className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                  <LogIn className="h-4 w-4" />
                  Sign in
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur-xl lg:hidden">
        <div className={`mx-auto grid max-w-7xl gap-1 px-2 py-2 ${user ? "grid-cols-5" : "grid-cols-3"}`}>
          {(user ? [...PUBLIC_LINKS, ...AUTH_LINKS] : GUEST_MOBILE_LINKS).map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-medium transition-colors ${
                  active ? "bg-slate-950 text-white" : "text-slate-500"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
