import { NextRequest, NextResponse } from "next/server";
import { SecurityService } from "@/services/security.service";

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
