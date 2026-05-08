import { NextRequest, NextResponse } from "next/server";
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
  const allowed = await verifyContactRevealToken(token, { kind: "listing", itemId: id, userId: authUser.id });
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { rows } = await db.query(
    `SELECT u.email, u.phone, l.broker_phone, l.share_phone
     FROM listings l
     JOIN users u ON u.id = l.user_id
     WHERE l.id = $1 AND l.is_active = true`,
    [id]
  );

  if (!rows[0]) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { email, phone, broker_phone, share_phone } = rows[0];
  const response = NextResponse.json({
    email,
    phone: share_phone ? (phone || broker_phone || null) : null,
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
  const token = await issueContactRevealToken({ kind: "listing", itemId: id, userId: authUser.id });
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
