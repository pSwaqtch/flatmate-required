import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { SecurityService } from "@/services/security.service";

export const preferredRegion = "bom1";

function normalizePhone(value: unknown) {
  if (typeof value !== "string") return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return null;
}

export async function POST(req: NextRequest) {
  try {
    if (process.env.ALLOW_PHONE_LOGIN_RESOLVE !== "true") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const forwardedFor = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const { phone } = await req.json();
    const normalizedPhone = normalizePhone(phone);

    if (!normalizedPhone) {
      return NextResponse.json({ error: "Invalid phone number" }, { status: 400 });
    }

    const isAllowed = await SecurityService.checkRateLimit(
      `resolve_phone_login:${forwardedFor}:${normalizedPhone}`,
      10,
      600
    );
    if (!isAllowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded", message: "Too many login attempts. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const { rows } = await db.query(
      `
        SELECT email
        FROM users
        WHERE phone_verified = true
          AND email IS NOT NULL
          AND regexp_replace(phone, '\\D', '', 'g') = $1
        LIMIT 2
      `,
      [normalizedPhone]
    );

    if (rows.length !== 1) {
      return NextResponse.json({ error: "Unable to resolve login" }, { status: 404 });
    }

    return NextResponse.json({ email: rows[0].email });
  } catch (error) {
    console.error("Resolve phone login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
