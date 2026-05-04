import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";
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
  const profile = await FlatmateService.getById(id);
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Fetch email from users table
  const { rows } = await db.query("SELECT email, phone FROM users WHERE id = $1", [profile.user_id]);
  const user = rows[0];

  return NextResponse.json({
    email: user?.email ?? null,
    phone: profile.share_phone ? (user?.phone ?? null) : null,
  });
}
