import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth-helper";
import { db } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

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
  return NextResponse.json({
    email,
    phone: share_phone ? (phone || broker_phone || null) : null,
  });
}
