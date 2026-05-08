import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";
import { getAuthUser } from "@/lib/auth-helper";
import { db } from "@/lib/db";
import {
  getContactRevealCookieName,
  issueContactRevealToken,
  verifyContactRevealToken,
} from "@/lib/contact-reveal";

const COOKIE_NAME = getContactRevealCookieName();

function phoneVerificationRequired() {
  return NextResponse.json(
    {
      error: "Phone verification required",
      message: "Please verify your phone number before viewing contact details.",
      requiresPhoneVerification: true,
    },
    { status: 403 }
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!authUser.phone || !authUser.phone_verified) {
    return phoneVerificationRequired();
  }
  const { id } = await params;
  const token = req.cookies.get(COOKIE_NAME)?.value;
  const allowed = await verifyContactRevealToken(token, { kind: "flatmate", itemId: id, userId: authUser.id });
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const profile = await FlatmateService.getById(id);
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Fetch email from users table
  const { rows } = await db.query("SELECT email, phone FROM users WHERE id = $1", [profile.user_id]);
  const user = rows[0];

  const response = NextResponse.json({
    email: user?.email ?? null,
    phone: profile.share_phone ? (user?.phone ?? null) : null,
  });
  response.cookies.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return response;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!authUser.phone || !authUser.phone_verified) {
    return phoneVerificationRequired();
  }

  const { id } = await params;
  const token = await issueContactRevealToken({ kind: "flatmate", itemId: id, userId: authUser.id });
  const response = NextResponse.json({ success: true });
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 300,
  });
  return response;
}
