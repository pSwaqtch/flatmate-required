import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { SecurityService } from "@/services/security.service";

const PROTECTED_ROUTES = [
  "/account",
  "/admin",
  "/saved",
  "/dashboard",
  "/post",
  "/listings/new",
];

const PROTECTED_PATTERNS = [
  /^\/listings\/[^/]+\/edit(\/|$)/,
];

const AUTH_ROUTES = ["/auth", "/login", "/signup"];

async function getSessionUid(request: NextRequest): Promise<string | null> {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  const sessionCookie = request.cookies.get("session")?.value;
  if (!sessionCookie) return null;

  try {
    const { payload } = await jwtVerify(
      sessionCookie,
      new TextEncoder().encode(secret)
    );
    return payload.uid && typeof payload.uid === "string" ? payload.uid : null;
  } catch {
    return null;
  }
}

function isProtectedRoute(pathname: string): boolean {
  return (
    PROTECTED_ROUTES.some((route) => pathname === route || pathname.startsWith(route + "/")) ||
    PROTECTED_PATTERNS.some((pattern) => pattern.test(pathname))
  );
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(route + "/"));
}

type LimitRule = {
  key: string;
  limit: number;
  windowSeconds: number;
};

const ROBOTS_HEADER = "noindex, nofollow, noarchive, nosnippet, noimageindex";

function getClientIp(request: NextRequest) {
  // Use the rightmost (load-balancer-appended) IP to prevent spoofing via
  // a client-controlled X-Forwarded-For prefix.
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",");
    return parts[parts.length - 1]?.trim() || "unknown";
  }

  return request.headers.get("x-real-ip") || "unknown";
}

function getLimitRule(pathname: string, method: string): LimitRule | null {
  if (method !== "GET" && method !== "POST" && method !== "PATCH" && method !== "DELETE") {
    return null;
  }

  if (pathname === "/" || pathname === "/browse" || pathname.startsWith("/listings/") || pathname.startsWith("/flatmates/")) {
    return { key: "page", limit: 120, windowSeconds: 600 };
  }

  if (pathname === "/api/listings/map-pins") {
    return { key: "map-pins", limit: 30, windowSeconds: 600 };
  }

  if (pathname === "/api/listings" || pathname === "/api/flatmates") {
    return { key: "directory", limit: 60, windowSeconds: 600 };
  }

  if (
    pathname === "/api/upload" ||
    pathname === "/api/auth/verify-firebase-token" ||
    pathname === "/api/bookmarks" ||
    pathname.startsWith("/api/listings/") ||
    pathname.startsWith("/api/flatmates/") ||
    pathname.startsWith("/api/profile/")
  ) {
    return { key: "sensitive", limit: 15, windowSeconds: 600 };
  }

  return null;
}

function limitedResponse(message = "Too many requests. Please slow down.") {
  return new NextResponse(message, {
    status: 429,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": ROBOTS_HEADER,
    },
  });
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Auth guard: optimistic JWT check only (no DB calls per Next.js recommendation)
  const uid = await getSessionUid(request);
  if (isProtectedRoute(pathname) && !uid) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth";
    return NextResponse.redirect(url);
  }
  if (isAuthRoute(pathname) && uid) {
    const url = request.nextUrl.clone();
    url.pathname = "/browse";
    return NextResponse.redirect(url);
  }

  // Rate limiting
  const rule = getLimitRule(pathname, request.method);
  if (rule) {
    const ip = getClientIp(request);
    const key = `ip:${ip}:${rule.key}`;

    try {
      const allowed = await SecurityService.checkRateLimit(key, rule.limit, rule.windowSeconds);
      if (!allowed) {
        return limitedResponse();
      }
    } catch {
      // Fail open if the rate-limit store is unavailable.
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", ROBOTS_HEADER);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|webp|svg|ico)$).*)",
  ],
};
